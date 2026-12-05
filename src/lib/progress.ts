import "server-only";
import { db } from "./db";
import { LESSONS, PASS_SCORE, cardsForLesson, previousLesson, type Lesson } from "@/content";

export type LessonStatus = "locked" | "available" | "completed";

export function getLessonProgress(userId: number): Map<string, { best: number; completed: boolean }> {
  const rows = db
    .prepare("SELECT lesson_id, best_score, completed_at FROM lesson_progress WHERE user_id = ?")
    .all(userId) as { lesson_id: string; best_score: number; completed_at: string | null }[];
  return new Map(rows.map((r) => [r.lesson_id, { best: r.best_score, completed: !!r.completed_at }]));
}

/** Pelajaran terbuka bila pelajaran sebelumnya selesai, atau bila levelnya <= level awal pengguna. */
export function lessonStatus(
  lesson: Lesson,
  progress: Map<string, { best: number; completed: boolean }>,
  userLevel: string,
): LessonStatus {
  if (progress.get(lesson.id)?.completed) return "completed";
  const order = ["beginner", "intermediate", "advanced"];
  const prev = previousLesson(lesson.id);
  const firstOfStartLevel = prev && prev.level !== lesson.level && order.indexOf(lesson.level) <= order.indexOf(userLevel);
  if (!prev || firstOfStartLevel || progress.get(prev.id)?.completed) return "available";
  return "locked";
}

export function recordQuiz(userId: number, lessonId: string, score: number, total: number) {
  const pct = Math.round((score / total) * 100);
  db.prepare("INSERT INTO quiz_attempts (user_id, lesson_id, score, total) VALUES (?, ?, ?, ?)").run(
    userId, lessonId, score, total,
  );
  db.prepare(
    `INSERT INTO lesson_progress (user_id, lesson_id, best_score, completed_at)
     VALUES (?, ?, ?, CASE WHEN ? >= ? THEN datetime('now') END)
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET
       best_score = MAX(best_score, excluded.best_score),
       completed_at = COALESCE(completed_at, excluded.completed_at)`,
  ).run(userId, lessonId, pct, pct, PASS_SCORE);
  if (pct >= PASS_SCORE) addLessonCards(userId, lessonId);
  return pct;
}

/** Masukkan kosakata pelajaran ke antrean flashcard (jatuh tempo sekarang). */
export function addLessonCards(userId: number, lessonId: string) {
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) return;
  const stmt = db.prepare("INSERT OR IGNORE INTO card_reviews (user_id, card_id) VALUES (?, ?)");
  for (const c of cardsForLesson(lesson)) stmt.run(userId, c.id);
}

export function getDueCardIds(userId: number, limit = 20): string[] {
  const rows = db
    .prepare(
      "SELECT card_id FROM card_reviews WHERE user_id = ? AND due_at <= datetime('now') ORDER BY due_at LIMIT ?",
    )
    .all(userId, limit) as { card_id: string }[];
  return rows.map((r) => r.card_id);
}

export type Grade = 0 | 1 | 2 | 3; // lupa, sulit, bisa, mudah

/** Algoritma SM-2 yang disederhanakan. */
export function reviewCard(userId: number, cardId: string, grade: Grade) {
  const row = db
    .prepare("SELECT ease, interval_days, reps FROM card_reviews WHERE user_id = ? AND card_id = ?")
    .get(userId, cardId) as { ease: number; interval_days: number; reps: number } | undefined;
  let ease = row?.ease ?? 2.5;
  let interval = row?.interval_days ?? 0;
  let reps = row?.reps ?? 0;

  if (grade === 0) {
    reps = 0;
    interval = 0; // ulangi hari ini
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (reps === 1) interval = grade === 3 ? 3 : 1;
    else if (reps === 2) interval = grade === 1 ? 3 : 6;
    else interval = Math.round(interval * (grade === 1 ? 1.2 : grade === 3 ? ease * 1.3 : ease));
    ease = Math.max(1.3, ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0));
  }
  const due = grade === 0 ? "+10 minutes" : `+${interval} days`;
  db.prepare(
    `INSERT INTO card_reviews (user_id, card_id, ease, interval_days, reps, due_at)
     VALUES (?, ?, ?, ?, ?, datetime('now', ?))
     ON CONFLICT(user_id, card_id) DO UPDATE SET
       ease = excluded.ease, interval_days = excluded.interval_days,
       reps = excluded.reps, due_at = excluded.due_at`,
  ).run(userId, cardId, ease, interval, reps, due);
}

export function recordPronunciation(userId: number, phrase: string, score: number) {
  db.prepare("INSERT INTO pronunciation_attempts (user_id, phrase, score) VALUES (?, ?, ?)").run(
    userId, phrase, Math.max(0, Math.min(100, Math.round(score))),
  );
}

export function getStats(userId: number) {
  const one = <T,>(sql: string) => db.prepare(sql).get(userId) as T;
  const completed = one<{ n: number }>(
    "SELECT COUNT(*) n FROM lesson_progress WHERE user_id = ? AND completed_at IS NOT NULL",
  ).n;
  const cards = one<{ n: number }>("SELECT COUNT(*) n FROM card_reviews WHERE user_id = ?").n;
  const due = one<{ n: number }>(
    "SELECT COUNT(*) n FROM card_reviews WHERE user_id = ? AND due_at <= datetime('now')",
  ).n;
  const mastered = one<{ n: number }>(
    "SELECT COUNT(*) n FROM card_reviews WHERE user_id = ? AND interval_days >= 21",
  ).n;
  const pron = one<{ avg: number | null }>(
    "SELECT AVG(score) avg FROM (SELECT score FROM pronunciation_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 30)",
  ).avg;
  const chats = one<{ n: number }>(
    "SELECT COUNT(*) n FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = ? AND m.role = 'user'",
  ).n;
  const days = db
    .prepare(
      `SELECT DISTINCT date(created_at) d FROM (
         SELECT created_at FROM quiz_attempts WHERE user_id = ?1
         UNION ALL SELECT created_at FROM pronunciation_attempts WHERE user_id = ?1
         UNION ALL SELECT m.created_at FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.user_id = ?1
       ) ORDER BY d DESC LIMIT 60`,
    )
    .all(userId) as { d: string }[];
  // streak: hari berturut-turut sampai hari ini/kemarin
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    if (days.some((r) => r.d === d)) streak++;
    else if (i > 0) break;
  }
  return {
    completed,
    totalLessons: LESSONS.length,
    cards,
    due,
    mastered,
    pronunciation: pron == null ? null : Math.round(pron),
    chats,
    streak,
  };
}
