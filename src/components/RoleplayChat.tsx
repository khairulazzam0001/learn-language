"use client";

import { useEffect, useRef, useState } from "react";
import {
  enqueueSpeech,
  getVoiceSettings,
  listen,
  setVoiceSettings,
  speak,
  stopSpeaking,
  useCanRecognize,
  useEnglishVoices,
  useVoiceSettings,
  type Listening,
} from "@/lib/speech";

type Msg = { id: string; role: "user" | "assistant"; content: string };

const TIP = "[[TIP]]";

function splitTip(content: string) {
  const i = content.indexOf(TIP);
  if (i === -1) return { reply: content.trim(), tip: null as string | null };
  return { reply: content.slice(0, i).trim(), tip: content.slice(i + TIP.length).trim() || null };
}

/** Bagian balasan yang dibacakan: hanya teks karakter (tanpa koreksi [[TIP]]) dan tanpa simbol markdown. */
function spokenPart(full: string) {
  const i = full.indexOf(TIP);
  return i === -1 ? full : full.slice(0, i);
}
const clean = (s: string) => s.replace(/[*_#`~]/g, "").trim();
/** Posisi akhir kalimat lengkap terakhir di `text` mulai dari `from` (untuk membacakan sambil streaming). */
function lastSentenceEnd(text: string, from: number) {
  const re = /[.!?…]+["')\]]*\s+/g;
  re.lastIndex = from;
  let end = from;
  for (let m = re.exec(text); m; m = re.exec(text)) end = m.index + m[0].length;
  return end;
}

export function RoleplayChat({ conversationId, initial }: { conversationId: number; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const voice = useVoiceSettings();
  const voices = useEnglishVoices();
  const mic = useCanRecognize();
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const session = useRef<Listening | null>(null);
  /** Naik setiap kali bacaan dihentikan, agar antrean lama tidak memicu mode percakapan. */
  const speechGen = useRef(0);
  const sendRef = useRef<(text: string) => void>(() => {});

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  // Bacakan pembuka percakapan baru (sekali saat halaman dibuka).
  useEffect(() => {
    if (initial.length === 1 && initial[0].role === "assistant" && getVoiceSettings().autoSpeak) {
      speak(clean(splitTip(initial[0].content).reply));
    }
    return () => {
      // speechGen adalah penghitung (bukan node DOM); justru nilai terbarunya yang ingin dinaikkan.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      speechGen.current++;
      stopSpeaking();
      session.current?.stop();
    };
  }, [initial]);

  function interruptSpeech() {
    speechGen.current++;
    stopSpeaking();
    setSpeaking(false);
  }

  async function startListening(autoSend: boolean) {
    setError(null);
    setListening(true);
    const s = listen();
    session.current = s;
    try {
      const said = (await s.result).trim();
      if (!said) {
        if (autoSend) setError("Tidak ada suara terdeteksi. Klik 🎙️ untuk bicara lagi.");
        return;
      }
      if (autoSend) sendRef.current(said);
      else setInput((v) => (v ? `${v} ${said}` : said));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      session.current = null;
      setListening(false);
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    interruptSpeech();
    setError(null);
    setInput("");
    setBusy(true);
    const aiId = `ai-${Date.now()}`;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", content: message }, { id: aiId, role: "assistant", content: "" }]);

    const gen = speechGen.current;
    const speakOn = getVoiceSettings().autoSpeak;
    let spokenUpTo = 0;
    let lastSpeech: Promise<void> = Promise.resolve();
    const queue = (chunk: string) => {
      const t = clean(chunk);
      if (!t || gen !== speechGen.current) return;
      setSpeaking(true);
      lastSpeech = enqueueSpeech(t);
    };

    let ok = false;
    try {
      const res = await fetch("/api/roleplay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message }),
      });
      if (!res.ok || !res.body) throw new Error((await res.text()) || "Gagal menghubungi server.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, content: full } : x)));
        // Bacakan per kalimat selagi balasan masih mengalir, supaya AI terdengar langsung menjawab.
        if (speakOn) {
          const text = spokenPart(full);
          const end = lastSentenceEnd(text, spokenUpTo);
          if (end > spokenUpTo) {
            queue(text.slice(spokenUpTo, end));
            spokenUpTo = end;
          }
        }
      }
      if (speakOn) queue(spokenPart(full).slice(spokenUpTo));
      ok = true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMessages((m) => m.filter((x) => x.id !== aiId || x.content));
    } finally {
      setBusy(false);
    }

    await lastSpeech;
    if (gen !== speechGen.current) return; // dihentikan / pesan baru dikirim
    setSpeaking(false);
    // Mode percakapan: setelah AI selesai bicara, langsung dengarkan jawabanmu.
    if (ok && getVoiceSettings().handsFree && mic && !session.current) startListening(true);
  }
  sendRef.current = send;

  function toggleMic() {
    if (listening) {
      session.current?.stop();
      return;
    }
    interruptSpeech();
    startListening(voice.handsFree);
  }

  return (
    <div className="card flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => setVoiceSettings({ autoSpeak: !voice.autoSpeak })}
          className={`rounded-full px-3 py-1.5 font-medium ${
            voice.autoSpeak ? "bg-indigo-600 text-white" : "bg-black/5 text-black/70 dark:bg-white/10 dark:text-white/70"
          }`}
          aria-pressed={voice.autoSpeak}
          title="AI menjawab dengan suara"
        >
          {voice.autoSpeak ? "🔊 Suara AI: aktif" : "🔇 Suara AI: mati"}
        </button>
        {mic && (
          <button
            type="button"
            onClick={() => setVoiceSettings({ handsFree: !voice.handsFree, ...(!voice.handsFree && { autoSpeak: true }) })}
            className={`rounded-full px-3 py-1.5 font-medium ${
              voice.handsFree ? "bg-emerald-600 text-white" : "bg-black/5 text-black/70 dark:bg-white/10 dark:text-white/70"
            }`}
            aria-pressed={voice.handsFree}
            title="Setelah AI selesai bicara, mikrofon menyala dan jawabanmu terkirim otomatis"
          >
            🗣️ Mode percakapan: {voice.handsFree ? "aktif" : "mati"}
          </button>
        )}
        {speaking && (
          <button type="button" onClick={interruptSpeech} className="rounded-full bg-red-500 px-3 py-1.5 font-medium text-white">
            ⏹ Hentikan suara
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowVoice((v) => !v)}
          className="ml-auto rounded-full px-3 py-1.5 text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/10"
          aria-expanded={showVoice}
        >
          ⚙️ Atur suara
        </button>
      </div>

      {showVoice && (
        <div className="grid gap-3 rounded-xl bg-black/5 p-3 text-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end dark:bg-white/5">
          <label className="block space-y-1">
            <span className="font-medium">Suara</span>
            <select value={voice.voiceURI} onChange={(e) => setVoiceSettings({ voiceURI: e.target.value })} className="input py-2">
              <option value="">Otomatis</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-medium">Kecepatan: {voice.rate.toFixed(2)}×</span>
            <input
              type="range"
              min={0.6}
              max={1.3}
              step={0.05}
              value={voice.rate}
              onChange={(e) => setVoiceSettings({ rate: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </label>
          <button type="button" className="btn-ghost" onClick={() => speak("Hi! Nice to meet you. How are you doing today?")}>
            ▶ Tes suara
          </button>
          {voices.length === 0 && (
            <p className="text-black/60 sm:col-span-3 dark:text-white/60">
              Browser ini belum menyediakan suara bahasa Inggris. Coba Chrome atau Edge.
            </p>
          )}
        </div>
      )}

      <div className="flex max-h-[60vh] min-h-[50vh] flex-col gap-3 overflow-y-auto pr-1">
        {messages.map((m) => {
          if (m.role === "user") {
            return (
              <div key={m.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2 text-white">
                {m.content}
              </div>
            );
          }
          const { reply, tip } = splitTip(m.content);
          return (
            <div key={m.id} className="flex max-w-[85%] flex-col gap-2 self-start">
              <div className="rounded-2xl rounded-bl-sm bg-black/5 px-4 py-2 dark:bg-white/10">
                {reply || <span className="animate-pulse text-black/40 dark:text-white/40">mengetik…</span>}
                {reply && (
                  <button
                    onClick={() => {
                      interruptSpeech();
                      speak(clean(reply));
                    }}
                    className="ml-2 align-middle text-sm opacity-60 hover:opacity-100"
                    aria-label="Dengarkan"
                  >
                    🔊
                  </button>
                )}
              </div>
              {tip && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
                  💡 {tip}
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2"
      >
        {mic && (
          <button
            type="button"
            onClick={toggleMic}
            className={`h-11 w-11 shrink-0 rounded-full text-xl ${listening ? "animate-pulse bg-red-500 text-white" : "bg-black/5 hover:bg-black/10 dark:bg-white/10"}`}
            aria-label={listening ? "Berhenti merekam" : "Bicara"}
            title="Bicara dalam bahasa Inggris"
          >
            {listening ? "⏹" : "🎙️"}
          </button>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          placeholder={listening ? "Mendengarkan…" : "Ketik balasan dalam bahasa Inggris…"}
          className="input max-h-32 min-h-11 flex-1 resize-none"
          maxLength={1000}
        />
        <button className="btn h-11" disabled={busy || !input.trim()}>
          {busy ? "…" : "Kirim"}
        </button>
      </form>
      {voice.handsFree && mic && (
        <p className="text-xs text-black/50 dark:text-white/50">
          Mode percakapan: tekan 🎙️ sekali, lalu bicara. Jawabanmu terkirim otomatis, dan setelah AI selesai menjawab, mikrofon menyala lagi.
        </p>
      )}
    </div>
  );
}
