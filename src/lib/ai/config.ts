import "server-only";
import { db } from "../db";
import { decrypt } from "../crypto";
import { PROVIDERS, getProvider, type ProviderInfo } from "./providers";

export type AiConfig = {
  provider: ProviderInfo;
  model: string;
  apiKey: string | null;
  baseUrl: string | null;
  source: "user" | "server";
};

type SettingsRow = { provider: string; model: string; base_url: string | null; api_key_enc: string | null };

export function getUserAiRow(userId: number): SettingsRow | undefined {
  return db
    .prepare("SELECT provider, model, base_url, api_key_enc FROM ai_settings WHERE user_id = ?")
    .get(userId) as SettingsRow | undefined;
}

export function envKey(p: ProviderInfo): string | null {
  return process.env[p.envKey]?.trim() || null;
}

/** Provider yang punya API key di .env server (hanya statusnya yang dikirim ke klien, bukan key-nya). */
export function serverKeyStatus(): Record<string, boolean> {
  return Object.fromEntries(PROVIDERS.map((p) => [p.id, !!envKey(p)]));
}

function serverDefault(): AiConfig | null {
  const wanted = process.env.AI_PROVIDER ? getProvider(process.env.AI_PROVIDER) : undefined;
  const provider = wanted ?? PROVIDERS.find((p) => envKey(p));
  if (!provider) return null;
  const model = process.env.AI_MODEL?.trim() || provider.defaultModel;
  if (!model) return null;
  return {
    provider,
    model,
    apiKey: envKey(provider),
    baseUrl: provider.baseUrl ?? (process.env.AI_BASE_URL?.trim() || null),
    source: "server",
  };
}

/** Konfigurasi AI yang berlaku untuk pengguna: pengaturan pribadi dulu, lalu default server. */
export function resolveAiConfig(userId: number): AiConfig | null {
  const row = getUserAiRow(userId);
  const provider = row && getProvider(row.provider);
  if (row && provider) {
    const apiKey = (row.api_key_enc && decrypt(row.api_key_enc)) || envKey(provider);
    return {
      provider,
      model: row.model,
      apiKey,
      baseUrl: provider.baseUrl ?? row.base_url,
      source: "user",
    };
  }
  return serverDefault();
}

/** Kenapa konfigurasi belum bisa dipakai (null = siap). */
export function configProblem(cfg: AiConfig | null): string | null {
  if (!cfg) return "Provider AI belum diatur. Buka menu Pengaturan untuk memilih provider dan memasukkan API key.";
  if (!cfg.model) return "Model AI belum dipilih. Buka menu Pengaturan.";
  if (cfg.provider.customBaseUrl && !cfg.baseUrl) return "Base URL untuk provider kustom belum diisi.";
  if (!cfg.apiKey && !cfg.provider.customBaseUrl) {
    return `API key untuk ${cfg.provider.label} belum diisi. Buka menu Pengaturan.`;
  }
  return null;
}
