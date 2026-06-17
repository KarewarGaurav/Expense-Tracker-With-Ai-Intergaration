import { Type, type Schema } from "@google/genai";
import { generateWithFallback, parseJsonResponse } from "./client";
import { VOICE_TRANSACTION_PROMPT } from "./prompts";
import type {
  ParsedVoiceTransaction,
  PaymentMethod,
  TransactionType,
} from "@/lib/types";

const VALID_PAYMENT: PaymentMethod[] = [
  "cash",
  "card",
  "upi",
  "netbanking",
  "wallet",
  "other",
];

const REQUIRED_FIELDS = ["amount", "category", "date"] as const;

/** Strict structured-output schema so Gemini returns clean, minimal JSON. */
const VOICE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    amount: { type: Type.NUMBER, nullable: true },
    type: { type: Type.STRING, enum: ["expense", "income"] },
    merchantName: { type: Type.STRING, nullable: true },
    category: { type: Type.STRING, nullable: true },
    date: { type: Type.STRING, nullable: true },
    paymentMethod: { type: Type.STRING, nullable: true },
    notes: { type: Type.STRING, nullable: true },
    missing: { type: Type.ARRAY, items: { type: Type.STRING } },
    followUpQuestion: { type: Type.STRING, nullable: true },
  },
  required: ["amount", "type", "category", "date", "missing"],
  propertyOrdering: [
    "amount",
    "type",
    "merchantName",
    "category",
    "date",
    "paymentMethod",
    "notes",
    "missing",
    "followUpQuestion",
  ],
};

interface RawVoiceParse {
  amount: number | null;
  type: string | null;
  merchantName: string | null;
  category: string | null;
  date: string | null;
  paymentMethod: string | null;
  notes: string | null;
  missing: string[];
  followUpQuestion: string | null;
}

function normalizeDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/** Build a friendly question covering the missing required fields. */
function fallbackQuestion(missing: string[]): string {
  const labels = missing.map((m) =>
    m === "amount" ? "the amount" : m === "category" ? "what it was for" : "the date",
  );
  if (labels.length === 1) return `Sure — could you tell me ${labels[0]}?`;
  const last = labels.pop();
  return `Sure — could you tell me ${labels.join(", ")} and ${last}?`;
}

/**
 * Parse a spoken sentence (or accumulated sentences) into a transaction.
 * Resolves the category to an allowed name and recomputes which required
 * fields are still missing so the UI can ask follow-up questions.
 */
export async function parseVoiceTransaction(
  text: string,
  categories: string[],
  today: string,
): Promise<ParsedVoiceTransaction> {
  const response = await generateWithFallback({
    contents: VOICE_TRANSACTION_PROMPT(categories, today, text),
    config: {
      responseMimeType: "application/json",
      responseSchema: VOICE_SCHEMA,
      temperature: 0.1,
      // Keep token usage low: no "thinking" tokens, small output cap.
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: 256,
    },
  });

  const raw = parseJsonResponse<RawVoiceParse>(response.text ?? "");

  // Resolve category to an exact allowed name (case-insensitive).
  const matchedCategory =
    raw.category &&
    categories.find((c) => c.toLowerCase() === raw.category!.trim().toLowerCase());
  const category = matchedCategory || null;

  const amount = typeof raw.amount === "number" ? raw.amount : null;
  const date = normalizeDate(raw.date);
  const type: TransactionType = raw.type === "income" ? "income" : "expense";
  const method = raw.paymentMethod?.toLowerCase() as PaymentMethod | undefined;

  // Recompute missing required fields defensively (don't trust the model).
  const present: Record<string, boolean> = {
    amount: amount != null && amount > 0,
    category: !!category,
    date: !!date,
  };
  const missing = REQUIRED_FIELDS.filter((f) => !present[f]);

  const followUpQuestion =
    missing.length === 0
      ? null
      : raw.followUpQuestion?.trim() || fallbackQuestion([...missing]);

  return {
    amount,
    type,
    merchantName: raw.merchantName?.trim() || null,
    category,
    date,
    paymentMethod: method && VALID_PAYMENT.includes(method) ? method : null,
    notes: raw.notes?.trim() || null,
    missing,
    followUpQuestion,
  };
}
