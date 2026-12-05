import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";
import type { Level } from "@/content/types";

export type User = { id: number; name: string; email: string; level: Level };

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const uid = await readSession();
  if (!uid) return null;
  const row = db
    .prepare("SELECT id, name, email, level FROM users WHERE id = ?")
    .get(uid) as User | undefined;
  return row ?? null;
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
