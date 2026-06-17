import { format, startOfMonth, subMonths, endOfMonth } from "date-fns";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { queryTransactions, TRANSACTION_SELECT } from "@/lib/data/queries";
import type {
  CategoryBreakdown,
  DashboardStats,
  MerchantBreakdown,
  TransactionWithCategory,
  TrendPoint,
} from "@/lib/types";
import {
  buildCategoryBreakdown,
  buildMerchantBreakdown,
  buildMonthlyTrend,
} from "@/lib/utils/analytics";

const LEAN_SELECT =
  "amount, txn_date, type, merchant_name, category:categories(id, name, icon, color)";

export interface DashboardData {
  stats: DashboardStats;
  recent: TransactionWithCategory[];
  trend: TrendPoint[];
  categoryBreakdown: CategoryBreakdown[];
  topMerchants: MerchantBreakdown[];
}

/** Single auth + 3 parallel DB queries for the entire dashboard. */
export async function getDashboardData(): Promise<DashboardData | null> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return null;

  const now = new Date();
  const sixMonthsAgo = format(startOfMonth(subMonths(now, 5)), "yyyy-MM-dd");
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const todayStr = format(now, "yyyy-MM-dd");
  const prevStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
  const prevEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

  const [statsRows, recentResult, rangeRows] = await Promise.all([
    supabase
      .from("transactions")
      .select("amount, txn_date")
      .eq("user_id", user.id)
      .eq("type", "expense"),
    queryTransactions(supabase, user.id, { pageSize: 6 }),
    supabase
      .from("transactions")
      .select(LEAN_SELECT)
      .eq("user_id", user.id)
      .eq("type", "expense")
      .gte("txn_date", sixMonthsAgo)
      .lte("txn_date", todayStr)
      .order("txn_date", { ascending: false }),
  ]);

  if (statsRows.error) throw new Error(statsRows.error.message);
  if (rangeRows.error) throw new Error(rangeRows.error.message);

  const stats: DashboardStats = {
    total: 0,
    monthTotal: 0,
    todayTotal: 0,
    prevMonthTotal: 0,
    transactionCount: 0,
  };

  for (const row of statsRows.data ?? []) {
    const amount = Number(row.amount);
    stats.total += amount;
    stats.transactionCount += 1;
    if (row.txn_date >= monthStart) stats.monthTotal += amount;
    if (row.txn_date === todayStr) stats.todayTotal += amount;
    if (row.txn_date >= prevStart && row.txn_date <= prevEnd) {
      stats.prevMonthTotal += amount;
    }
  }

  const rangeTxns = (rangeRows.data ?? []) as unknown as TransactionWithCategory[];
  const monthTxns = rangeTxns.filter((t) => t.txn_date >= monthStart);

  return {
    stats,
    recent: recentResult.rows,
    trend: buildMonthlyTrend(rangeTxns, 6),
    categoryBreakdown: buildCategoryBreakdown(monthTxns),
    topMerchants: buildMerchantBreakdown(monthTxns, 5),
  };
}
