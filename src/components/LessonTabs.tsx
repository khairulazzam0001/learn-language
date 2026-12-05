"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { QuizQuestion } from "@/content/types";
import { QuizRunner } from "./QuizRunner";
import { PronunciationPractice } from "./PronunciationPractice";

const TABS = [
  { id: "grammar", label: "📖 Materi" },
  { id: "vocab", label: "🔤 Kosakata" },
  { id: "speak", label: "🎙️ Pengucapan" },
  { id: "quiz", label: "✅ Kuis" },
] as const;

type Props = {
  lessonId: string;
  quiz: QuizQuestion[];
  phrases: string[];
  grammar: ReactNode;
  vocab: ReactNode;
  best: number | null;
  nextHref: string | null;
  roleplay: { href: string; title: string; emoji: string } | null;
};

export function LessonTabs({ lessonId, quiz, phrases, grammar, vocab, best, nextHref, roleplay }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("grammar");
  const idx = TABS.findIndex((t) => t.id === tab);

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-black/5 p-1 dark:bg-white/10">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === t.id ? "bg-white shadow-sm dark:bg-white/15" : "text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card">
        {tab === "grammar" && grammar}
        {tab === "vocab" && vocab}
        {tab === "speak" && <PronunciationPractice phrases={phrases} />}
        {tab === "quiz" && (
          <QuizRunner lessonId={lessonId} questions={quiz} best={best} nextHref={nextHref} roleplay={roleplay} />
        )}
      </div>

      {tab !== "quiz" && (
        <div className="flex justify-end">
          <button className="btn" onClick={() => setTab(TABS[idx + 1].id)}>
            Lanjut: {TABS[idx + 1].label} →
          </button>
        </div>
      )}
      {tab === "quiz" && roleplay && (
        <Link href={roleplay.href} className="card flex items-center gap-3 hover:shadow-md">
          <span className="text-3xl">{roleplay.emoji}</span>
          <span>
            <span className="block text-sm text-black/60 dark:text-white/60">Praktikkan dalam percakapan</span>
            <span className="font-semibold">Roleplay: {roleplay.title} →</span>
          </span>
        </Link>
      )}
    </div>
  );
}
