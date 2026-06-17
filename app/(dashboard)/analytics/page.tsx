import { format, startOfMonth, subMonths, endOfMonth } from "date-fns";
import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TrendingUp from "@mui/icons-material/TrendingUp";
import Category from "@mui/icons-material/Category";
import Storefront from "@mui/icons-material/Storefront";
import CompareArrows from "@mui/icons-material/CompareArrows";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { TrendChart, CategoryPie, MerchantBar } from "@/components/charts/LazyCharts";
import { getTransactionsInRange } from "@/lib/data/transactions";
import {
  buildCategoryBreakdown,
  buildMerchantBreakdown,
  buildMonthlyTrend,
} from "@/lib/utils/analytics";
import { formatCurrency, percentChange } from "@/lib/utils/format";

export default async function AnalyticsPage() {
  const now = new Date();
  const rangeStart = format(startOfMonth(subMonths(now, 5)), "yyyy-MM-dd");
  const todayStr = format(now, "yyyy-MM-dd");
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const prevStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
  const prevEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

  const allTxns = await getTransactionsInRange(rangeStart, todayStr);

  const monthTxns = allTxns.filter((t) => t.txn_date >= monthStart);
  const prevTxns = allTxns.filter(
    (t) => t.txn_date >= prevStart && t.txn_date <= prevEnd,
  );

  const trend = buildMonthlyTrend(allTxns, 6);
  const categoryBreakdown = buildCategoryBreakdown(monthTxns);
  const merchants = buildMerchantBreakdown(monthTxns, 8);

  const monthTotal = monthTxns.reduce((s, t) => s + t.amount, 0);
  const prevTotal = prevTxns.reduce((s, t) => s + t.amount, 0);
  const delta = percentChange(monthTotal, prevTotal);

  const topCategory = categoryBreakdown[0];
  const topMerchant = merchants[0];

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Trends, distribution and month-over-month comparison."
      />

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="This Month"
            value={formatCurrency(monthTotal)}
            icon={TrendingUp}
            color="#4f46e5"
            delta={delta}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Last Month"
            value={formatCurrency(prevTotal)}
            icon={CompareArrows}
            color="#64748b"
            deltaInverse={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Top Category"
            value={topCategory ? topCategory.name : "—"}
            icon={Category}
            color={topCategory?.color ?? "#0ea5e9"}
            deltaInverse={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Top Merchant"
            value={topMerchant ? topMerchant.merchant : "—"}
            icon={Storefront}
            color="#16a34a"
            deltaInverse={false}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Spending Trend (6 months)
              </Typography>
              <TrendChart data={trend} height={320} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Category Distribution
              </Typography>
              <CategoryPie data={categoryBreakdown} height={320} />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Spend by Category
              </Typography>
              <MerchantBar
                data={categoryBreakdown.map((c) => ({
                  label: c.name,
                  value: c.total,
                  color: c.color,
                }))}
                layout="vertical"
                height={280}
              />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Top Merchants
              </Typography>
              <MerchantBar
                data={merchants.map((m) => ({ label: m.merchant, value: m.total }))}
                color="#4f46e5"
                layout="horizontal"
                height={280}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
