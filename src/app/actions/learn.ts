"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getLesson, getCard, PASS_SCORE } from "@/content";
import { recordQuiz, reviewCard, recordPronunciation, type Grade } from "@/lib/progress";

export async function submitQuiz(lessonId: string, answers: number[]) {
  const user = await requireUser();
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error("Pelajaran tidak ditemukan");
  // Nilai dihitung di server, bukan dipercaya dari klien.
  const score = lesson.quiz.reduce((s, q, i) => s + (answers[i] === q.answer ? 1 : 0), 0);
  const pct = recordQuiz(user.id, lessonId, score, lesson.quiz.length);
  revalidatePath("/dashboard");
  return { score, total: lesson.quiz.length, pct, passed: pct >= PASS_SCORE };
}

export async function gradeCard(cardId: string, grade: number) {
  const user = await requireUser();
  if (!getCard(cardId)) throw new Error("Kartu tidak ditemukan");
  const g = z.number().int().min(0).max(3).parse(grade) as Grade;
  reviewCard(user.id, cardId, g);
}

export async function savePronunciation(phrase: string, score: number) {
  const user = await requireUser();
  recordPronunciation(user.id, z.string().max(300).parse(phrase), z.number().parse(score));
}

export async function setLevel(level: string) {
  const user = await requireUser();
  const l = z.enum(["beginner", "intermediate", "advanced"]).parse(level);
  db.prepare("UPDATE users SET level = ? WHERE id = ?").run(l, user.id);
  revalidatePath("/", "layout");
}
