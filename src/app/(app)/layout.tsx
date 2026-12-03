import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { NavLinks } from "@/components/NavLinks";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-black/5 bg-[var(--background)]/85 backdrop-blur dark:border-white/10">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-3">
          <Link href="/dashboard" className="shrink-0 text-lg font-bold">
            🗣️ <span className="hidden sm:inline">Ngomong </span>
            <span className="text-indigo-600 dark:text-indigo-400">English</span>
          </Link>
          <NavLinks />
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-black/60 md:inline dark:text-white/60">Hai, {user.name.split(" ")[0]}</span>
            <Link href="/settings" className="btn-ghost px-3 py-1.5 text-sm" title="Pengaturan AI">
              ⚙️<span className="hidden md:inline"> Pengaturan</span>
            </Link>
            <form action={logout}>
              <button className="btn-ghost px-3 py-1.5 text-sm">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:pb-8">{children}</main>
    </>
  );
}
