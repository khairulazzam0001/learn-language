"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createConversation } from "@/lib/conversations";

export async function restartConversation(scenarioId: string) {
  const user = await requireUser();
  createConversation(user.id, scenarioId);
  redirect(`/roleplay/${scenarioId}`);
}
