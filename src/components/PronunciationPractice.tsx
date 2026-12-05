"use client";

import { useRef, useState } from "react";
import { listen, scorePronunciation, speak, useCanRecognize, type Listening } from "@/lib/speech";
import { savePronunciation } from "@/app/actions/learn";

type Attempt = { said: string; score: number; words: { word: string; ok: boolean }[] };

export function PronunciationPractice({ phrases }: { phrases: string[] }) {
  const [i, setI] = useState(0);
  const supported = useCanRecognize();
  const [recording, setRecording] = useState(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Listening | null>(null);


  const phrase = phrases[i];

  async function record() {
    if (recording) {
      session.current?.stop();
      return;
    }
    setError(null);
    setAttempt(null);
    setRecording(true);
    const s = listen();
    session.current = s;
    try {
      const said = await s.result;
      if (!said.trim()) throw new Error("Tidak ada suara terdeteksi. Coba lagi.");
      const r = scorePronunciation(phrase, said);
      setAttempt({ said, ...r });
      savePronunciation(phrase, r.score).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRecording(false);
    }
  }

  function go(d: number) {
    setI((i + d + phrases.length) % phrases.length);
    setAttempt(null);
    setError(null);
  }

  const verdict = !attempt
    ? null
    : attempt.score >= 90
      ? { text: "Luar biasa! Sangat jelas 🎉", cls: "text-emerald-600 dark:text-emerald-400" }
      : attempt.score >= 70
        ? { text: "Bagus! Hampir sempurna 👍", cls: "text-indigo-600 dark:text-indigo-400" }
        : { text: "Coba lagi — dengarkan contohnya dulu 💪", cls: "text-amber-600 dark:text-amber-400" };

  return (
    <div className="space-y-5 text-center">
      <p className="text-sm text-black/60 dark:text-white/60">
        Kalimat {i + 1} dari {phrases.length} · Dengarkan, lalu tekan 🎙️ dan ucapkan kalimatnya.
      </p>

      <p className="text-2xl font-semibold leading-snug sm:text-3xl">
        {attempt
          ? attempt.words.map((w, k) => (
              <span key={k} className={w.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 underline decoration-wavy"}>
                {phrase.split(/\s+/)[k] ?? w.word}{" "}
              </span>
            ))
          : phrase}
      </p>

      <div className="flex justify-center gap-2">
        <button className="btn-ghost" onClick={() => speak(phrase)}>🔊 Dengarkan</button>
        <button className="btn-ghost" onClick={() => speak(phrase, 0.65)}>🐢 Pelan</button>
      </div>

      {supported ? (
        <button
          onClick={record}
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-3xl text-white shadow-lg transition ${
            recording ? "animate-pulse bg-red-500" : "bg-indigo-600 hover:bg-indigo-500"
          }`}
          aria-label={recording ? "Berhenti merekam" : "Mulai merekam"}
        >
          {recording ? "⏹" : "🎙️"}
        </button>
      ) : (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          Browser ini belum mendukung pengenalan suara. Gunakan Google Chrome atau Microsoft Edge untuk latihan
          pengucapan. Kamu tetap bisa mendengarkan contoh pengucapan.
        </p>
      )}
      {recording && <p className="text-sm text-red-500">Mendengarkan… ucapkan kalimatnya sekarang.</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {attempt && verdict && (
        <div className="space-y-1">
          <p className="text-4xl font-bold">{attempt.score}%</p>
          <p className={`font-medium ${verdict.cls}`}>{verdict.text}</p>
          <p className="text-sm text-black/60 dark:text-white/60">Terdengar: “{attempt.said}”</p>
        </div>
      )}

      <div className="flex justify-between">
        <button className="btn-ghost" onClick={() => go(-1)}>← Sebelumnya</button>
        <button className="btn-ghost" onClick={() => go(1)}>Berikutnya →</button>
      </div>
    </div>
  );
}
