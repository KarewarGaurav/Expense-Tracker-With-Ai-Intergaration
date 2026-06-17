import { GoogleGenAI } from "@google/genai";

let cached: GoogleGenAI | null = null;

/** Lazily-created singleton Gemini client (server-only). */
export function getGemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  if (!cached) {
    cached = new GoogleGenAI({ apiKey });
  }
  return cached;
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

/** Lighter, higher-availability model used when the primary is overloaded. */
export const GEMINI_FALLBACK_MODEL =
  process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite";

type GenerateParams = Parameters<GoogleGenAI["models"]["generateContent"]>[0];
type GenerateResponse = Awaited<
  ReturnType<GoogleGenAI["models"]["generateContent"]>
>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Transient errors worth retrying / falling back on (overload, rate limit). */
function isTransientError(e: unknown): boolean {
  const msg = (e instanceof Error ? e.message : String(e)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("500") ||
    msg.includes("internal error")
  );
}

/**
 * Run generateContent with resilience: retries the primary model once on a
 * transient error, then falls back to the lite model. Non-transient errors
 * (e.g. invalid key, bad request) are thrown immediately.
 */
export async function generateWithFallback(
  params: Omit<GenerateParams, "model">,
): Promise<GenerateResponse> {
  const ai = getGemini();
  const models = Array.from(new Set([GEMINI_MODEL, GEMINI_FALLBACK_MODEL]));
  let lastError: unknown;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({ model, ...params });
      } catch (e) {
        lastError = e;
        if (!isTransientError(e)) throw e;
        // Short backoff before retrying the same model; otherwise move on.
        if (attempt === 0) await sleep(700);
      }
    }
    console.warn(`[gemini] "${model}" unavailable, trying next model…`);
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("AI request failed after fallback");
}

/** Strip markdown code fences and parse JSON safely. */
export function parseJsonResponse<T>(text: string): T {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}
