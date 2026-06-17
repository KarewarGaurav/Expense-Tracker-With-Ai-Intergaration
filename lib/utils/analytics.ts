import { format, parseISO } from "date-fns";
import type {
  CategoryBreakdown,
  MerchantBreakdown,
  TransactionWithCategory,
  TrendPoint,
} from "@/lib/types";

/** Aggregate spend by category from a list of transactions. */
export function buildCategoryBreakdown(
  txns: TransactionWithCategory[],
): CategoryBreakdown[] {
  const map = new Map<string, CategoryBreakdown>();
  let grandTotal = 0;

  for (const t of txns) {
    if (t.type !== "expense") continue;
    const key = t.category?.id ?? "uncategorized";
    grandTotal += t.amount;
    const existing = map.get(key);
    if (existing) {
      existing.total += t.amount;
      existing.count += 1;
    } else {
      map.set(key, {
        categoryId: t.category?.id ?? null,
        name: t.category?.name ?? "Uncategorized",
        color: t.category?.color ?? "#64748b",
        icon: t.category?.icon ?? "Category",
        total: t.amount,
        count: 1,
        percentage: 0,
      });
    }
  }

  const result = Array.from(map.values());
  for (const item of result) {
    item.percentage = grandTotal ? (item.total / grandTotal) * 100 : 0;
  }
  return result.sort((a, b) => b.total - a.total);
}

/** Aggregate spend by merchant. */
export function buildMerchantBreakdown(
  txns: TransactionWithCategory[],
  limit = 5,
): MerchantBreakdown[] {
  const map = new Map<string, MerchantBreakdown>();
  for (const t of txns) {
    if (t.type !== "expense") continue;
    const merchant = (t.merchant_name || "Unknown").trim();
    const existing = map.get(merchant);
    if (existing) {
      existing.total += t.amount;
      existing.count += 1;
    } else {
      map.set(merchant, { merchant, total: t.amount, count: 1 });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

/** Build a monthly trend series for the last N months. */
export function buildMonthlyTrend(
  txns: TransactionWithCategory[],
  months = 6,
): TrendPoint[] {
  const now = new Date();
  const buckets: TrendPoint[] = [];
  const indexByKey = new Map<string, number>();

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = format(d, "yyyy-MM");
    indexByKey.set(key, buckets.length);
    buckets.push({ label: format(d, "MMM yy"), total: 0 });
  }

  for (const t of txns) {
    if (t.type !== "expense") continue;
    const key = format(parseISO(t.txn_date), "yyyy-MM");
    const idx = indexByKey.get(key);
    if (idx !== undefined) buckets[idx].total += t.amount;
  }
  return buckets;
}
