import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getScenario } from "@/content";
import { buildSystemPrompt } from "@/lib/roleplay";
import { resolveAiConfig, configProblem } from "@/lib/ai/config";
import { streamChat, AiError, type ChatMessage } from "@/lib/ai/chat";

export const runtime = "nodejs";

const Body = z.object({
  conversationId: z.number().int().positive(),
  message: z.string().trim().min(1).max(1000),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan masuk terlebih dahulu.", { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Permintaan tidak valid.", { status: 400 });
  const { conversationId, message } = parsed.data;

  const convo = db
    .prepare("SELECT id, scenario_id FROM conversations WHERE id = ? AND user_id = ?")
    .get(conversationId, user.id) as { id: number; scenario_id: string } | undefined;
  const scenario = convo && getScenario(convo.scenario_id);
  if (!convo || !scenario) return new Response("Percakapan tidak ditemukan.", { status: 404 });

  const cfg = resolveAiConfig(user.id);
  const problem = configProblem(cfg);
  if (problem || !cfg) return new Response(problem, { status: 503 });

  db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'user', ?)").run(convo.id, message);

  const history = db
    .prepare("SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY id")
    .all(convo.id) as ChatMessage[];

  // Pesan pertama harus dari user; pembuka adegan berasal dari karakter AI.
  const messages: ChatMessage[] = [{ role: "user", content: "(The learner has joined. Start the role-play.)" }, ...history];

  const abort = new AbortController();
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let text = "";
      try {
        for await (const chunk of streamChat(cfg, buildSystemPrompt(scenario, user.level, user.name), messages, abort.signal)) {
          text += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
        if (text.trim()) {
          db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'assistant', ?)").run(convo.id, text.trim());
        }
      } catch (err) {
        const msg = err instanceof AiError ? err.message : "Terjadi gangguan saat menghubungi AI. Coba lagi.";
        controller.enqueue(encoder.encode(`${text ? "\n" : ""}(${msg})`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-AI-Provider": cfg.provider.id,
    },
  });
}
