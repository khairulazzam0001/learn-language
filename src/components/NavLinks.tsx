"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Belajar", icon: "📚" },
  { href: "/flashcards", label: "Flashcard", icon: "🃏" },
  { href: "/pronunciation", label: "Pengucapan", icon: "🎙️" },
  { href: "/grammar", label: "Grammar", icon: "📖" },
  { href: "/roleplay", label: "Roleplay AI", icon: "🤖" },
];

export function NavLinks() {
  const path = usePathname();
  const active = (href: string) => path === href || (href !== "/dashboard" && path.startsWith(href)) || (href === "/dashboard" && path.startsWith("/lessons"));
  return (
    <>
      {/* Desktop */}
      <nav className="hidden gap-1 sm:flex">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              active(l.href)
                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                : "text-black/70 hover:bg-black/5 dark:text-white/70 dark:hover:bg-white/10"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      {/* Mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-black/10 bg-[var(--background)] sm:hidden dark:border-white/10">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`flex flex-col items-center py-2 text-[11px] ${
              active(l.href) ? "text-indigo-600 dark:text-indigo-400" : "text-black/60 dark:text-white/60"
            }`}
          >
            <span className="text-lg">{l.icon}</span>
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
