import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDueCardIds, getStats } from "@/lib/progress";
import { getCard, getLesson, type Card } from "@/content";
import { FlashcardSession } from "@/components/FlashcardSession";

export default async function FlashcardsPage() {
  const user = await requireUser();
  const stats = getStats(user.id);
  const cards = getDueCardIds(user.id, 30)
    .map(getCard)
    .filter((c): c is Card => !!c)
    .map((c) => ({ ...c, lessonTitle: getLesson(c.lessonId)?.title ?? "" }));

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Flashcard</h1>
        <p className="text-black/60 dark:text-white/60">
          {stats.cards === 0
            ? "Belum ada kartu."
            : `${stats.cards} kartu · ${stats.mastered} dikuasai · ${stats.due} perlu diulang sekarang`}
        </p>
      </div>
      {stats.cards === 0 ? (
        <div className="card text-center">
          <p className="text-4xl">🃏</p>
          <p className="mt-2">Kosakata akan masuk ke sini setelah kamu lulus kuis sebuah pelajaran.</p>
          <Link href="/dashboard" className="btn mt-4">Mulai pelajaran</Link>
        </div>
      ) : (
        <FlashcardSession cards={cards} />
      )}
    </div>
  );
}
