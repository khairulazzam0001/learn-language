import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { resolveAiConfig, configProblem } from "@/lib/ai/config";
import { LEVELS, SCENARIOS } from "@/content";

export default async function RoleplayIndex() {
  const user = await requireUser();
  const cfg = resolveAiConfig(user.id);
  const problem = configProblem(cfg);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Roleplay dengan AI</h1>
        <p className="text-black/60 dark:text-white/60">
          Latihan percakapan sehari-hari. Partner AI akan memerankan karakter, menyesuaikan dengan levelmu, dan
          memberi koreksi singkat dalam Bahasa Indonesia jika ada kesalahan.
        </p>
      </div>
      {problem ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          ⚠️ {problem}{" "}
          <Link href="/settings" className="font-semibold underline">Buka Pengaturan →</Link>
        </p>
      ) : (
        cfg && (
          <p className="text-sm text-black/50 dark:text-white/50">
            Partner AI: {cfg.provider.label} · <code>{cfg.model}</code> ·{" "}
            <Link href="/settings" className="underline">ganti</Link>
          </p>
        )
      )}
      {LEVELS.map((level) => {
        const list = SCENARIOS.filter((s) => s.level === level.id);
        if (!list.length) return null;
        return (
          <section key={level.id} className="space-y-3">
            <h2 className="text-xl font-bold">{level.label}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((s) => (
                <Link key={s.id} href={`/roleplay/${s.id}`} className="card flex gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="text-4xl">{s.emoji}</span>
                  <span>
                    <span className="block font-semibold">{s.title}</span>
                    <span className="text-sm text-black/60 dark:text-white/60">{s.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
