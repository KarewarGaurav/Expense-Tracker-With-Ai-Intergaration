import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import AccountBalanceWallet from "@mui/icons-material/AccountBalanceWallet";
import CalendarMonth from "@mui/icons-material/CalendarMonth";
import Today from "@mui/icons-material/Today";
import Receipt from "@mui/icons-material/Receipt";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { TopList } from "@/components/dashboard/TopList";
import { TrendChart, CategoryPie } from "@/components/charts/LazyCharts";
import { getDashboardData } from "@/lib/data/dashboard";
import { formatCurrency, percentChange } from "@/lib/utils/format";

export default async function DashboardPage() {
  const data = await getDashboardData();
  if (!data) return null;

  const { stats, recent, trend, categoryBreakdown, topMerchants } = data;
  const monthDelta = percentChange(stats.monthTotal, stats.prevMonthTotal);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Your spending at a glance for this month."
      />

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Total Expenses"
            value={formatCurrency(stats.total)}
            icon={AccountBalanceWallet}
            color="#4f46e5"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="This Month"
            value={formatCurrency(stats.monthTotal)}
            icon={CalendarMonth}
            color="#0ea5e9"
            delta={monthDelta}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Today"
            value={formatCurrency(stats.todayTotal)}
            icon={Today}
            color="#16a34a"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            label="Transactions"
            value={String(stats.transactionCount)}
            icon={Receipt}
            color="#d97706"
            deltaInverse={false}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Expense Trend
              </Typography>
              <TrendChart data={trend} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Category Breakdown
              </Typography>
              <CategoryPie data={categoryBreakdown} />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <TopList
            title="Top Categories"
            items={categoryBreakdown.slice(0, 5).map((c) => ({
              key: c.categoryId ?? c.name,
              label: c.name,
              value: c.total,
              color: c.color,
            }))}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <TopList
            title="Top Merchants"
            items={topMerchants.map((m) => ({
              key: m.merchant,
              label: m.merchant,
              value: m.total,
            }))}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <RecentTransactions transactions={recent} />
        </Grid>
      </Grid>
    </>
  );
}
