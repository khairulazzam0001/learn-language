import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  { icon: "📚", title: "Materi bertahap", desc: "12 pelajaran dari Pemula sampai Mahir. Lulus kuis untuk membuka pelajaran berikutnya." },
  { icon: "🃏", title: "Flashcard pintar", desc: "Kosakata diulang dengan spaced repetition — muncul tepat sebelum kamu lupa." },
  { icon: "✅", title: "Kuis pilihan ganda", desc: "Uji pemahaman grammar dan kosakata dengan pembahasan tiap jawaban." },
  { icon: "🎙️", title: "Latihan pengucapan", desc: "Dengarkan contoh, rekam suaramu, dan lihat kata mana yang sudah tepat." },
  { icon: "📖", title: "Pelajaran grammar", desc: "Penjelasan dalam Bahasa Indonesia dengan pola kalimat dan contoh." },
  { icon: "🤖", title: "Roleplay dengan AI", desc: "Ngobrol di kafe, hotel, sampai wawancara kerja — lengkap dengan koreksi." },
];

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-20">
      <section className="text-center">
        <p className="mb-3 inline-block rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          Belajar bahasa Inggris untuk semua level
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          Berani <span className="text-indigo-600 dark:text-indigo-400">ngomong English</span>,<br />
          sedikit demi sedikit.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-black/60 dark:text-white/60">
          Pelajari grammar, hafalkan kosakata, latih pengucapan, lalu praktikkan langsung lewat percakapan
          roleplay dengan partner AI.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/register" className="btn px-6 py-3 text-lg">Mulai gratis</Link>
          <Link href="/login" className="btn-ghost px-6 py-3 text-lg">Masuk</Link>
        </div>
      </section>
      <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card">
            <div className="text-3xl">{f.icon}</div>
            <h3 className="mt-3 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-black/60 dark:text-white/60">{f.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
