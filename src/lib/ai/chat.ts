import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { GoogleGenAI, ApiError as GeminiApiError } from "@google/genai";
import type { AiConfig } from "./config";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** Error dengan pesan yang aman ditampilkan ke pengguna. */
export class AiError extends Error {}

// Model Claude yang mendukung server-side fallback & parameter effort.
const CLAUDE_FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5", "claude-fable-5-1", "claude-fable-5-2"]);
const CLAUDE_EFFORT_MODELS = /^claude-(opus-(4-[678]|5)|sonnet-5|fable|mythos|haiku-5)/;

function friendly(err: unknown, cfg: Pick<AiConfig, "provider" | "model">): AiError {
  if (err instanceof AiError) return err;
  let status: number | undefined;
  if (err instanceof Anthropic.APIError || err instanceof OpenAI.APIError || err instanceof GeminiApiError) {
    status = err.status;
  }
  const name = cfg.provider.label;
  if (status === 401 || status === 403) return new AiError(`API key ${name} ditolak. Periksa kembali key di Pengaturan.`);
  if (status === 404) return new AiError(`Model "${cfg.model}" tidak ditemukan di ${name}. Pilih model lain di Pengaturan.`);
  if (status === 429) return new AiError(`Batas pemakaian ${name} tercapai (rate limit/kuota). Tunggu sebentar atau periksa saldo.`);
  if (status === 400) return new AiError(`${name} menolak permintaan (400). Coba model lain di Pengaturan.`);
  if (status && status >= 500) return new AiError(`Server ${name} sedang bermasalah. Coba lagi sebentar lagi.`);
  console.error("AI error", err);
  return new AiError(`Gagal menghubungi ${name}. Periksa koneksi, base URL, dan API key.`);
}

/** Streaming balasan teks dari provider mana pun. */
export async function* streamChat(
  cfg: AiConfig,
  system: string,
  messages: ChatMessage[],
  signal?: AbortSignal,
): AsyncGenerator<string> {
  try {
    if (cfg.provider.kind === "anthropic") {
      const client = new Anthropic({ apiKey: cfg.apiKey ?? undefined });
      const stream = client.beta.messages.stream(
        {
          model: cfg.model,
          max_tokens: 4000,
          ...(CLAUDE_FALLBACK_MODELS.has(cfg.model)
            ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
            : {}),
          ...(CLAUDE_EFFORT_MODELS.test(cfg.model) ? { output_config: { effort: "low" as const } } : {}),
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          messages,
        },
        { signal },
      );
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") {
        yield "\n(Maaf, partner AI tidak bisa melanjutkan topik ini. Coba arahkan percakapan ke hal lain.)";
      }
      return;
    }

    if (cfg.provider.kind === "gemini") {
      const ai = new GoogleGenAI({ apiKey: cfg.apiKey ?? undefined });
      const stream = await ai.models.generateContentStream({
        model: cfg.model,
        contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        config: { systemInstruction: system, abortSignal: signal },
      });
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) yield text;
      }
      return;
    }

    // OpenAI dan semua provider OpenAI-compatible (OpenRouter, Groq, DeepSeek, Ollama, …)
    const client = new OpenAI({
      apiKey: cfg.apiKey || "not-needed",
      baseURL: cfg.baseUrl ?? undefined,
    });
    const stream = await client.chat.completions.create(
      {
        model: cfg.model,
        stream: true,
        messages: [{ role: "system", content: system }, ...messages],
      },
      { signal },
    );
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) yield text;
    }
  } catch (err) {
    if (signal?.aborted) return;
    throw friendly(err, cfg);
  }
}

/** Ambil daftar model yang tersedia untuk key ini. */
export async function listModels(cfg: Omit<AiConfig, "model" | "source">): Promise<string[]> {
  const asCfg = { ...cfg, model: "" };
  try {
    if (cfg.provider.kind === "anthropic") {
      const client = new Anthropic({ apiKey: cfg.apiKey ?? undefined });
      const ids: string[] = [];
      for await (const m of client.models.list()) ids.push(m.id);
      return ids;
    }
    if (cfg.provider.kind === "gemini") {
      const ai = new GoogleGenAI({ apiKey: cfg.apiKey ?? undefined });
      const ids: string[] = [];
      for await (const m of await ai.models.list()) {
        if (m.name && (m.supportedActions ?? ["generateContent"]).includes("generateContent")) {
          ids.push(m.name.replace(/^models\//, ""));
        }
      }
      return ids;
    }
    const client = new OpenAI({ apiKey: cfg.apiKey || "not-needed", baseURL: cfg.baseUrl ?? undefined });
    const ids: string[] = [];
    for await (const m of client.models.list()) ids.push(m.id);
    // Untuk OpenAI, buang model non-chat (embedding, audio, gambar, moderasi, …).
    const filtered =
      cfg.provider.id === "openai"
        ? ids.filter((id) => !/embed|tts|whisper|dall-e|image|audio|realtime|moderation|transcribe|search|davinci|babbage/.test(id))
        : ids;
    return filtered.sort();
  } catch (err) {
    throw friendly(err, asCfg);
  }
}
