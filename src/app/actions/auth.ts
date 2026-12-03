"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";

export type AuthState = { error?: string } | undefined;

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(200),
  level: z.enum(["beginner", "intermediate", "advanced"]),
});

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password, level } = parsed.data;

  const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(email);
  if (exists) return { error: "Email sudah terdaftar. Silakan masuk." };

  const hash = await bcrypt.hash(password, 10);
  const res = db
    .prepare("INSERT INTO users (name, email, password_hash, level) VALUES (?, ?, ?, ?)")
    .run(name, email, hash, level);
  await createSession(Number(res.lastInsertRowid));
  redirect("/dashboard");
}

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid"),
  password: z.string().min(1, "Masukkan kata sandi"),
});

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = LoginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { email, password } = parsed.data;

  const user = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email) as
    | { id: number; password_hash: string }
    | undefined;
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: "Email atau kata sandi salah." };
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
