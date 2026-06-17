import { startOfMonth, subMonths, endOfMonth, format } from "date-fns";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { queryTransactions, TRANSACTION_SELECT } from "@/lib/data/queries";
import type {
  DashboardStats,
  TransactionFilters,
  TransactionWithCategory,
} from "@/lib/types";

/** Paginated, filtered transaction list with total count. */
export async function getTransactions(
  filters: TransactionFilters = {},
): Promise<{ rows: TransactionWithCategory[]; count: number }> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return { rows: [], count: 0 };
  return queryTransactions(supabase, user.id, filters);
}

/** Fetch expense transactions within a date window (for analytics). */
export async function getTransactionsInRange(
  from: string,
  to: string,
): Promise<TransactionWithCategory[]> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("transactions")
    .select(TRANSACTION_SELECT)
    .eq("user_id", user.id)
    .eq("type", "expense")
    .gte("txn_date", from)
    .lte("txn_date", to)
    .order("txn_date", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as TransactionWithCategory[];
}

/** High-level dashboard totals (used by analytics page). */
export async function getDashboardStats(): Promise<DashboardStats> {
  const { supabase, user } = await getAuthenticatedUser();
  const empty: DashboardStats = {
    total: 0,
    monthTotal: 0,
    todayTotal: 0,
    prevMonthTotal: 0,
    transactionCount: 0,
  };
  if (!user) return empty;

  const { data, error } = await supabase
    .from("transactions")
    .select("amount, txn_date")
    .eq("user_id", user.id)
    .eq("type", "expense");

  if (error) throw new Error(error.message);

  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const today = format(now, "yyyy-MM-dd");
  const prevStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
  const prevEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

  const stats = { ...empty };
  for (const row of data ?? []) {
    const amount = Number(row.amount);
    stats.total += amount;
    stats.transactionCount += 1;
    if (row.txn_date >= monthStart) stats.monthTotal += amount;
    if (row.txn_date === today) stats.todayTotal += amount;
    if (row.txn_date >= prevStart && row.txn_date <= prevEnd) {
      stats.prevMonthTotal += amount;
    }
  }
  return stats;
}
