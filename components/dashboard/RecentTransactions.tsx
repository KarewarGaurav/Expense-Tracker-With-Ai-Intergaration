import Link from "next/link";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import type { TransactionWithCategory } from "@/lib/types";

interface Props {
  transactions: TransactionWithCategory[];
}

export function RecentTransactions({ transactions }: Props) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 1 }}
        >
          <Typography variant="h6">Recent Transactions</Typography>
          <Button component={Link} href="/transactions" size="small">
            View all
          </Button>
        </Stack>
        {transactions.length === 0 ? (
          <Box sx={{ py: 4, textAlign: "center" }}>
            <Typography color="text.secondary">No transactions yet</Typography>
          </Box>
        ) : (
          <Stack divider={<Divider flexItem />}>
            {transactions.map((t) => (
              <Stack
                key={t.id}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ py: 1.25 }}
              >
                <CategoryBadge
                  name={t.merchant_name || t.category?.name || "Transaction"}
                  icon={t.category?.icon ?? "Category"}
                  color={t.category?.color ?? "#64748b"}
                />
                <Box sx={{ textAlign: "right" }}>
                  <Typography
                    variant="body2"
                    fontWeight={700}
                    color={t.type === "income" ? "success.main" : "text.primary"}
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(t.amount)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(t.txn_date)}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
