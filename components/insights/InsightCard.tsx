"use client";

import Grow from "@mui/material/Grow";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import CheckCircle from "@mui/icons-material/CheckCircle";
import WarningAmber from "@mui/icons-material/WarningAmber";
import Lightbulb from "@mui/icons-material/Lightbulb";
import ErrorOutline from "@mui/icons-material/ErrorOutline";

export type InsightSeverity = "success" | "warning" | "info" | "critical";

export interface InsightItem {
  title: string;
  body: string;
  severity: string;
}

export interface SeverityMeta {
  label: string;
  color: string;
  icon: SvgIconComponent;
}

/** Visual metadata for each supported severity. */
export const SEVERITY_META: Record<InsightSeverity, SeverityMeta> = {
  critical: { label: "Critical", color: "#dc2626", icon: ErrorOutline },
  warning: { label: "Warning", color: "#d97706", icon: WarningAmber },
  success: { label: "Positive", color: "#16a34a", icon: CheckCircle },
  info: { label: "Insight", color: "#4f46e5", icon: Lightbulb },
};

/** Map any loose severity string onto a supported severity. */
export function normalizeSeverity(value?: string): InsightSeverity {
  const v = (value ?? "").toLowerCase();
  if (v === "success" || v === "positive" || v === "good") return "success";
  if (v === "critical" || v === "danger" || v === "high") return "critical";
  if (v === "warning") return "warning";
  return "info";
}

interface Props {
  insight: InsightItem;
  index: number;
}

export function InsightCard({ insight, index }: Props) {
  const severity = normalizeSeverity(insight.severity);
  const meta = SEVERITY_META[severity];
  const Icon = meta.icon;

  return (
    <Grow in timeout={450} style={{ transitionDelay: `${index * 60}ms` }}>
      <Card
        sx={{
          position: "relative",
          height: "100%",
          overflow: "hidden",
          borderLeft: `4px solid ${meta.color}`,
          transition:
            "transform .2s ease, box-shadow .2s ease, border-color .2s ease",
          "&:hover": {
            transform: "translateY(-4px)",
            boxShadow: `0 12px 28px -12px ${meta.color}80`,
          },
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            top: -24,
            right: -24,
            width: 96,
            height: 96,
            borderRadius: "50%",
            bgcolor: `${meta.color}14`,
          }}
        />
        <CardContent sx={{ position: "relative" }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                color: "#fff",
                flexShrink: 0,
                background: `linear-gradient(135deg, ${meta.color}, ${meta.color}bb)`,
                boxShadow: `0 6px 16px -6px ${meta.color}`,
              }}
            >
              <Icon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                sx={{ mb: 0.75 }}
                flexWrap="wrap"
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  {insight.title}
                </Typography>
                <Chip
                  label={meta.label}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: 11,
                    fontWeight: 600,
                    color: meta.color,
                    bgcolor: `${meta.color}1A`,
                  }}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {insight.body}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Grow>
  );
}
