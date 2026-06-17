"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import Refresh from "@mui/icons-material/Refresh";
import Schedule from "@mui/icons-material/Schedule";
import { PageHeader } from "@/components/common/PageHeader";
import { useUiStore } from "@/store/uiStore";
import type { AiInsightRow } from "@/lib/types";
import {
  InsightCard,
  SEVERITY_META,
  normalizeSeverity,
  type InsightItem,
  type InsightSeverity,
} from "./InsightCard";

interface Props {
  initialInsights: AiInsightRow[];
  /** When true, transactions changed since the last run — auto-refresh once. */
  stale?: boolean;
}

type FilterKey = "all" | InsightSeverity;

const FILTER_ORDER: InsightSeverity[] = [
  "critical",
  "warning",
  "success",
  "info",
];

export function InsightsClient({ initialInsights, stale = false }: Props) {
  const notify = useUiStore((s) => s.notify);
  const [insights, setInsights] = useState<InsightItem[]>(initialInsights);
  const [loading, setLoading] = useState(false);
  const [autoRefreshing, setAutoRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [generatedAt, setGeneratedAt] = useState<string | null>(
    initialInsights[0]?.created_at ?? null,
  );
  const autoRan = useRef(false);

  const counts = useMemo(() => {
    const base: Record<InsightSeverity, number> = {
      critical: 0,
      warning: 0,
      success: 0,
      info: 0,
    };
    for (const i of insights) base[normalizeSeverity(i.severity)] += 1;
    return base;
  }, [insights]);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? insights
        : insights.filter((i) => normalizeSeverity(i.severity) === filter),
    [insights, filter],
  );

  async function generate(auto = false) {
    if (auto) setAutoRefreshing(true);
    setLoading(true);
    try {
      const res = await fetch("/api/insights", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed");
      setInsights(json.insights ?? []);
      setGeneratedAt(new Date().toISOString());
      setFilter("all");
      if (!json.insights?.length) {
        if (!auto) {
          notify("Add some transactions first to generate insights", "info");
        }
      } else {
        notify(
          auto
            ? "Insights updated with your latest transactions"
            : `Generated ${json.insights.length} insights`,
          "success",
        );
      }
    } catch (e) {
      notify(
        e instanceof Error ? e.message : "Failed to generate insights",
        "error",
      );
    } finally {
      setLoading(false);
      setAutoRefreshing(false);
    }
  }

  // Auto-refresh once when transactions changed since the last generation.
  useEffect(() => {
    if (stale && !autoRan.current) {
      autoRan.current = true;
      void generate(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale]);

  const hasInsights = insights.length > 0;

  return (
    <>
      <PageHeader
        title="AI Insights"
        subtitle="Personalized observations generated from your spending data."
        action={
          <Button
            variant="contained"
            startIcon={loading ? <Refresh /> : <AutoAwesome />}
            onClick={() => generate()}
            disabled={loading}
          >
            {loading
              ? "Generating..."
              : hasInsights
                ? "Regenerate"
                : "Generate insights"}
          </Button>
        }
      />

      {hasInsights && !loading && (
        <Stack spacing={2} sx={{ mb: 3 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              overflowX: "auto",
              pb: 0.5,
              flexWrap: { sm: "wrap" },
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            <Chip
              label={`All ${insights.length}`}
              icon={<AutoAwesome sx={{ fontSize: 16 }} />}
              onClick={() => setFilter("all")}
              variant={filter === "all" ? "filled" : "outlined"}
              color={filter === "all" ? "primary" : "default"}
              sx={{ fontWeight: 600, flexShrink: 0 }}
            />
            {FILTER_ORDER.map((key) => {
              const meta = SEVERITY_META[key];
              const active = filter === key;
              const count = counts[key];
              if (count === 0) return null;
              return (
                <Chip
                  key={key}
                  label={`${meta.label} ${count}`}
                  onClick={() => setFilter(active ? "all" : key)}
                  variant={active ? "filled" : "outlined"}
                  sx={{
                    fontWeight: 600,
                    flexShrink: 0,
                    borderColor: `${meta.color}66`,
                    color: active ? "#fff" : meta.color,
                    bgcolor: active ? meta.color : "transparent",
                    "&:hover": {
                      bgcolor: active ? meta.color : `${meta.color}14`,
                    },
                  }}
                />
              );
            })}
          </Stack>

          {generatedAt && (
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Schedule sx={{ fontSize: 15, color: "text.disabled" }} />
              <Typography variant="caption" color="text.secondary">
                {filtered.length} shown · updated{" "}
                {formatDistanceToNow(new Date(generatedAt), {
                  addSuffix: true,
                })}
              </Typography>
            </Stack>
          )}
        </Stack>
      )}

      {loading ? (
        <>
          {autoRefreshing && (
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Refresh
                sx={{
                  fontSize: 18,
                  color: "primary.main",
                  animation: "spin 1s linear infinite",
                  "@keyframes spin": { to: { transform: "rotate(360deg)" } },
                }}
              />
              <Typography variant="body2" color="text.secondary">
                Updating your insights with the latest transactions…
              </Typography>
            </Stack>
          )}
          <Grid container spacing={2}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
            <Grid key={i} size={{ xs: 12, md: 6 }}>
              <Card sx={{ borderLeft: "4px solid", borderColor: "divider" }}>
                <CardContent>
                  <Stack direction="row" spacing={1.5}>
                    <Skeleton variant="rounded" width={44} height={44} />
                    <Box sx={{ flexGrow: 1 }}>
                      <Skeleton width="45%" height={26} />
                      <Skeleton width="95%" />
                      <Skeleton width="70%" />
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
            ))}
          </Grid>
        </>
      ) : !hasInsights ? (
        <Card
          sx={{
            background:
              "linear-gradient(135deg, rgba(79,70,229,0.06), rgba(22,163,74,0.06))",
          }}
        >
          <CardContent sx={{ textAlign: "center", py: 8 }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                mx: "auto",
                mb: 2,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                background: "linear-gradient(135deg, #4f46e5, #16a34a)",
                color: "#fff",
              }}
            >
              <AutoAwesome sx={{ fontSize: 30 }} />
            </Box>
            <Typography variant="h6">No insights yet</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Let AI analyze your spending for trends, risks and savings.
            </Typography>
            <Button
              variant="contained"
              onClick={() => generate()}
              startIcon={<AutoAwesome />}
            >
              Generate now
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: "center", py: 6 }}>
            <Typography color="text.secondary">
              No {filter} insights in this batch.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {filtered.map((insight, i) => (
            <Grid key={`${insight.title}-${i}`} size={{ xs: 12, md: 6 }}>
              <InsightCard insight={insight} index={i} />
            </Grid>
          ))}
        </Grid>
      )}
    </>
  );
}
