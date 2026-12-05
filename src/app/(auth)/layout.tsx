import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-6 text-center text-2xl font-bold">
        🗣️ Ngomong <span className="text-indigo-600 dark:text-indigo-400">English</span>
      </Link>
      <div className="card">{children}</div>
    </main>
  );
}
