import { generateWithFallback, parseJsonResponse } from "./client";
import { RECEIPT_EXTRACTION_PROMPT } from "./prompts";
import type { ExtractedReceipt, PaymentMethod } from "@/lib/types";

const VALID_PAYMENT: PaymentMethod[] = [
  "cash",
  "card",
  "upi",
  "netbanking",
  "wallet",
  "other",
];

interface RawExtraction {
  amount: number | null;
  merchantName: string | null;
  date: string | null;
  invoiceNumber: string | null;
  paymentMethod: string | null;
  description: string | null;
  categorySuggestion: string | null;
  confidence: number;
  lowConfidenceFields: string[];
}

/**
 * Extract structured transaction data from a receipt image using Gemini Vision.
 * @param base64 image data (without data URL prefix)
 * @param mimeType image mime type
 * @param categories allowed category names for suggestion
 */
export async function extractReceipt(
  base64: string,
  mimeType: string,
  categories: string[],
): Promise<ExtractedReceipt> {
  const response = await generateWithFallback({
    contents: [
      {
        role: "user",
        parts: [
          { text: RECEIPT_EXTRACTION_PROMPT(categories) },
          { inlineData: { mimeType, data: base64 } },
        ],
      },
    ],
    config: { responseMimeType: "application/json", temperature: 0.1 },
  });

  const text = response.text;
  if (!text) {
    throw new Error("AI returned an empty response");
  }

  const raw = parseJsonResponse<RawExtraction>(text);
  const method = raw.paymentMethod?.toLowerCase() as PaymentMethod | undefined;

  return {
    amount: typeof raw.amount === "number" ? raw.amount : null,
    merchantName: raw.merchantName?.trim() || null,
    date: normalizeDate(raw.date),
    invoiceNumber: raw.invoiceNumber?.trim() || null,
    paymentMethod: method && VALID_PAYMENT.includes(method) ? method : null,
    description: raw.description?.trim() || null,
    categorySuggestion: raw.categorySuggestion?.trim() || null,
    confidence: clampConfidence(raw.confidence),
    lowConfidenceFields: Array.isArray(raw.lowConfidenceFields)
      ? raw.lowConfidenceFields
      : [],
  };
}

function clampConfidence(value: unknown): number {
  const n = typeof value === "number" ? value : 0.5;
  return Math.min(1, Math.max(0, n));
}

function normalizeDate(value: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}
