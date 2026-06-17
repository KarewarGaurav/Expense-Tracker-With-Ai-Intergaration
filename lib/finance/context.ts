import { format, startOfMonth, subMonths, endOfMonth } from "date-fns";
import type { TransactionWithCategory } from "@/lib/types";
import {
  buildCategoryBreakdown,
  buildMerchantBreakdown,
  buildMonthlyTrend,
} from "@/lib/utils/analytics";
import { computeFinancialHealth } from "./health";
import { getRelevantNews } from "./news";

const MAX_CONTEXT_TXNS = 200;

/** Discretionary categories where trimming usually yields easy savings. */
const DISCRETIONARY = new Set([
  "Food",
  "Shopping",
  "Entertainment",
  "Subscriptions",
]);

/**
 * Build the full, structured context the AI Financial Assistant reasons over.
 * Everything here is derived deterministically from the user's real data.
 */
export function buildAssistantContext(
  txns: TransactionWithCategory[],
  question: string,
) {
  const now = new Date();
  const today = format(now, "yyyy-MM-dd");
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const prevStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
  const prevEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

  const monthTxns = txns.filter((t) => t.txn_date >= monthStart);
  const prevTxns = txns.filter(
    (t) => t.txn_date >= prevStart && t.txn_date <= prevEnd,
  );

  const monthExpense = sumExpense(monthTxns);
  const prevExpense = sumExpense(prevTxns);

  const monthCats = buildCategoryBreakdown(monthTxns);
  const prevCatMap = new Map(
    buildCategoryBreakdown(prevTxns).map((c) => [c.name, c.total]),
  );

  const categoryComparison = monthCats.map((c) => {
    const previous = prevCatMap.get(c.name) ?? 0;
    const changePct = previous ? ((c.total - previous) / previous) * 100 : null;
    return {
      name: c.name,
      thisMonth: Math.round(c.total),
      lastMonth: Math.round(previous),
      changePct: changePct === null ? null : Math.round(changePct),
      sharePct: Math.round(c.percentage),
    };
  });

  const savingsOpportunities = monthCats
    .filter((c) => DISCRETIONARY.has(c.name) && c.total > 0)
    .slice(0, 4)
    .map((c) => ({
      category: c.name,
      spent: Math.round(c.total),
      reduceBy20Pct: Math.round(c.total * 0.2),
      reduceBy15Pct: Math.round(c.total * 0.15),
    }));

  const health = computeFinancialHealth(txns);

  const compact = txns.slice(0, MAX_CONTEXT_TXNS).map((t) => ({
    date: t.txn_date,
    merchant: t.merchant_name ?? "Unknown",
    amount: t.amount,
    type: t.type,
    category: t.category?.name ?? "Uncategorized",
    paymentMethod: t.payment_method,
  }));

  return {
    currency: "INR",
    generatedAt: today,
    monthlySummary: {
      thisMonthExpense: Math.round(monthExpense),
      lastMonthExpense: Math.round(prevExpense),
      changePct: prevExpense
        ? Math.round(((monthExpense - prevExpense) / prevExpense) * 100)
        : null,
      changeAmount: Math.round(monthExpense - prevExpense),
      thisMonthIncome: Math.round(sumIncome(monthTxns)),
      transactionCountThisMonth: monthTxns.length,
    },
    monthlyTrend: buildMonthlyTrend(txns, 6),
    categoryComparison,
    topMerchantsThisMonth: buildMerchantBreakdown(monthTxns, 8).map((m) => ({
      merchant: m.merchant,
      total: Math.round(m.total),
      count: m.count,
    })),
    savingsOpportunities,
    financialHealth: health,
    curatedNews: getRelevantNews(question),
    recentTransactions: compact,
    totals: {
      last6MonthsExpense: Math.round(sumExpense(txns)),
      transactionsAnalyzed: txns.length,
    },
  };
}

function sumExpense(txns: TransactionWithCategory[]): number {
  return txns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
}

function sumIncome(txns: TransactionWithCategory[]): number {
  return txns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
}
