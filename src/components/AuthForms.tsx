"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";
import { LEVELS } from "@/content/types";

function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-semibold">Masuk</h1>
      <ErrorBox error={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Kata sandi</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      <button className="btn w-full" disabled={pending}>
        {pending ? "Memproses…" : "Masuk"}
      </button>
      <p className="text-center text-sm text-black/60 dark:text-white/60">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-indigo-600 dark:text-indigo-400">
          Daftar
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-semibold">Buat akun</h1>
      <ErrorBox error={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Nama</span>
        <input name="name" required autoComplete="name" className="input" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Kata sandi (min. 8 karakter)</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Level kemampuanmu saat ini</legend>
        {LEVELS.map((l, i) => (
          <label
            key={l.id}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-3 has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50 dark:border-white/15 dark:has-[:checked]:bg-indigo-950"
          >
            <input type="radio" name="level" value={l.id} defaultChecked={i === 0} className="mt-1" />
            <span>
              <span className="font-medium">{l.label}</span>
              <span className="block text-sm text-black/60 dark:text-white/60">{l.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <button className="btn w-full" disabled={pending}>
        {pending ? "Memproses…" : "Daftar"}
      </button>
      <p className="text-center text-sm text-black/60 dark:text-white/60">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-indigo-600 dark:text-indigo-400">
          Masuk
        </Link>
      </p>
    </form>
  );
}
