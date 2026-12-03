import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLessonProgress, lessonStatus } from "@/lib/progress";
import { getLesson, getScenario, nextLesson, LEVELS } from "@/content";
import { LessonTabs } from "@/components/LessonTabs";
import { SpeakButton } from "@/components/SpeakButton";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const user = await requireUser();
  const progress = getLessonProgress(user.id);
  if (lessonStatus(lesson, progress, user.level) === "locked") redirect("/dashboard");

  const scenario = lesson.scenarioId ? getScenario(lesson.scenarioId) : undefined;
  const next = nextLesson(lesson.id);
  const levelLabel = LEVELS.find((l) => l.id === lesson.level)?.label;

  const grammar = (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Topik grammar</p>
        <h2 className="text-xl font-bold">{lesson.grammar.topic}</h2>
      </div>
      {lesson.grammar.explanation.map((p, i) => (
        <p key={i} className="leading-relaxed text-black/80 dark:text-white/80">{p}</p>
      ))}
      {lesson.grammar.pattern && (
        <div className="rounded-xl bg-amber-50 px-4 py-3 font-mono text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          📐 {lesson.grammar.pattern}
        </div>
      )}
      <div>
        <h3 className="mb-2 font-semibold">Contoh kalimat</h3>
        <ul className="space-y-2">
          {lesson.grammar.examples.map((ex) => (
            <li key={ex.en} className="flex items-start gap-2 rounded-xl border border-black/5 p-3 dark:border-white/10">
              <SpeakButton text={ex.en.replace(/^.*→\s*/, "")} />
              <div>
                <p className="font-medium">{ex.en}</p>
                <p className="text-sm text-black/60 dark:text-white/60">{ex.id}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  const vocab = (
    <div className="grid gap-2 sm:grid-cols-2">
      {lesson.vocab.map((v) => (
        <div key={v.word} className="flex items-start gap-2 rounded-xl border border-black/5 p-3 dark:border-white/10">
          <SpeakButton text={v.word.replace(/\s*\(.*\)/, "").replace("…", "")} />
          <div>
            <p className="font-semibold">
              {v.word} <span className="font-normal text-black/60 dark:text-white/60">— {v.meaning}</span>
            </p>
            <p className="text-sm italic text-black/70 dark:text-white/70">
              {v.example} <SpeakButton text={v.example} />
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <Link href="/dashboard" className="text-sm text-black/50 hover:underline dark:text-white/50">← Kembali</Link>
        <p className="mt-2 text-sm font-medium text-black/50 dark:text-white/50">
          {levelLabel} · Pelajaran {lesson.order}
        </p>
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
        <p className="text-black/60 dark:text-white/60">{lesson.subtitle}</p>
      </div>
      <LessonTabs
        lessonId={lesson.id}
        quiz={lesson.quiz}
        phrases={lesson.phrases}
        grammar={grammar}
        vocab={vocab}
        best={progress.get(lesson.id)?.best ?? null}
        nextHref={next ? `/lessons/${next.id}` : null}
        roleplay={scenario ? { href: `/roleplay/${scenario.id}`, title: scenario.title, emoji: scenario.emoji } : null}
      />
    </div>
  );
}
