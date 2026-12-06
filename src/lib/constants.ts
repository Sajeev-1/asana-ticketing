import type { Priority, ProjectHealth } from "@/types";

export const PRIORITY_ORDER: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const PRIORITY_CLASS: Record<Priority, string> = {
  urgent:
    "bg-rose-500/12 text-rose-600 ring-rose-500/25 dark:text-rose-300",
  high: "bg-orange-500/12 text-orange-600 ring-orange-500/25 dark:text-orange-300",
  medium:
    "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  low: "bg-sky-500/12 text-sky-600 ring-sky-500/25 dark:text-sky-300",
};

export const HEALTH_LABEL: Record<ProjectHealth, string> = {
  "on-track": "On track",
  "at-risk": "At risk",
  "off-track": "Off track",
};

export const HEALTH_CLASS: Record<ProjectHealth, string> = {
  "on-track":
    "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  "at-risk":
    "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  "off-track":
    "bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:text-rose-300",
};

/** Tailwind-independent hex values so charts and avatars can share the palette. */
export const PROJECT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
] as const;

export const CHART_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#64748b",
] as const;

export const PRIORITY_HEX: Record<Priority, string> = {
  urgent: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#0ea5e9",
};
