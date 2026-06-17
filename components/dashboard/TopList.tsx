import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import { formatCurrency } from "@/lib/utils/format";

export interface TopListItem {
  key: string;
  label: string;
  value: number;
  color?: string;
  caption?: string;
}

interface Props {
  title: string;
  items: TopListItem[];
  emptyText?: string;
}

/** Ranked horizontal bars for top categories / merchants. */
export function TopList({ title, items, emptyText = "No data yet" }: Props) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 2 }}>
          {title}
        </Typography>
        {items.length === 0 ? (
          <Box sx={{ py: 4, textAlign: "center" }}>
            <Typography color="text.secondary">{emptyText}</Typography>
          </Box>
        ) : (
          <Stack spacing={2}>
            {items.map((item) => (
              <Box key={item.key}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  sx={{ mb: 0.5 }}
                >
                  <Typography variant="body2" fontWeight={500} noWrap>
                    {item.label}
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatCurrency(item.value)}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={(item.value / max) * 100}
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: "#eef2f6",
                    "& .MuiLinearProgress-bar": {
                      bgcolor: item.color ?? "primary.main",
                      borderRadius: 4,
                    },
                  }}
                />
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
