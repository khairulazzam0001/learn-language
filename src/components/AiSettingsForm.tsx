"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PROVIDERS, getProvider } from "@/lib/ai/providers";
import { fetchModels, resetAiSettings, saveAiSettings, testConnection } from "@/app/actions/ai";

type Props = {
  initial: { provider: string; model: string; baseUrl: string } | null;
  keyHint: string | null;
  storedProvider: string | null;
  serverKeys: Record<string, boolean>;
};

type Notice = { kind: "ok" | "error" | "info"; text: string } | null;

export function AiSettingsForm({ initial, keyHint, storedProvider, serverKeys }: Props) {
  const router = useRouter();
  const [providerId, setProviderId] = useState(initial?.provider ?? "anthropic");
  const [model, setModel] = useState(initial?.model ?? getProvider("anthropic")?.defaultModel ?? "");
  const [baseUrl, setBaseUrl] = useState(initial?.baseUrl ?? "");
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const provider = getProvider(providerId)!;
  const hasStoredKey = storedProvider === providerId && !!keyHint;
  const draft = { provider: providerId, apiKey, baseUrl, model };

  function selectProvider(id: string) {
    setProviderId(id);
    setModels([]);
    setNotice(null);
    setApiKey("");
    setModel(id === initial?.provider ? initial.model : (getProvider(id)?.defaultModel ?? ""));
  }

  async function run<T>(label: string, fn: () => Promise<T>) {
    setBusy(label);
    setNotice(null);
    try {
      return await fn();
    } finally {
      setBusy(null);
    }
  }

  const loadModels = () =>
    run("models", async () => {
      const r = await fetchModels(draft);
      if (!r.ok) return setNotice({ kind: "error", text: r.error });
      setModels(r.data);
      if (!model && r.data[0]) setModel(r.data[0]);
      setNotice({ kind: "info", text: `${r.data.length} model ditemukan. Pilih salah satu di kolom Model.` });
    });

  const test = () =>
    run("test", async () => {
      const r = await testConnection(draft);
      setNotice(r.ok ? { kind: "ok", text: `Berhasil! Balasan: “${r.data}”` } : { kind: "error", text: r.error });
    });

  const save = () =>
    run("save", async () => {
      const r = await saveAiSettings(draft);
      if (!r.ok) return setNotice({ kind: "error", text: r.error });
      setApiKey("");
      setNotice({ kind: "ok", text: "Pengaturan disimpan. Partner roleplay sekarang memakai provider ini." });
      startTransition(() => router.refresh());
    });

  const reset = () =>
    run("reset", async () => {
      await resetAiSettings();
      setNotice({ kind: "info", text: "Pengaturan pribadi dihapus. Kembali memakai default server (jika ada)." });
      startTransition(() => router.refresh());
    });

  return (
    <div className="card space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-1 font-semibold">1. Pilih provider</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PROVIDERS.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-3 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50 dark:border-white/15 dark:has-[:checked]:bg-indigo-950"
            >
              <input type="radio" name="provider" checked={providerId === p.id} onChange={() => selectProvider(p.id)} className="mt-1" />
              <span>
                <span className="font-medium">{p.label}</span>
                {serverKeys[p.id] && (
                  <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    key server
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
        <p className="text-sm text-black/60 dark:text-white/60">
          {provider.note}{" "}
          {provider.keyUrl && (
            <a href={provider.keyUrl} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Dapatkan API key →
            </a>
          )}
        </p>
      </fieldset>

      {provider.customBaseUrl && (
        <label className="block space-y-1">
          <span className="font-semibold">Base URL</span>
          <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="http://localhost:11434/v1" className="input" />
        </label>
      )}

      <label className="block space-y-1">
        <span className="font-semibold">2. API key {provider.customBaseUrl && <span className="font-normal">(opsional)</span>}</span>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={
            hasStoredKey
              ? `Tersimpan (${keyHint}) — kosongkan untuk tetap memakai key ini`
              : serverKeys[provider.id]
                ? "Kosongkan untuk memakai key dari server"
                : "Tempel API key di sini"
          }
          autoComplete="off"
          className="input font-mono"
        />
      </label>

      <div className="space-y-1">
        <span className="font-semibold">3. Model</span>
        <div className="flex gap-2">
          <input
            list="model-options"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Klik “Muat daftar model” atau ketik nama model"
            className="input font-mono"
          />
          <button type="button" className="btn-ghost shrink-0 text-sm" onClick={loadModels} disabled={!!busy}>
            {busy === "models" ? "Memuat…" : "Muat daftar model"}
          </button>
        </div>
        <datalist id="model-options">
          {models.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        {models.length > 0 && (
          <select value={models.includes(model) ? model : ""} onChange={(e) => setModel(e.target.value)} className="input mt-2">
            <option value="" disabled>
              Pilih dari {models.length} model…
            </option>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        )}
      </div>

      {notice && (
        <p
          className={`rounded-xl px-3 py-2 text-sm ${
            notice.kind === "ok"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
              : notice.kind === "error"
                ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                : "bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={save} disabled={!!busy}>
          {busy === "save" ? "Menyimpan…" : "Simpan"}
        </button>
        <button type="button" className="btn-ghost" onClick={test} disabled={!!busy}>
          {busy === "test" ? "Menguji…" : "Tes koneksi"}
        </button>
        {initial && (
          <button type="button" className="btn-ghost ml-auto text-red-600 dark:text-red-400" onClick={reset} disabled={!!busy}>
            Hapus pengaturan
          </button>
        )}
      </div>
    </div>
  );
}
