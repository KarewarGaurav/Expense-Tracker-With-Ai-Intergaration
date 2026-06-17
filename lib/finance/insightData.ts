import { parseISO, getDay, getDate } from "date-fns";
import type { TransactionWithCategory } from "@/lib/types";

/**
 * Rich, deterministic analytics computed from raw transactions. This is fed to
 * the AI insights model so it can produce specific, grounded observations
 * (patterns, anomalies, risks, savings) WITHOUT inventing any numbers.
 */
export interface InsightDataset {
  currency: string;
  period: { monthTxnCount: number; prevMonthTxnCount: number };
  totals: {
    monthTotal: number;
    prevMonthTotal: number;
    momGrowthPct: number | null;
    avgTransaction: number;
    largestTransaction: {
      amount: number;
      merchant: string;
      category: string;
      date: string;
    } | null;
  };
  categories: {
    name: string;
    total: number;
    percentage: number;
    count: number;
    prevTotal: number;
    changePct: number | null;
    isNew: boolean;
  }[];
  essentials: {
    essentialTotal: number;
    nonEssentialTotal: number;
    essentialPct: number;
    nonEssentialPct: number;
  };
  merchants: {
    merchant: string;
    total: number;
    count: number;
    sharePct: number;
  }[];
  merchantConcentration: {
    topMerchantSharePct: number;
    repeatMerchants: { merchant: string; count: number }[];
  };
  timing: {
    weekendTotal: number;
    weekdayTotal: number;
    weekendPct: number;
    lastWeekTotal: number;
    lastWeekPct: number;
    last7DaysTotal: number;
    prev7DaysTotal: number;
    velocityChangePct: number | null;
    busiestWeekday: { day: string; total: number } | null;
  };
  frequency: {
    mostFrequentCategory: { name: string; count: number } | null;
    mostFrequentMerchant: { merchant: string; count: number } | null;
  };
  diversification: {
    categoryCount: number;
    concentrationIndex: number; // 0-100, higher = more concentrated (HHI-based)
  };
}

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** Category-name keywords considered "essential" / needs-based spending. */
const ESSENTIAL_KEYWORDS = [
  "bill",
  "rent",
  "utilit",
  "grocer",
  "health",
  "medic",
  "pharma",
  "education",
  "tuition",
  "insurance",
  "transport",
  "fuel",
  "loan",
  "emi",
];

function isEssential(categoryName: string): boolean {
  const n = categoryName.toLowerCase();
  return ESSENTIAL_KEYWORDS.some((k) => n.includes(k));
}

const round = (n: number) => Math.round(n * 100) / 100;
const pct = (part: number, whole: number) => (whole ? round((part / whole) * 100) : 0);

function expensesOnly(txns: TransactionWithCategory[]) {
  return txns.filter((t) => t.type === "expense");
}

