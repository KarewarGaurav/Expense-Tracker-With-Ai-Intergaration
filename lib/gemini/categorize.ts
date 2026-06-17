import { generateWithFallback, parseJsonResponse } from "./client";
import { CATEGORIZATION_PROMPT } from "./prompts";

interface CategorizationResult {
  category: string;
  confidence: number;
}

/** Suggest the best category for a transaction using merchant + description. */
export async function categorizeTransaction(
  merchant: string,
  description: string,
  categories: string[],
): Promise<CategorizationResult> {
  const response = await generateWithFallback({
    contents: CATEGORIZATION_PROMPT(merchant, description, categories),
    config: { responseMimeType: "application/json", temperature: 0 },
  });

  const text = response.text;
  if (!text) return { category: "Others", confidence: 0 };

  const raw = parseJsonResponse<CategorizationResult>(text);
  const matched = categories.find(
    (c) => c.toLowerCase() === raw.category?.toLowerCase(),
  );
  return {
    category: matched ?? "Others",
    confidence: Math.min(1, Math.max(0, raw.confidence ?? 0)),
  };
}
