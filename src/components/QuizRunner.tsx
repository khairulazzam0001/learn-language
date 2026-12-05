"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { QuizQuestion } from "@/content/types";
import { submitQuiz } from "@/app/actions/learn";

type Result = Awaited<ReturnType<typeof submitQuiz>>;

export function QuizRunner({
  lessonId,
  questions,
  best,
  nextHref,
  roleplay,
}: {
  lessonId: string;
  questions: QuizQuestion[];
  best: number | null;
  nextHref: string | null;
  roleplay: { href: string; title: string } | null;
}) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const q = questions[i];

  function choose(opt: number) {
    if (picked !== null) return;
    setPicked(opt);
  }

  function next() {
    const all = [...answers, picked!];
    setAnswers(all);
    setPicked(null);
    if (i + 1 < questions.length) setI(i + 1);
    else start(async () => setResult(await submitQuiz(lessonId, all)));
  }

  function restart() {
    setI(0);
    setAnswers([]);
    setPicked(null);
    setResult(null);
  }

  if (result) {
    return (
      <div className="space-y-4 text-center">
        <div className="text-5xl">{result.passed ? "🎉" : "💪"}</div>
        <h2 className="text-2xl font-bold">
          Skor: {result.score}/{result.total} ({result.pct}%)
        </h2>
        <p className="text-black/60 dark:text-white/60">
          {result.passed
            ? "Lulus! Kosakata pelajaran ini sudah masuk ke flashcard-mu, dan pelajaran berikutnya terbuka."
            : "Butuh minimal 70% untuk lulus. Baca lagi materinya, lalu coba lagi — kamu pasti bisa!"}
        </p>
        <ul className="space-y-2 text-left">
          {questions.map((qq, k) => {
            const ok = answers[k] === qq.answer;
            return (
              <li key={k} className={`rounded-xl p-3 text-sm ${ok ? "bg-emerald-50 dark:bg-emerald-950/40" : "bg-red-50 dark:bg-red-950/40"}`}>
                <p className="font-medium">{ok ? "✓" : "✗"} {qq.question}</p>
                {!ok && <p>Jawaban benar: <b>{qq.options[qq.answer]}</b></p>}
                <p className="text-black/60 dark:text-white/60">{qq.explanation}</p>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn-ghost" onClick={restart}>Ulangi kuis</button>
          {result.passed && <Link href="/flashcards" className="btn-ghost">🃏 Latih flashcard</Link>}
          {result.passed && roleplay && <Link href={roleplay.href} className="btn-ghost">🤖 Roleplay</Link>}
          {result.passed && nextHref && <Link href={nextHref} className="btn">Pelajaran berikutnya →</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-black/60 dark:text-white/60">
        <span>Soal {i + 1} dari {questions.length}</span>
        {best != null && <span>Skor terbaik: {best}%</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
        <div className="h-full bg-indigo-500 transition-all" style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <h2 className="text-xl font-semibold">{q.question}</h2>
      <div className="grid gap-2">
        {q.options.map((opt, k) => {
          const state =
            picked === null ? "idle" : k === q.answer ? "correct" : k === picked ? "wrong" : "dim";
          return (
            <button
              key={k}
              onClick={() => choose(k)}
              disabled={picked !== null}
              className={`rounded-xl border px-4 py-3 text-left font-medium transition ${
                state === "idle"
                  ? "border-black/10 hover:border-indigo-400 hover:bg-indigo-50 dark:border-white/15 dark:hover:bg-indigo-950"
                  : state === "correct"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50"
                    : state === "wrong"
                      ? "border-red-500 bg-red-50 dark:bg-red-950/50"
                      : "border-black/5 opacity-50 dark:border-white/10"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="space-y-3">
          <p className={`rounded-xl p-3 text-sm ${picked === q.answer ? "bg-emerald-50 dark:bg-emerald-950/40" : "bg-amber-50 dark:bg-amber-950/40"}`}>
            {picked === q.answer ? "✓ Benar! " : "✗ Kurang tepat. "}
            {q.explanation}
          </p>
          <div className="flex justify-end">
            <button className="btn" onClick={next} disabled={pending}>
              {i + 1 < questions.length ? "Soal berikutnya →" : pending ? "Menyimpan…" : "Lihat hasil"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
