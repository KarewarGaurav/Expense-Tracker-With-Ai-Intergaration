"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { formatCurrency } from "@/lib/utils/format";

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

interface Props {
  data: BarDatum[];
  height?: number;
  color?: string;
  /** "horizontal" = ranked bars (labels left). "vertical" = column chart. */
  layout?: "horizontal" | "vertical";
}

/** Horizontal ranked bars — reliable labels + amounts (no Recharts layout bugs). */
function HorizontalBars({
  data,
  height,
  fallbackColor,
}: {
  data: BarDatum[];
  height: number;
  fallbackColor: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <Stack spacing={2} sx={{ minHeight: height, py: 0.5 }}>
      {data.map((item) => (
        <Box key={item.label}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5, gap: 1 }}>
            <Tooltip title={item.label}>
              <Typography variant="body2" fontWeight={500} noWrap sx={{ maxWidth: "55%" }}>
                {item.label}
              </Typography>
            </Tooltip>
            <Typography variant="body2" fontWeight={700} sx={{ flexShrink: 0 }}>
              {formatCurrency(item.value)}
            </Typography>
          </Stack>
          <Box
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: "#eef2f6",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${(item.value / max) * 100}%`,
                minWidth: item.value > 0 ? 4 : 0,
                height: "100%",
                borderRadius: 5,
                bgcolor: item.color ?? fallbackColor,
                transition: "width 0.35s ease",
              }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

/** Vertical column chart — category names under each bar. */
function VerticalColumns({
  data,
  height,
  fallbackColor,
}: {
  data: BarDatum[];
  height: number;
  fallbackColor: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const plotHeight = height - 56;

  return (
    <Box sx={{ height, display: "flex", flexDirection: "column" }}>
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: { xs: 1.5, sm: 2.5 },
          px: 0.5,
          minHeight: plotHeight,
        }}
      >
        {data.map((item) => {
          const pct = (item.value / max) * 100;
          const barColor = item.color ?? fallbackColor;
          return (
            <Tooltip
              key={item.label}
              title={`${item.label}: ${formatCurrency(item.value)}`}
              placement="top"
            >
              <Box
                sx={{
                  flex: 1,
                  maxWidth: 72,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  height: "100%",
                  justifyContent: "flex-end",
                }}
              >
                <Typography
                  variant="caption"
                  fontWeight={600}
                  sx={{ mb: 0.5, fontSize: 10, color: "text.secondary" }}
                >
                  {formatCurrency(item.value).replace(/\.00$/, "")}
                </Typography>
                <Box
                  sx={{
                    width: "100%",
                    height: `${Math.max(pct, item.value > 0 ? 6 : 0)}%`,
                    minHeight: item.value > 0 ? 8 : 0,
                    borderRadius: "6px 6px 2px 2px",
                    bgcolor: barColor,
                    transition: "height 0.35s ease",
                  }}
                />
              </Box>
            </Tooltip>
          );
        })}
      </Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          gap: { xs: 1.5, sm: 2.5 },
          px: 0.5,
          pt: 1,
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        {data.map((item) => (
          <Tooltip key={`${item.label}-lbl`} title={item.label}>
            <Typography
              variant="caption"
              noWrap
              sx={{
                flex: 1,
                maxWidth: 72,
                textAlign: "center",
                fontSize: 11,
                color: "text.secondary",
              }}
            >
              {item.label}
            </Typography>
          </Tooltip>
        ))}
      </Box>
    </Box>
  );
}

export function MerchantBar({
  data,
  height = 300,
  color = "#0ea5e9",
  layout = "horizontal",
}: Props) {
  if (!data.length) {
    return (
      <Box sx={{ height, display: "grid", placeItems: "center" }}>
        <Typography color="text.secondary">No data yet</Typography>
      </Box>
    );
  }

  const sorted = [...data].sort((a, b) => b.value - a.value);

  if (layout === "vertical") {
    return (
      <VerticalColumns data={sorted} height={height} fallbackColor={color} />
    );
  }

  return (
    <HorizontalBars data={sorted} height={height} fallbackColor={color} />
  );
}
