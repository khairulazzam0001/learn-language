"use client";

import { speak } from "@/lib/speech";

export function SpeakButton({ text, slow = false, label }: { text: string; slow?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text, slow ? 0.7 : 0.95);
      }}
      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950"
      aria-label={label ?? `Dengarkan: ${text}`}
      title={slow ? "Dengarkan pelan" : "Dengarkan"}
    >
      {slow ? "🐢" : "🔊"}
      {label && <span>{label}</span>}
    </button>
  );
}
