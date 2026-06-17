"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

interface Props {
  data: BarDatum[];
  height?: number;
  color?: string;
  layout?: "horizontal" | "vertical";
}

export function MerchantBar({
  data,
  height = 300,
  color = "#0ea5e9",
  layout = "vertical",
}: Props) {
  if (!data.length) {
    return (
      <Box sx={{ height, display: "grid", placeItems: "center" }}>
        <Typography color="text.secondary">No data yet</Typography>
      </Box>
    );
  }

  const vertical = layout === "vertical";

  return (
    <Box sx={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={vertical ? "vertical" : "horizontal"}
          margin={{ top: 8, right: 16, left: vertical ? 8 : 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f6" />
          {vertical ? (
            <>
              <XAxis
                type="number"
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
                tickLine={false}
                axisLine={false}
                fontSize={12}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={110}
                tickLine={false}
                axisLine={false}
                fontSize={12}
              />
            </>
          ) : (
            <>
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
                tickLine={false}
                axisLine={false}
                fontSize={12}
                width={64}
              />
            </>
          )}
          <Tooltip
            formatter={(value: number) => formatCurrency(value)}
            contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0" }}
            cursor={{ fill: "#f1f5f9" }}
          />
          <Bar dataKey="value" radius={[6, 6, 6, 6]} maxBarSize={36}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color ?? color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
