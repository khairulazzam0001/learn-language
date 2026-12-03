import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getScenario, LEVELS } from "@/content";
import { restartConversation } from "@/app/actions/roleplay";
import { createConversation } from "@/lib/conversations";
import { RoleplayChat } from "@/components/RoleplayChat";

export default async function RoleplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const scenario = getScenario(id);
  if (!scenario) notFound();
  const user = await requireUser();

  const existing = db
    .prepare("SELECT id FROM conversations WHERE user_id = ? AND scenario_id = ? ORDER BY id DESC LIMIT 1")
    .get(user.id, scenario.id) as { id: number } | undefined;
  const conversationId = existing?.id ?? createConversation(user.id, scenario.id);

  const messages = db
    .prepare("SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY id")
    .all(conversationId) as { id: number; role: "user" | "assistant"; content: string }[];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="text-4xl">{scenario.emoji}</span>
        <div className="flex-1">
          <Link href="/roleplay" className="text-sm text-black/50 hover:underline dark:text-white/50">← Semua skenario</Link>
          <h1 className="text-2xl font-bold">{scenario.title}</h1>
          <p className="text-sm text-black/60 dark:text-white/60">{scenario.description}</p>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">
            Partner menyesuaikan level: {LEVELS.find((l) => l.id === user.level)?.label}
          </p>
        </div>
        <form action={restartConversation.bind(null, scenario.id)}>
          <button className="btn-ghost text-sm" title="Mulai percakapan baru">↻ Ulang</button>
        </form>
      </div>
      <RoleplayChat
        key={conversationId}
        conversationId={conversationId}
        initial={messages.map((m) => ({ id: String(m.id), role: m.role, content: m.content }))}
      />
    </div>
  );
}
