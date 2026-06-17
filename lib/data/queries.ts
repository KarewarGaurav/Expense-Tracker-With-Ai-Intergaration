import type { SupabaseClient } from "@supabase/supabase-js";
import type { TransactionFilters, TransactionWithCategory } from "@/lib/types";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants/options";

export const TRANSACTION_SELECT = "*, category:categories (id, name, icon, color)";

/**
 * Shared, isomorphic transaction query usable with any Supabase client
 * (server or browser). Applies filters, ordering and pagination.
 */
export async function queryTransactions(
  supabase: SupabaseClient,
  userId: string,
  filters: TransactionFilters = {},
): Promise<{ rows: TransactionWithCategory[]; count: number }> {
  const page = filters.page ?? 0;
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;
  const fromIdx = page * pageSize;
  const toIdx = fromIdx + pageSize - 1;

  let query = supabase
    .from("transactions")
    .select(TRANSACTION_SELECT, { count: "exact" })
    .eq("user_id", userId);

  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.paymentMethod && filters.paymentMethod !== "all") {
    query = query.eq("payment_method", filters.paymentMethod);
  }
  if (filters.merchant) query = query.ilike("merchant_name", `%${filters.merchant}%`);
  if (filters.search) {
    query = query.or(
      `merchant_name.ilike.%${filters.search}%,notes.ilike.%${filters.search}%`,
    );
  }
  if (filters.from) query = query.gte("txn_date", filters.from);
  if (filters.to) query = query.lte("txn_date", filters.to);
  if (typeof filters.minAmount === "number") query = query.gte("amount", filters.minAmount);
  if (typeof filters.maxAmount === "number") query = query.lte("amount", filters.maxAmount);

  query = query
    .order("txn_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(fromIdx, toIdx);

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  return {
    rows: (data ?? []) as unknown as TransactionWithCategory[],
    count: count ?? 0,
  };
}
