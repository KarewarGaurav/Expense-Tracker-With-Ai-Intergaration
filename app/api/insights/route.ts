import { NextResponse } from "next/server";
import { format, startOfMonth, subMonths, endOfMonth } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { getTransactionsInRange } from "@/lib/data/transactions";
import { generateInsights } from "@/lib/gemini/insights";
import { buildInsightDataset } from "@/lib/finance/insightData";

/**
 * Generate fresh AI insights from the user's last two months of data,
 * persist them and return the list.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
    const prevStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
    const prevEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
    const today = format(now, "yyyy-MM-dd");

    const all = await getTransactionsInRange(prevStart, today);
    const monthTxns = all.filter((t) => t.txn_date >= monthStart);
    const prevTxns = all.filter(
      (t) => t.txn_date >= prevStart && t.txn_date <= prevEnd,
    );

    if (monthTxns.length === 0) {
      return NextResponse.json({ insights: [] });
    }

    const dataset = buildInsightDataset(monthTxns, prevTxns, "INR");
    const insights = await generateInsights(dataset);

    // Replace previous month insights for a clean slate.
    const { error: deleteError } = await supabase
      .from("ai_insights")
      .delete()
      .eq("user_id", user.id)
      .eq("period", "month");
    if (deleteError) {
      console.error("[/api/insights] delete error:", deleteError);
      throw new Error(`Database error: ${deleteError.message}`);
    }

    if (insights.length) {
      const { error: insertError } = await supabase.from("ai_insights").insert(
        insights.map((i) => ({
          user_id: user.id,
          period: "month",
          title: i.title,
          body: i.body,
          severity: i.severity,
        })),
      );
      if (insertError) {
        console.error("[/api/insights] insert error:", insertError);
        throw new Error(`Database error: ${insertError.message}`);
      }
    }

    return NextResponse.json({ insights });
  } catch (e) {
    console.error("[/api/insights] error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to generate insights" },
      { status: 500 },
    );
  }
}
