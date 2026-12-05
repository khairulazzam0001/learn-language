"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { encrypt, decrypt } from "@/lib/crypto";
import { getProvider } from "@/lib/ai/providers";
import { envKey, getUserAiRow, configProblem, type AiConfig } from "@/lib/ai/config";
import { listModels, streamChat, AiError } from "@/lib/ai/chat";

const Draft = z.object({
  provider: z.string(),
  apiKey: z.string().trim().max(500).optional().default(""),
  baseUrl: z.string().trim().max(300).optional().default(""),
  model: z.string().trim().max(200).optional().default(""),
});
type DraftInput = z.input<typeof Draft>;

function validBaseUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Bangun konfigurasi dari isian form; key kosong = pakai key tersimpan (provider sama) atau key server. */
async function draftConfig(input: DraftInput): Promise<AiConfig> {
  const user = await requireUser();
  const d = Draft.parse(input);
  const provider = getProvider(d.provider);
  if (!provider) throw new AiError("Provider tidak dikenal.");
  const row = getUserAiRow(user.id);
  const stored = row?.provider === provider.id && row.api_key_enc ? decrypt(row.api_key_enc) : null;
  const baseUrl = provider.baseUrl ?? (d.baseUrl || row?.base_url || null);
  if (provider.customBaseUrl && (!baseUrl || !validBaseUrl(baseUrl))) {
    throw new AiError("Isi base URL yang valid (diawali http:// atau https://).");
  }
  return {
    provider,
    model: d.model || provider.defaultModel || "",
    apiKey: d.apiKey || stored || envKey(provider),
    baseUrl,
    source: "user",
  };
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown): { ok: false; error: string } {
  if (err instanceof AiError) return { ok: false, error: err.message };
  if (err instanceof z.ZodError) return { ok: false, error: "Isian tidak valid." };
  console.error(err);
  return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

export async function fetchModels(input: DraftInput): Promise<Result<string[]>> {
  try {
    const cfg = await draftConfig(input);
    if (!cfg.apiKey && !cfg.provider.customBaseUrl) throw new AiError("Masukkan API key terlebih dahulu.");
    return { ok: true, data: await listModels(cfg) };
  } catch (err) {
    return fail(err);
  }
}

export async function testConnection(input: DraftInput): Promise<Result<string>> {
  try {
    const cfg = await draftConfig(input);
    const problem = configProblem(cfg);
    if (problem) throw new AiError(problem);
    let reply = "";
    for await (const t of streamChat(cfg, "You are a connection test. Reply with one short friendly English sentence.", [
      { role: "user", content: "Say hello to an English learner." },
    ])) {
      reply += t;
      if (reply.length > 300) break;
    }
    return { ok: true, data: reply.trim() || "(balasan kosong)" };
  } catch (err) {
    return fail(err);
  }
}

export async function saveAiSettings(input: DraftInput & { clearKey?: boolean }): Promise<Result<null>> {
  try {
    const user = await requireUser();
    const d = Draft.parse(input);
    const provider = getProvider(d.provider);
    if (!provider) throw new AiError("Provider tidak dikenal.");
    const model = d.model || provider.defaultModel;
    if (!model) throw new AiError("Pilih atau ketik nama model.");
    if (provider.customBaseUrl && !validBaseUrl(d.baseUrl)) {
      throw new AiError("Isi base URL yang valid (diawali http:// atau https://).");
    }

    const row = getUserAiRow(user.id);
    let keyEnc: string | null = null;
    if (d.apiKey) keyEnc = encrypt(d.apiKey);
    else if (!input.clearKey && row?.provider === provider.id) keyEnc = row.api_key_enc;
    if (!keyEnc && !envKey(provider) && !provider.customBaseUrl) {
      throw new AiError(`Masukkan API key untuk ${provider.label}.`);
    }

    db.prepare(
      `INSERT INTO ai_settings (user_id, provider, model, base_url, api_key_enc, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET provider = excluded.provider, model = excluded.model,
         base_url = excluded.base_url, api_key_enc = excluded.api_key_enc, updated_at = excluded.updated_at`,
    ).run(user.id, provider.id, model, provider.customBaseUrl ? d.baseUrl : null, keyEnc);
    revalidatePath("/settings");
    revalidatePath("/roleplay");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err);
  }
}

export async function resetAiSettings(): Promise<Result<null>> {
  const user = await requireUser();
  db.prepare("DELETE FROM ai_settings WHERE user_id = ?").run(user.id);
  revalidatePath("/settings");
  revalidatePath("/roleplay");
  return { ok: true, data: null };
}
