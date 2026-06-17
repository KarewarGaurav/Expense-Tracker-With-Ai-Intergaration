import { format, parseISO } from "date-fns";
import type { TransactionWithCategory } from "@/lib/types";

export interface HealthSubscores {
  savingsRatio: number; // 0..100
  spendingConsistency: number; // 0..100
  categoryBalance: number; // 0..100
  expenseGrowth: number; // 0..100
}

export interface FinancialHealth {
  score: number; // 1..100
  rating: "Excellent" | "Good" | "Fair" | "Needs Attention";
  subscores: HealthSubscores;
  strengths: string[];
  improvements: string[];
  metrics: {
    savingsRatePct: number;
    avgMonthlyExpense: number;
    expenseGrowthPct: number;
    topCategoryShare: number;
  };
}

interface MonthAgg {
  key: string;
  income: number;
  expense: number;
}

/** Group transactions into monthly income/expense aggregates (chronological). */
function aggregateByMonth(txns: TransactionWithCategory[]): MonthAgg[] {
  const map = new Map<string, MonthAgg>();
  for (const t of txns) {
    const key = format(parseISO(t.txn_date), "yyyy-MM");
    const agg = map.get(key) ?? { key, income: 0, expense: 0 };
    if (t.type === "income") agg.income += t.amount;
    else agg.expense += t.amount;
    map.set(key, agg);
  }
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

/** Clamp helper. */
function clamp(n: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * Compute a deterministic Financial Health Score (1-100) from real
 * transaction data. No AI involved — the AI only narrates this result.
 */
export function computeFinancialHealth(
  txns: TransactionWithCategory[],
): FinancialHealth | null {
  if (txns.length === 0) return null;

  const months = aggregateByMonth(txns);
  const expenses = months.map((m) => m.expense);
  const totalIncome = months.reduce((s, m) => s + m.income, 0);
  const totalExpense = months.reduce((s, m) => s + m.expense, 0);
  const avgMonthlyExpense = totalExpense / Math.max(1, months.length);

  // 1. Savings ratio — only meaningful when income is tracked.
  const hasIncome = totalIncome > 0;
  const savingsRatePct = hasIncome
    ? ((totalIncome - totalExpense) / totalIncome) * 100
    : 0;
  const savingsRatio = hasIncome
    ? clamp((savingsRatePct / 30) * 100) // 30%+ savings = full marks
    : 60; // neutral baseline when income isn't tracked

  // 2. Spending consistency — lower month-to-month variation is better.
  const mean = expenses.reduce((s, e) => s + e, 0) / Math.max(1, expenses.length);
  const variance =
    expenses.reduce((s, e) => s + (e - mean) ** 2, 0) / Math.max(1, expenses.length);
  const cv = mean ? Math.sqrt(variance) / mean : 0; // coefficient of variation
  const spendingConsistency = clamp(100 - cv * 120);

  // 3. Category balance — penalize over-concentration in one category.
  const byCategory = new Map<string, number>();
  for (const t of txns) {
    if (t.type !== "expense") continue;
    const name = t.category?.name ?? "Uncategorized";
    byCategory.set(name, (byCategory.get(name) ?? 0) + t.amount);
  }
  const topCategoryTotal = Math.max(0, ...byCategory.values());
  const topCategoryShare = totalExpense ? (topCategoryTotal / totalExpense) * 100 : 0;
  // 40% in one category is acceptable; beyond that, score drops.
  const categoryBalance = clamp(100 - Math.max(0, topCategoryShare - 40) * 2.2);

  // 4. Expense growth — compare latest month vs previous.
  const last = expenses[expenses.length - 1] ?? 0;
  const prev = expenses[expenses.length - 2] ?? last;
  const expenseGrowthPct = prev ? ((last - prev) / prev) * 100 : 0;
  // Flat or shrinking spend = good; growth reduces the score.
  const expenseGrowth = clamp(100 - Math.max(0, expenseGrowthPct) * 1.5);

  const subscores: HealthSubscores = {
    savingsRatio: Math.round(savingsRatio),
    spendingConsistency: Math.round(spendingConsistency),
    categoryBalance: Math.round(categoryBalance),
    expenseGrowth: Math.round(expenseGrowth),
  };

  // Weighted blend.
  const score = clamp(
    Math.round(
      savingsRatio * 0.35 +
        spendingConsistency * 0.25 +
        categoryBalance * 0.2 +
        expenseGrowth * 0.2,
    ),
    1,
    100,
  );

  const rating: FinancialHealth["rating"] =
    score >= 80 ? "Excellent" : score >= 65 ? "Good" : score >= 45 ? "Fair" : "Needs Attention";

  const { strengths, improvements } = buildNarrative(subscores, {
    savingsRatePct,
    expenseGrowthPct,
    topCategoryShare,
    hasIncome,
  });

  return {
    score,
    rating,
    subscores,
    strengths,
    improvements,
    metrics: {
      savingsRatePct: Math.round(savingsRatePct),
      avgMonthlyExpense: Math.round(avgMonthlyExpense),
      expenseGrowthPct: Math.round(expenseGrowthPct),
      topCategoryShare: Math.round(topCategoryShare),
    },
  };
}

/** Turn subscores into human-readable strengths and improvement areas. */
function buildNarrative(
  s: HealthSubscores,
  ctx: {
    savingsRatePct: number;
    expenseGrowthPct: number;
    topCategoryShare: number;
    hasIncome: boolean;
  },
): { strengths: string[]; improvements: string[] } {
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (ctx.hasIncome && s.savingsRatio >= 70) {
    strengths.push(`Healthy savings rate of about ${Math.round(ctx.savingsRatePct)}%`);
  } else if (ctx.hasIncome && s.savingsRatio < 40) {
    improvements.push("Low savings rate — aim to save at least 20% of income");
  }

  if (s.spendingConsistency >= 70) strengths.push("Consistent month-to-month spending");
  else improvements.push("Spending varies a lot between months — smoother budgeting helps");

  if (s.categoryBalance >= 70) strengths.push("Well-balanced spending across categories");
  else
    improvements.push(
      `One category takes ~${Math.round(ctx.topCategoryShare)}% of spending — diversify or trim it`,
    );

  if (s.expenseGrowth >= 70) strengths.push("Expenses are stable or decreasing");
  else
    improvements.push(
      `Expenses rose about ${Math.round(ctx.expenseGrowthPct)}% recently — watch the trend`,
    );

  if (strengths.length === 0) strengths.push("You are actively tracking your expenses");
  return { strengths, improvements };
}
