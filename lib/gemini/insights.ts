import { generateWithFallback, parseJsonResponse } from "./client";
import { INSIGHTS_PROMPT } from "./prompts";
import type { InsightDataset } from "@/lib/finance/insightData";

export type InsightSeverity = "success" | "warning" | "info" | "critical";

export interface GeneratedInsight {
  title: string;
  body: string;
  severity: InsightSeverity;
}

/** Shape returned by the model before normalisation. */
interface RawInsight {
  title?: string;
  description?: string;
  body?: string;
  severity?: string;
}

const VALID_SEVERITIES: InsightSeverity[] = [
  "success",
  "warning",
  "info",
  "critical",
];

/** Map legacy/loose severity strings onto the supported set. */
function normalizeSeverity(value?: string): InsightSeverity {
  const v = (value ?? "").toLowerCase();
  if (v === "positive" || v === "good") return "success";
  if (v === "danger" || v === "high") return "critical";
  return VALID_SEVERITIES.includes(v as InsightSeverity)
    ? (v as InsightSeverity)
    : "info";
}

/** Generate rich, analytical financial insights from a computed dataset. */
export async function generateInsights(
  dataset: InsightDataset,
): Promise<GeneratedInsight[]> {
  const response = await generateWithFallback({
    contents: INSIGHTS_PROMPT(JSON.stringify(dataset)),
    config: { responseMimeType: "application/json", temperature: 0.5 },
  });

  const text = response.text;
  if (!text) return [];

  let raw: { insights?: RawInsight[] };
  try {
    raw = parseJsonResponse<{ insights: RawInsight[] }>(text);
  } catch (e) {
    console.error("[generateInsights] JSON parse failed. Raw response:", text);
    throw new Error(
      `AI returned an unexpected format: ${e instanceof Error ? e.message : "parse error"}`,
    );
  }

  return (raw.insights ?? [])
    .map((i) => ({
      title: (i.title ?? "").trim(),
      body: (i.description ?? i.body ?? "").trim(),
      severity: normalizeSeverity(i.severity),
    }))
    .filter((i) => i.title && i.body)
    .slice(0, 15);
}
