import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import type { SvgIconComponent } from "@mui/icons-material";
import { formatPercent } from "@/lib/utils/format";

interface Props {
  label: string;
  value: string;
  icon: SvgIconComponent;
  color?: string;
  delta?: number | null;
  deltaInverse?: boolean;
}

/** Compact KPI card used on the dashboard. */
export function StatCard({
  label,
  value,
  icon: Icon,
  color = "#4f46e5",
  delta,
  deltaInverse = true,
}: Props) {
  const showDelta = typeof delta === "number" && Number.isFinite(delta);
  // For expenses, an increase (positive delta) is "bad" -> red.
  const positive = deltaInverse ? (delta ?? 0) <= 0 : (delta ?? 0) >= 0;

  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {label}
            </Typography>
            <Typography variant="h5" fontWeight={700}>
              {value}
            </Typography>
          </Box>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: `${color}1A`,
              color,
            }}
          >
            <Icon />
          </Box>
        </Stack>
        {showDelta && (
          <Typography
            variant="caption"
            sx={{ mt: 1, display: "block", fontWeight: 600 }}
            color={positive ? "success.main" : "error.main"}
          >
            {formatPercent(delta!)} vs last month
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