/** Build the full analytics dataset from this month's and last month's txns. */
export function buildInsightDataset(
  monthTxns: TransactionWithCategory[],
  prevTxns: TransactionWithCategory[],
  currency = "INR",
): InsightDataset {
  const month = expensesOnly(monthTxns);
  const prev = expensesOnly(prevTxns);

  const monthTotal = month.reduce((s, t) => s + t.amount, 0);
  const prevMonthTotal = prev.reduce((s, t) => s + t.amount, 0);

  // ---- Categories (with prev-month comparison) ----
  const catMap = new Map<string, { total: number; count: number }>();
  for (const t of month) {
    const name = t.category?.name ?? "Uncategorized";
    const e = catMap.get(name) ?? { total: 0, count: 0 };
    e.total += t.amount;
    e.count += 1;
    catMap.set(name, e);
  }
  const prevCatMap = new Map<string, number>();
  for (const t of prev) {
    const name = t.category?.name ?? "Uncategorized";
    prevCatMap.set(name, (prevCatMap.get(name) ?? 0) + t.amount);
  }
  const categories = Array.from(catMap.entries())
    .map(([name, v]) => {
      const prevTotal = prevCatMap.get(name) ?? 0;
      return {
        name,
        total: round(v.total),
        percentage: pct(v.total, monthTotal),
        count: v.count,
        prevTotal: round(prevTotal),
        changePct: prevTotal ? pct(v.total - prevTotal, prevTotal) : null,
        isNew: prevTotal === 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // ---- Essential vs non-essential ----
  let essentialTotal = 0;
  let nonEssentialTotal = 0;
  for (const c of categories) {
    if (isEssential(c.name)) essentialTotal += c.total;
    else nonEssentialTotal += c.total;
  }

  // ---- Merchants ----
  const merchantMap = new Map<string, { total: number; count: number }>();
  for (const t of month) {
    const m = (t.merchant_name || "Unknown").trim();
    const e = merchantMap.get(m) ?? { total: 0, count: 0 };
    e.total += t.amount;
    e.count += 1;
    merchantMap.set(m, e);
  }
  const merchantsAll = Array.from(merchantMap.entries())
    .map(([merchant, v]) => ({
      merchant,
      total: round(v.total),
      count: v.count,
      sharePct: pct(v.total, monthTotal),
    }))
    .sort((a, b) => b.total - a.total);
  const merchants = merchantsAll.slice(0, 6);
  const repeatMerchants = merchantsAll
    .filter((m) => m.count >= 3 && m.merchant !== "Unknown")
    .map((m) => ({ merchant: m.merchant, count: m.count }))
    .slice(0, 5);

  // ---- Timing: weekend/weekday, last week, velocity ----
  const dayTotals = new Array(7).fill(0) as number[];
  let weekendTotal = 0;
  let weekdayTotal = 0;
  let lastWeekTotal = 0;
  const today = new Date();
  const last7Cutoff = new Date(today);
  last7Cutoff.setDate(today.getDate() - 7);
  const prev7Cutoff = new Date(today);
  prev7Cutoff.setDate(today.getDate() - 14);
  let last7DaysTotal = 0;
  let prev7DaysTotal = 0;

  for (const t of month) {
    const d = parseISO(t.txn_date);
    const dow = getDay(d);
    dayTotals[dow] += t.amount;
    if (dow === 0 || dow === 6) weekendTotal += t.amount;
    else weekdayTotal += t.amount;
    if (getDate(d) >= 22) lastWeekTotal += t.amount;
    if (d >= last7Cutoff) last7DaysTotal += t.amount;
    else if (d >= prev7Cutoff) prev7DaysTotal += t.amount;
  }

  let busiestWeekday: { day: string; total: number } | null = null;
  const maxDay = Math.max(...dayTotals);
  if (maxDay > 0) {
    const idx = dayTotals.indexOf(maxDay);
    busiestWeekday = { day: WEEKDAY_NAMES[idx], total: round(maxDay) };
  }

  // ---- Largest transaction ----
  let largestTransaction: InsightDataset["totals"]["largestTransaction"] = null;
  for (const t of month) {
    if (!largestTransaction || t.amount > largestTransaction.amount) {
      largestTransaction = {
        amount: round(t.amount),
        merchant: (t.merchant_name || "Unknown").trim(),
        category: t.category?.name ?? "Uncategorized",
        date: t.txn_date,
      };
    }
  }

  // ---- Frequency leaders ----
  const mostFrequentCategory = categories.length
    ? [...categories].sort((a, b) => b.count - a.count)[0]
    : null;
  const mostFrequentMerchant = merchantsAll.length
    ? [...merchantsAll].sort((a, b) => b.count - a.count)[0]
    : null;

  // ---- Diversification (Herfindahl index over category shares) ----
  const hhi = categories.reduce(
    (s, c) => s + Math.pow(c.percentage / 100, 2),
    0,
  );

  return {
    currency,
    period: { monthTxnCount: month.length, prevMonthTxnCount: prev.length },
    totals: {
      monthTotal: round(monthTotal),
      prevMonthTotal: round(prevMonthTotal),
      momGrowthPct: prevMonthTotal
        ? pct(monthTotal - prevMonthTotal, prevMonthTotal)
        : null,
      avgTransaction: month.length ? round(monthTotal / month.length) : 0,
      largestTransaction,
    },
    categories: categories.slice(0, 8),
    essentials: {
      essentialTotal: round(essentialTotal),
      nonEssentialTotal: round(nonEssentialTotal),
      essentialPct: pct(essentialTotal, monthTotal),
      nonEssentialPct: pct(nonEssentialTotal, monthTotal),
    },
    merchants,
    merchantConcentration: {
      topMerchantSharePct: merchants[0]?.sharePct ?? 0,
      repeatMerchants,
    },
    timing: {
      weekendTotal: round(weekendTotal),
      weekdayTotal: round(weekdayTotal),
      weekendPct: pct(weekendTotal, monthTotal),
      lastWeekTotal: round(lastWeekTotal),
      lastWeekPct: pct(lastWeekTotal, monthTotal),
      last7DaysTotal: round(last7DaysTotal),
      prev7DaysTotal: round(prev7DaysTotal),
      velocityChangePct: prev7DaysTotal
        ? pct(last7DaysTotal - prev7DaysTotal, prev7DaysTotal)
        : null,
      busiestWeekday,
    },
    frequency: {
      mostFrequentCategory: mostFrequentCategory
        ? { name: mostFrequentCategory.name, count: mostFrequentCategory.count }
        : null,
      mostFrequentMerchant: mostFrequentMerchant
        ? {
            merchant: mostFrequentMerchant.merchant,
            count: mostFrequentMerchant.count,
          }
        : null,
    },
    diversification: {
      categoryCount: categories.length,
      concentrationIndex: round(hhi * 100),
    },
  };
}
