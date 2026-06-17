import { createClient } from "@/lib/supabase/server";
import { InsightsClient } from "@/components/insights/InsightsClient";
import type { AiInsightRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialInsights: AiInsightRow[] = [];
  let stale = false;
  if (user) {
    const [{ data: insightsData }, { data: latestTxn }] = await Promise.all([
      supabase
        .from("ai_insights")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("transactions")
        .select("updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    initialInsights = (insightsData ?? []) as AiInsightRow[];

    // Insights are stale when a transaction was added or changed after the last
    // batch of insights was generated — trigger an automatic refresh.
    if (latestTxn) {
      const lastInsightAt = initialInsights[0]?.created_at;
      stale =
        !lastInsightAt ||
        new Date(latestTxn.updated_at) > new Date(lastInsightAt);
    }
  }

  return <InsightsClient initialInsights={initialInsights} stale={stale} />;
}
