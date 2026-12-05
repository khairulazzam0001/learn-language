# Ngomong English 🗣️

Aplikasi web untuk belajar bahasa Inggris (untuk penutur Bahasa Indonesia), semua level.

## Fitur

- **Materi bertahap**: 12 pelajaran (Pemula → Menengah → Mahir). Lulus kuis (≥70%) untuk membuka pelajaran berikutnya.
- **Pelajaran grammar**: penjelasan dalam Bahasa Indonesia, pola kalimat, dan contoh yang bisa didengarkan.
- **Flashcard kosakata**: spaced repetition (SM-2). Kosakata masuk otomatis setelah lulus kuis.
- **Kuis pilihan ganda**: pembahasan untuk tiap jawaban; nilai dihitung di server.
- **Latihan pengucapan**: text-to-speech + speech recognition di browser (Web Speech API), dengan skor per kata.
- **Roleplay dengan AI**: 9 skenario percakapan (kafe, hotel, wawancara kerja, dll.) yang menyesuaikan level, dengan koreksi singkat dalam Bahasa Indonesia.
- **Pilihan provider AI**: Claude, ChatGPT (OpenAI), Gemini, OpenRouter, Groq, DeepSeek, atau server OpenAI-compatible apa pun (mis. Ollama lokal). Tiap pengguna bisa memilih provider, memuat daftar model, tes koneksi, dan menyimpan API key sendiri di menu **Pengaturan**. Key disimpan terenkripsi (AES-256-GCM).
- **Akun & progres**: daftar/masuk, progres tersimpan di server (SQLite), streak, dan statistik.

## Teknologi

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · SQLite (`node:sqlite`, bawaan Node ≥ 22) · JWT cookie (`jose`) + `bcryptjs` · SDK resmi Anthropic, OpenAI, dan Google GenAI.

## Menjalankan

Butuh **Node.js 22.13+** (disarankan 24).

Di Windows cukup klik dua kali **`jalankan-server.bat`**. Panduan lengkap untuk pengguna ada di [PANDUAN-MENJALANKAN-SERVER.md](PANDUAN-MENJALANKAN-SERVER.md).

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Buka http://localhost:3000.

Variabel di `.env.local`:

| Variabel | Keterangan |
|---|---|
| `SESSION_SECRET` | String acak ≥ 32 karakter untuk menandatangani sesi login. |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY` | (opsional) Key default server, dipakai bila pengguna belum mengisi key sendiri di Pengaturan. |
| `AI_PROVIDER`, `AI_MODEL` | (opsional) Provider & model default server, mis. `AI_PROVIDER=gemini`. |
| `DATABASE_PATH` | (opsional) Lokasi file SQLite; default `./data/app.db`. |

> Catatan Windows: script `dev`/`build` memakai `--webpack` dan paket `@next/swc-wasm-nodejs`, karena di mesin ini kebijakan Windows Application Control memblokir binary native SWC.

## Struktur

```
src/
  app/
    (auth)/login, register      halaman masuk & daftar
    (app)/dashboard             jalur belajar & statistik
    (app)/lessons/[id]          materi, kosakata, pengucapan, kuis
    (app)/flashcards            sesi spaced repetition
    (app)/pronunciation         latihan pengucapan
    (app)/grammar               ringkasan semua topik grammar
    (app)/roleplay/[id]         chat roleplay dengan AI
    (app)/settings              pilih provider AI, model, dan API key
    api/roleplay                endpoint streaming ke provider AI
    actions/                    server actions (auth, kuis, flashcard, …)
  content/                      kurikulum (pelajaran & skenario)
  lib/ai/                       provider AI (Claude/OpenAI/Gemini/…), streaming, daftar model
  lib/                          db, sesi, progres/SRS, prompt roleplay, speech
```

Menambah materi cukup dengan mengedit file di `src/content/`.
