import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getLessonProgress, lessonStatus } from "@/lib/progress";
import { LESSONS, getLesson } from "@/content";
import { PronunciationPractice } from "@/components/PronunciationPractice";

export default async function PronunciationPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const user = await requireUser();
  const progress = getLessonProgress(user.id);
  const open = LESSONS.filter((l) => lessonStatus(l, progress, user.level) !== "locked");
  const { lesson: lessonId } = await searchParams;
  const selected = (lessonId && open.find((l) => l.id === lessonId)) || open[0] || getLesson(LESSONS[0].id)!;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Latihan Pengucapan</h1>
        <p className="text-black/60 dark:text-white/60">
          Pilih set kalimat, dengarkan contoh, lalu rekam suaramu. Kata yang sudah tepat berwarna hijau.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {open.map((l) => (
          <Link
            key={l.id}
            href={`/pronunciation?lesson=${l.id}`}
            className={`rounded-full px-3 py-1 text-sm ${
              l.id === selected.id
                ? "bg-indigo-600 text-white"
                : "bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
            }`}
          >
            {l.title}
          </Link>
        ))}
      </div>
      <div className="card">
        <PronunciationPractice key={selected.id} phrases={[...selected.phrases, ...selected.vocab.map((v) => v.example)]} />
      </div>
      <p className="text-center text-xs text-black/50 dark:text-white/50">
        Tips: gunakan Chrome/Edge, izinkan mikrofon, dan bicara di tempat yang tenang.
      </p>
    </div>
  );
}
