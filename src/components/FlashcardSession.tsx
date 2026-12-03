"use client";

import Link from "next/link";
import { useState } from "react";
import { gradeCard } from "@/app/actions/learn";
import { speak } from "@/lib/speech";
import type { Card } from "@/content";

type SessionCard = Card & { lessonTitle: string };

const GRADES = [
  { g: 0, label: "Lupa", hint: "<10 mnt", cls: "bg-red-500 hover:bg-red-400" },
  { g: 1, label: "Sulit", hint: "", cls: "bg-amber-500 hover:bg-amber-400" },
  { g: 2, label: "Bisa", hint: "", cls: "bg-indigo-600 hover:bg-indigo-500" },
  { g: 3, label: "Mudah", hint: "", cls: "bg-emerald-600 hover:bg-emerald-500" },
] as const;

export function FlashcardSession({ cards }: { cards: SessionCard[] }) {
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [done, setDone] = useState(0);

  if (queue.length === 0) {
    return (
      <div className="card text-center">
        <p className="text-5xl">✅</p>
        <h2 className="mt-2 text-xl font-semibold">
          {done > 0 ? `Mantap! ${done} kartu sudah diulang.` : "Tidak ada kartu yang perlu diulang sekarang."}
        </h2>
        <p className="mt-1 text-black/60 dark:text-white/60">Kembali lagi nanti — kartu akan muncul saat waktunya diulang.</p>
        <Link href="/dashboard" className="btn mt-4">Lanjut belajar</Link>
      </div>
    );
  }

  const card = queue[0];
  const front = reverse ? card.meaning : card.word;

  function grade(g: number) {
    gradeCard(card.id, g).catch(() => {});
    setFlipped(false);
    setDone((d) => d + 1);
    // Kartu yang "lupa" diulang lagi di akhir sesi ini.
    setQueue((q) => (g === 0 ? [...q.slice(1), q[0]] : q.slice(1)));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-black/60 dark:text-white/60">
        <span>{queue.length} kartu tersisa</span>
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} />
          Indonesia → Inggris
        </label>
      </div>

      <button
        onClick={() => {
          setFlipped(!flipped);
          if (!flipped && reverse) speak(card.word.replace(/\s*\(.*\)/, ""));
        }}
        className="card flex min-h-64 w-full flex-col items-center justify-center gap-3 text-center transition hover:shadow-md"
      >
        <p className="text-xs uppercase tracking-wide text-black/40 dark:text-white/40">{card.lessonTitle}</p>
        <p className="text-3xl font-bold">{front}</p>
        {flipped ? (
          <div className="space-y-2">
            <p className="text-xl text-indigo-600 dark:text-indigo-400">{reverse ? card.word : card.meaning}</p>
            <p className="italic text-black/70 dark:text-white/70">“{card.example}”</p>
          </div>
        ) : (
          <p className="text-sm text-black/40 dark:text-white/40">Ketuk untuk melihat jawaban</p>
        )}
      </button>

      <div className="flex justify-center gap-2">
        <button className="btn-ghost text-sm" onClick={() => speak(card.word.replace(/\s*\(.*\)/, ""))}>🔊 Kata</button>
        <button className="btn-ghost text-sm" onClick={() => speak(card.example)}>🔊 Contoh</button>
      </div>

      {flipped ? (
        <div className="grid grid-cols-4 gap-2">
          {GRADES.map((b) => (
            <button key={b.g} onClick={() => grade(b.g)} className={`rounded-xl py-3 font-semibold text-white ${b.cls}`}>
              {b.label}
            </button>
          ))}
        </div>
      ) : (
        <button className="btn w-full py-3" onClick={() => setFlipped(true)}>Tampilkan jawaban</button>
      )}
    </div>
  );
}
