/**
 * Curated, India-focused financial news feed.
 *
 * This is an editorial feed bundled with the app (not a live news API), so the
 * assistant must present it as "curated updates" and avoid implying it is
 * breaking/real-time. Swap this module for a real news provider later without
 * changing the assistant logic.
 */

export type NewsCategory =
  | "RBI"
  | "Banking"
  | "UPI"
  | "Tax"
  | "Markets"
  | "Personal Finance";

export interface FinancialNewsItem {
  id: string;
  headline: string;
  summary: string;
  consumerImpact: string;
  category: NewsCategory;
}

export const FINANCIAL_NEWS: FinancialNewsItem[] = [
  {
    id: "rbi-repo-rate",
    headline: "RBI keeps a close watch on the repo rate",
    summary:
      "The Reserve Bank of India reviews the repo rate periodically to balance inflation and growth.",
    consumerImpact:
      "When the repo rate is steady, EMIs on home and personal loans usually stay stable. A cut can lower EMIs; a hike can raise them.",
    category: "RBI",
  },
  {
    id: "upi-limits",
    headline: "UPI continues to expand payment limits and features",
    summary:
      "UPI keeps adding capabilities such as higher limits for specific payments, UPI Lite for small offline payments, and credit-on-UPI.",
    consumerImpact:
      "You can pay faster for everyday expenses and larger bills, but it also makes overspending easier — track UPI spends carefully.",
    category: "UPI",
  },
  {
    id: "tax-saving-80c",
    headline: "Section 80C remains a key tax-saving tool",
    summary:
      "Under the old tax regime, investments like PPF, ELSS, EPF and life insurance qualify for deductions up to ₹1.5 lakh under Section 80C.",
    consumerImpact:
      "Planning 80C investments early in the year spreads the cost and avoids a last-minute March rush.",
    category: "Tax",
  },
  {
    id: "savings-rates",
    headline: "Banks revise savings and fixed deposit rates periodically",
    summary:
      "FD and savings interest rates change with the rate cycle; small finance banks often offer higher FD rates than large banks.",
    consumerImpact:
      "Comparing FD rates before locking funds can meaningfully increase your interest earnings.",
    category: "Banking",
  },
  {
    id: "emergency-fund",
    headline: "Emergency funds remain the foundation of financial safety",
    summary:
      "Financial planners recommend keeping 3-6 months of essential expenses in a liquid, easily accessible account.",
    consumerImpact:
      "An emergency fund prevents you from taking high-interest debt during job loss, medical, or urgent expenses.",
    category: "Personal Finance",
  },
  {
    id: "credit-score",
    headline: "Credit scores increasingly affect loan approvals and rates",
    summary:
      "Lenders use your CIBIL/credit score to decide loan eligibility and interest rates. On-time payments and low credit utilisation help.",
    consumerImpact:
      "A higher score can get you cheaper loans; paying bills on time and keeping card usage below 30% improves it.",
    category: "Personal Finance",
  },
];

/** Return curated news, optionally filtered by category keyword in a query. */
export function getRelevantNews(query?: string): FinancialNewsItem[] {
  if (!query) return FINANCIAL_NEWS;
  const q = query.toLowerCase();
  const matched = FINANCIAL_NEWS.filter(
    (n) =>
      n.category.toLowerCase().includes(q) ||
      n.headline.toLowerCase().includes(q) ||
      n.summary.toLowerCase().includes(q),
  );
  return matched.length ? matched : FINANCIAL_NEWS;
}
