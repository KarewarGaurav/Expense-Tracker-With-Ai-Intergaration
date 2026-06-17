"use client";

import dynamic from "next/dynamic";
import { ChartSkeleton } from "./ChartSkeleton";

export const TrendChart = dynamic(
  () => import("./TrendChart").then((m) => m.TrendChart),
  { loading: () => <ChartSkeleton />, ssr: false },
);

export const CategoryPie = dynamic(
  () => import("./CategoryPie").then((m) => m.CategoryPie),
  { loading: () => <ChartSkeleton />, ssr: false },
);

export const MerchantBar = dynamic(
  () => import("./MerchantBar").then((m) => m.MerchantBar),
  { loading: () => <ChartSkeleton height={300} />, ssr: false },
);
