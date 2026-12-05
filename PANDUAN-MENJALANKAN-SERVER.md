# Panduan Menyalakan Server Ngomong English

Panduan ini untuk menyalakan aplikasi di komputer Anda sendiri (Windows), tanpa bantuan siapa pun.

## Cara tercepat: klik dua kali

1. Buka folder proyek `D:\My-dev\GITHUB\learn-language` di File Explorer.
2. Klik dua kali **`jalankan-server.bat`**.
3. Jendela hitam (terminal) terbuka. Tunggu sampai muncul tulisan seperti ini:

   ```
   ▲ Next.js 16.x
   - Local:   http://localhost:3000
   ✓ Ready in 5s
   ```

4. Buka alamat di baris **`Local:`** itu di **Google Chrome** atau **Microsoft Edge**.

**Jangan tutup jendela hitam itu** selama aplikasi dipakai. Kalau jendelanya ditutup, server ikut mati.

Pada penggunaan pertama, skrip ini otomatis:
- memasang paket yang dibutuhkan (`npm install`, perlu internet, beberapa menit), dan
- membuat file `.env.local` dengan kunci sesi acak.

Mulai pemakaian berikutnya, server langsung menyala dalam beberapa detik.

## Mematikan server

Klik jendela hitamnya, lalu tekan **Ctrl + C**. Kalau muncul pertanyaan `Terminate batch job (Y/N)?`, ketik **Y** lalu Enter. Cara lain: tutup saja jendelanya.

## Cara manual (lewat terminal)

Kalau lebih suka mengetik perintah sendiri, buka PowerShell lalu jalankan:

```powershell
cd D:\My-dev\GITHUB\learn-language
```

```powershell
npm run dev
```

Untuk penggunaan pertama, jalankan `npm install` dulu sebelum `npm run dev`, dan pastikan file `.env.local` sudah ada (lihat bagian di bawah).

## Kebutuhan

| Yang dibutuhkan | Keterangan |
|---|---|
| **Node.js 22.13 atau lebih baru** (disarankan 24) | Unduh versi LTS di https://nodejs.org. Cek dengan perintah `node -v`. |
| **Koneksi internet** | Untuk pemasangan pertama, roleplay AI, dan pengenalan suara. |
| **Chrome atau Edge** | Fitur bicara ke mikrofon hanya jalan di dua browser ini. |

## File `.env.local`

File ini berisi pengaturan rahasia dan **tidak boleh dibagikan atau di-commit ke git**. Isinya:

- `SESSION_SECRET`: kunci acak untuk login. Wajib ada, dan dibuat otomatis oleh `jalankan-server.bat`.
- API key AI: opsional. Lebih mudah diisi lewat menu **⚙️ Pengaturan** di dalam aplikasi. Kalau diisi di sini, key itu jadi default untuk semua akun, misalnya:

  ```
  GEMINI_API_KEY=isi-key-anda
  AI_PROVIDER=gemini
  ```

Setiap kali `.env.local` diubah, matikan lalu nyalakan lagi server-nya.

## Data tersimpan di mana?

Akun, progres belajar, dan riwayat roleplay tersimpan di file `data\app.db`. Jangan hapus file ini kalau tidak ingin kehilangan data. Untuk cadangan, salin file itu saat server sedang mati.

## Mode produksi (opsional)

Mode `npm run dev` di atas sudah cukup untuk dipakai sendiri. Kalau ingin aplikasi lebih cepat, gunakan mode produksi:

```powershell
npm run build
```

```powershell
npm start
```

Jalankan `npm run build` ulang setiap kali kode berubah.

## Jika ada masalah

| Masalah | Solusi |
|---|---|
| `'node' is not recognized` / "Node.js belum terpasang" | Pasang Node.js dari https://nodejs.org, lalu tutup dan buka lagi terminal. |
| Alamatnya bukan `localhost:3000`, misalnya `3001` | Port 3000 sedang dipakai program lain (misalnya proyek Next.js lain). Pakai saja alamat yang muncul di baris `Local:`. Anda perlu login lagi di alamat baru. |
| Ingin tetap pakai port 3000 | Matikan dulu program yang memakainya, atau jalankan `npx next dev --webpack -p 3005` untuk memilih port sendiri. |
| Error tentang `swc` atau "Application Control" | Pastikan memakai `npm run dev` (sudah memakai `--webpack`), bukan `next dev` biasa. |
| Halaman tidak bisa dibuka | Periksa jendela hitam masih terbuka dan sudah muncul `Ready`. |
| Roleplay AI tidak menjawab | Buka **⚙️ Pengaturan**, isi API key, lalu klik **Tes koneksi**. |
| "Gagal mengenali suara" | Buka aplikasi di Chrome atau Edge dan izinkan akses mikrofon. |
| Setelah update, ada error aneh | Matikan server, jalankan `npm install`, lalu nyalakan lagi. |
