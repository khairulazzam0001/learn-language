import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLessonProgress, lessonStatus } from "@/lib/progress";
import { LEVELS, lessonsByLevel } from "@/content";

export default async function GrammarPage() {
  const user = await requireUser();
  const progress = getLessonProgress(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Pelajaran Grammar</h1>
        <p className="text-black/60 dark:text-white/60">
          Ringkasan semua topik tata bahasa. Buka pelajaran untuk penjelasan lengkap, contoh, dan kuis.
        </p>
      </div>
      {LEVELS.map((level) => (
        <section key={level.id} className="space-y-3">
          <h2 className="text-xl font-bold">{level.label}</h2>
          {lessonsByLevel(level.id).map((l) => {
            const locked = lessonStatus(l, progress, user.level) === "locked";
            return (
              <details key={l.id} className="card group">
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <span className="text-xl transition group-open:rotate-90">▸</span>
                  <span className="flex-1">
                    <span className="font-semibold">{l.grammar.topic}</span>
                    <span className="block text-sm text-black/60 dark:text-white/60">{l.title}</span>
                  </span>
                  {locked && <span title="Terkunci">🔒</span>}
                </summary>
                <div className="mt-4 space-y-3 border-t border-black/5 pt-4 dark:border-white/10">
                  <p className="text-black/80 dark:text-white/80">{l.grammar.explanation[0]}</p>
                  {l.grammar.pattern && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 font-mono text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
                      📐 {l.grammar.pattern}
                    </p>
                  )}
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {l.grammar.examples.slice(0, 2).map((e) => (
                      <li key={e.en}>
                        <b>{e.en}</b> — {e.id}
                      </li>
                    ))}
                  </ul>
                  {locked ? (
                    <p className="text-sm text-black/50 dark:text-white/50">Selesaikan pelajaran sebelumnya untuk membuka materi lengkap & kuis.</p>
                  ) : (
                    <Link href={`/lessons/${l.id}`} className="btn text-sm">Buka pelajaran lengkap →</Link>
                  )}
                </div>
              </details>
            );
          })}
        </section>
      ))}
    </div>
  );
}
