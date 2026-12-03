/** Daftar provider AI yang didukung. Aman diimpor dari klien (tidak berisi rahasia). */

export type ProviderId = "anthropic" | "openai" | "gemini" | "openrouter" | "groq" | "deepseek" | "custom";

export type ProviderInfo = {
  id: ProviderId;
  label: string;
  /** Jenis SDK yang dipakai. */
  kind: "anthropic" | "openai" | "gemini";
  envKey: string;
  defaultModel?: string;
  /** Base URL tetap untuk provider OpenAI-compatible. */
  baseUrl?: string;
  /** Provider kustom: pengguna mengisi base URL sendiri, API key opsional. */
  customBaseUrl?: boolean;
  keyUrl?: string;
  note: string;
};

export const PROVIDERS: ProviderInfo[] = [
  {
    id: "anthropic",
    label: "Claude (Anthropic)",
    kind: "anthropic",
    envKey: "ANTHROPIC_API_KEY",
    defaultModel: "claude-opus-5-5",
    keyUrl: "https://console.anthropic.com/settings/keys",
    note: "Kualitas koreksi & roleplay sangat baik. Berbayar (isi saldo di console).",
  },
  {
    id: "openai",
    label: "ChatGPT (OpenAI)",
    kind: "openai",
    envKey: "OPENAI_API_KEY",
    keyUrl: "https://platform.openai.com/api-keys",
    note: "Model GPT dari OpenAI. Berbayar; langganan ChatGPT Plus tidak termasuk API.",
  },
  {
    id: "gemini",
    label: "Gemini (Google)",
    kind: "gemini",
    envKey: "GEMINI_API_KEY",
    keyUrl: "https://aistudio.google.com/apikey",
    note: "Key dari Google AI Studio; biasanya ada kuota gratis dengan batas pemakaian.",
  },
  {
    id: "openrouter",
    label: "OpenRouter (banyak model)",
    kind: "openai",
    envKey: "OPENROUTER_API_KEY",
    baseUrl: "https://openrouter.ai/api/v1",
    keyUrl: "https://openrouter.ai/keys",
    note: "Satu key untuk ratusan model dari berbagai perusahaan, termasuk beberapa model gratis.",
  },
  {
    id: "groq",
    label: "Groq",
    kind: "openai",
    envKey: "GROQ_API_KEY",
    baseUrl: "https://api.groq.com/openai/v1",
    keyUrl: "https://console.groq.com/keys",
    note: "Model open-source dengan respons sangat cepat; ada kuota gratis.",
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    kind: "openai",
    envKey: "DEEPSEEK_API_KEY",
    baseUrl: "https://api.deepseek.com",
    keyUrl: "https://platform.deepseek.com/api_keys",
    note: "Model DeepSeek dengan harga murah.",
  },
  {
    id: "custom",
    label: "Kustom (OpenAI-compatible)",
    kind: "openai",
    envKey: "CUSTOM_AI_API_KEY",
    customBaseUrl: true,
    note: "Server apa pun yang kompatibel dengan API OpenAI, mis. Ollama lokal (http://localhost:11434/v1) atau LM Studio.",
  },
];

export function getProvider(id: string): ProviderInfo | undefined {
  return PROVIDERS.find((p) => p.id === id);
}
