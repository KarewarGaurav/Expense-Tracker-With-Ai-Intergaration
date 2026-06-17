import { generateWithFallback } from "./client";
import { CHAT_SYSTEM_PROMPT } from "./prompts";
import type { ChatMessage } from "@/lib/types";

/**
 * Answer a user's finance question grounded in their transaction context.
 * @param question latest user message
 * @param contextJson structured transaction data retrieved from the DB
 * @param history recent conversation turns
 * @param currency user currency code
 */
export async function answerFinanceQuestion(
  question: string,
  contextJson: string,
  history: ChatMessage[],
  currency: string,
): Promise<string> {
  const historyText = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const prompt = `
${CHAT_SYSTEM_PROMPT(currency)}

Transaction context (JSON, the ONLY source of truth):
${contextJson}

Recent conversation:
${historyText || "(none)"}

User question: ${question}

Answer:`.trim();

  const response = await generateWithFallback({
    contents: prompt,
    config: { temperature: 0.3 },
  });

  return response.text?.trim() || "I couldn't generate a response. Please try again.";
}
