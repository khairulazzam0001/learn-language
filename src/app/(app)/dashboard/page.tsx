import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLessonProgress, getStats, lessonStatus } from "@/lib/progress";
import { LEVELS, lessonsByLevel, getScenario } from "@/content";

export default async function Dashboard() {
  const user = await requireUser();
  const progress = getLessonProgress(user.id);
  const stats = getStats(user.id);

  const all = LEVELS.flatMap((l) => lessonsByLevel(l.id));
  const next = all.find((l) => lessonStatus(l, progress, user.level) === "available");

  return (
    <div className="space-y-8">
      <section className="grid gap-3 sm:grid-cols-4">
        <Stat label="Streak" value={`${stats.streak} 🔥`} hint="hari berturut-turut" />
        <Stat label="Pelajaran selesai" value={`${stats.completed}/${stats.totalLessons}`} />
        <Stat label="Kartu perlu diulang" value={String(stats.due)} hint={`${stats.mastered} dikuasai dari ${stats.cards}`} href="/flashcards" />
        <Stat label="Skor pengucapan" value={stats.pronunciation == null ? "–" : `${stats.pronunciation}%`} hint="rata-rata 30 terakhir" href="/pronunciation" />
      </section>

      {next && (
        <section className="card flex flex-col gap-4 bg-gradient-to-br from-indigo-600 to-violet-600 text-white sm:flex-row sm:items-center dark:from-indigo-700 dark:to-violet-800">
          <div className="flex-1">
            <p className="text-sm text-white/80">Lanjutkan belajar</p>
            <h2 className="text-2xl font-bold">{next.title}</h2>
            <p className="text-white/80">{next.subtitle}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/lessons/${next.id}`} className="rounded-xl bg-white px-4 py-2 font-semibold text-indigo-700 hover:bg-white/90">
              Mulai pelajaran →
            </Link>
            {next.scenarioId && (
              <Link href={`/roleplay/${next.scenarioId}`} className="rounded-xl border border-white/40 px-4 py-2 font-medium hover:bg-white/10">
                {getScenario(next.scenarioId)?.emoji} Roleplay
              </Link>
            )}
          </div>
        </section>
      )}

      {LEVELS.map((level) => (
        <section key={level.id}>
          <div className="mb-3 flex items-baseline gap-3">
            <h2 className="text-xl font-bold">{level.label}</h2>
            <span className="text-sm text-black/50 dark:text-white/50">{level.desc}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {lessonsByLevel(level.id).map((lesson) => {
              const status = lessonStatus(lesson, progress, user.level);
              const best = progress.get(lesson.id)?.best;
              const content = (
                <div className={`card flex h-full items-start gap-4 transition ${status === "locked" ? "opacity-50" : "hover:-translate-y-0.5 hover:shadow-md"}`}>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                      status === "completed"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : status === "available"
                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                          : "bg-black/5 dark:bg-white/10"
                    }`}
                  >
                    {status === "completed" ? "✓" : status === "locked" ? "🔒" : lesson.order}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{lesson.title}</h3>
                    <p className="text-sm text-black/60 dark:text-white/60">{lesson.subtitle}</p>
                    {best != null && <p className="mt-1 text-xs text-black/50 dark:text-white/50">Skor kuis terbaik: {best}%</p>}
                  </div>
                </div>
              );
              return status === "locked" ? (
                <div key={lesson.id} title="Selesaikan pelajaran sebelumnya untuk membuka">{content}</div>
              ) : (
                <Link key={lesson.id} href={`/lessons/${lesson.id}`}>
                  {content}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Stat({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const body = (
    <div className="card h-full">
      <p className="text-sm text-black/60 dark:text-white/60">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-black/50 dark:text-white/50">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
