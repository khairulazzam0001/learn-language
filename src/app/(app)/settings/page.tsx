import { requireUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { getUserAiRow, resolveAiConfig, serverKeyStatus } from "@/lib/ai/config";
import { AiSettingsForm } from "@/components/AiSettingsForm";

export default async function SettingsPage() {
  const user = await requireUser();
  const row = getUserAiRow(user.id);
  const active = resolveAiConfig(user.id);

  // Key tidak pernah dikirim ke browser — hanya 4 karakter terakhir untuk penanda.
  const plain = row?.api_key_enc ? decrypt(row.api_key_enc) : null;
  const keyHint = plain ? `••••${plain.slice(-4)}` : null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Pengaturan AI</h1>
        <p className="text-black/60 dark:text-white/60">
          Pilih penyedia AI untuk partner roleplay dan masukkan API key milikmu. Key disimpan terenkripsi di server
          dan tidak pernah ditampilkan lagi.
        </p>
      </div>

      <div className="card text-sm">
        <p className="text-black/60 dark:text-white/60">Sedang dipakai</p>
        {active ? (
          <p className="mt-1 font-medium">
            {active.provider.label} · <code>{active.model}</code>{" "}
            <span className="text-black/50 dark:text-white/50">
              ({active.source === "user" ? "pengaturan pribadimu" : "default server"})
            </span>
          </p>
        ) : (
          <p className="mt-1 font-medium text-amber-700 dark:text-amber-300">Belum ada — roleplay AI belum aktif.</p>
        )}
      </div>

      <AiSettingsForm
        initial={row ? { provider: row.provider, model: row.model, baseUrl: row.base_url ?? "" } : null}
        keyHint={keyHint}
        storedProvider={row?.provider ?? null}
        serverKeys={serverKeyStatus()}
      />
    </div>
  );
}
