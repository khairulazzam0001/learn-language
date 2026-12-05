import "server-only";
import { db } from "./db";
import { getScenario } from "@/content";

/** Buat percakapan baru untuk skenario, diawali kalimat pembuka dari karakter AI. */
export function createConversation(userId: number, scenarioId: string): number {
  const scenario = getScenario(scenarioId);
  if (!scenario) throw new Error("Skenario tidak ditemukan");
  const res = db.prepare("INSERT INTO conversations (user_id, scenario_id) VALUES (?, ?)").run(userId, scenarioId);
  const id = Number(res.lastInsertRowid);
  db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, 'assistant', ?)").run(id, scenario.opener);
  return id;
}
