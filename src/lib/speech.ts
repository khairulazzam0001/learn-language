"use client";

import { useSyncExternalStore } from "react";

/** Utilitas Web Speech API (text-to-speech & speech recognition) di browser. */

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

// ---------- Pengaturan suara (disimpan di localStorage, per perangkat) ----------

export type VoiceSettings = {
  /** Partner roleplay menjawab dengan suara. */
  autoSpeak: boolean;
  /** Mode percakapan: setelah AI selesai bicara, mikrofon menyala dan jawabanmu terkirim otomatis. */
  handsFree: boolean;
  /** voiceURI pilihan; "" = otomatis. */
  voiceURI: string;
  rate: number;
};

const SETTINGS_KEY = "ll-voice-settings";
const DEFAULT_SETTINGS: VoiceSettings = { autoSpeak: true, handsFree: false, voiceURI: "", rate: 0.95 };
const settingsListeners = new Set<() => void>();
let settingsCache: VoiceSettings | null = null;

export function getVoiceSettings(): VoiceSettings {
  if (settingsCache) return settingsCache;
  let stored: Partial<VoiceSettings> = {};
  try {
    stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
  } catch {}
  settingsCache = { ...DEFAULT_SETTINGS, ...stored };
  return settingsCache;
}

export function setVoiceSettings(patch: Partial<VoiceSettings>) {
  settingsCache = { ...getVoiceSettings(), ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settingsCache));
  } catch {}
  settingsListeners.forEach((l) => l());
}

export function useVoiceSettings(): VoiceSettings {
  return useSyncExternalStore(
    (cb) => {
      settingsListeners.add(cb);
      return () => settingsListeners.delete(cb);
    },
    getVoiceSettings,
    () => DEFAULT_SETTINGS,
  );
}

// ---------- Daftar suara bahasa Inggris ----------

const NO_VOICES: SpeechSynthesisVoice[] = [];
let voicesCache: SpeechSynthesisVoice[] = NO_VOICES;

function englishVoices() {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  // Pertahankan referensi array yang sama selama isinya sama (syarat useSyncExternalStore).
  if (all.length !== voicesCache.length || all.some((v, i) => v !== voicesCache[i])) voicesCache = all;
  return voicesCache;
}

export function useEnglishVoices(): SpeechSynthesisVoice[] {
  return useSyncExternalStore(
    (cb) => {
      if (!canSpeak()) return () => {};
      window.speechSynthesis.addEventListener("voiceschanged", cb);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
    },
    () => (canSpeak() ? englishVoices() : NO_VOICES),
    () => NO_VOICES,
  );
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const chosen = getVoiceSettings().voiceURI;
  return (
    (chosen ? voices.find((v) => v.voiceURI === chosen) : undefined) ??
    voices.find((v) => v.lang === "en-US" && /natural|google|samantha|aria|jenny/i.test(v.name)) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en"))
  );
}

function utterance(text: string, rate?: number) {
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  u.lang = v?.lang ?? "en-US";
  if (v) u.voice = v;
  u.rate = rate ?? getVoiceSettings().rate;
  return u;
}

/** Bacakan teks (menghentikan bacaan sebelumnya). */
export function speak(text: string, rate?: number) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance(text, rate));
}

/** Tambahkan teks ke antrean bacaan tanpa memotong yang sedang dibacakan. Resolve saat selesai dibacakan. */
export function enqueueSpeech(text: string): Promise<void> {
  if (!canSpeak() || !text.trim()) return Promise.resolve();
  return new Promise((resolve) => {
    const u = utterance(text);
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

type RecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getRecognition(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function canRecognize() {
  return !!getRecognition();
}

export type Listening = { stop: () => void; result: Promise<string> };

/** Mulai merekam suara; resolve dengan transkrip saat pengguna berhenti bicara. */
export function listen(): Listening {
  const Ctor = getRecognition();
  if (!Ctor) {
    return { stop() {}, result: Promise.reject(new Error("Browser tidak mendukung pengenalan suara. Gunakan Chrome atau Edge.")) };
  }
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  const result = new Promise<string>((resolve, reject) => {
    let text = "";
    rec.onresult = (e) => {
      text = Array.from(e.results).map((r) => r[0].transcript).join(" ");
    };
    rec.onerror = (e) => {
      const map: Record<string, string> = {
        "not-allowed": "Izin mikrofon ditolak. Izinkan akses mikrofon di browser.",
        "no-speech": "Tidak ada suara terdeteksi. Coba lagi.",
        "audio-capture": "Mikrofon tidak ditemukan.",
        "service-not-allowed":
          "Browser ini tidak menyediakan layanan pengenalan suara (umum di browser bawaan aplikasi, Brave, atau Chromium). Buka http://localhost:3000 di Google Chrome atau Microsoft Edge.",
        network: "Layanan pengenalan suara butuh koneksi internet. Periksa koneksimu lalu coba lagi.",
      };
      reject(new Error(map[e.error] ?? `Gagal mengenali suara (${e.error}).`));
    };
    rec.onend = () => resolve(text);
  });
  rec.start();
  return { stop: () => rec.stop(), result };
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Bandingkan target dan transkrip per kata (LCS). Kembalikan skor 0–100 dan status tiap kata target. */
export function scorePronunciation(target: string, said: string) {
  const a = normalize(target);
  const b = normalize(said);
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const matched = new Array<boolean>(a.length).fill(false);
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { matched[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const lcs = dp[0][0];
  const precision = b.length ? lcs / b.length : 0;
  const recall = a.length ? lcs / a.length : 0;
  const score = precision + recall ? Math.round(((2 * precision * recall) / (precision + recall)) * 100) : 0;
  return { score, words: a.map((w, k) => ({ word: w, ok: matched[k] })) };
}

const noopSubscribe = () => () => {};

/** Deteksi dukungan pengenalan suara tanpa mismatch hidrasi (server selalu false). */
export function useCanRecognize() {
  return useSyncExternalStore(noopSubscribe, canRecognize, () => false);
}
