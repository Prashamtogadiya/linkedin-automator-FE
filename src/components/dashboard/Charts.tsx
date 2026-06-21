"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  label: string;
  value: number;
  /** Optional secondary (e.g. published within total). */
  sub?: number;
}

/**
 * Dependency-free vertical bar chart using the app's primary token.
 * `sub` (when given) is drawn as a darker overlay inside the bar.
 */
export function BarChart({
  data,
  height = 140,
  valueSuffix = "",
}: {
  data: BarDatum[];
  height?: number;
  valueSuffix?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => {
        const h = (d.value / max) * (height - 24);
        const subH = d.sub != null ? (d.sub / max) * (height - 24) : 0;
        return (
          <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
              {d.value}
              {valueSuffix}
            </span>
            <div
              className="relative w-full overflow-hidden rounded-t bg-primary/20"
              style={{ height: Math.max(2, h) }}
              title={`${d.label}: ${d.value}${valueSuffix}`}
            >
              {d.sub != null && (
                <div
                  className="absolute bottom-0 left-0 w-full bg-primary"
                  style={{ height: Math.max(0, subH) }}
                />
              )}
            </div>
            <span className="w-full truncate text-center text-[10px] text-muted-foreground">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal bar list (e.g. weekday distribution, top topics). */
export function HBarList({
  data,
  emptyHint = "No data yet.",
}: {
  data: { label: string; value: number; hint?: string }[];
  emptyHint?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) {
    return <p className="py-4 text-center text-sm text-muted-foreground">{emptyHint}</p>;
  }
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={i} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-foreground" title={d.label}>
              {d.label}
            </span>
            <span className="shrink-0 font-medium text-muted-foreground">
              {d.hint ?? d.value}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Radial progress ring (e.g. success rate). */
export function Ring({
  value,
  size = 96,
  stroke = 9,
  label,
}: {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold text-foreground">{Math.round(pct * 100)}%</span>
        {label && <span className="text-[10px] text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}

export function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className={cn("text-xl font-semibold tracking-tight", tone ?? "text-foreground")}>{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
