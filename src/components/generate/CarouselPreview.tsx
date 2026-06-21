"use client";

import React from "react";
import { imageProxyUrl, type Slide, type ColorTheme } from "@/lib/api";

// Mirrors the backend PDF palettes so the on-screen preview matches the export.
const PALETTES: Record<string, { bg: string; fg: string; accent: string; muted: string }> = {
  dark_tech: { bg: "#0b1220", fg: "#e6edf7", accent: "#38bdf8", muted: "#6b7a90" },
  dark_gold: { bg: "#0a0a0a", fg: "#f5f5f5", accent: "#f5a623", muted: "#8a8a8a" },
  light_blue: { bg: "#f0f8ff", fg: "#0b2545", accent: "#1565c0", muted: "#5b7088" },
  pastel_purple: { bg: "#f5f0ff", fg: "#2a1b3d", accent: "#7c3aed", muted: "#7a6e90" },
  editorial: { bg: "#fafaf5", fg: "#1a1a1a", accent: "#dc2626", muted: "#6b6b66" },
  warm_cream: { bg: "#fef9e7", fg: "#3a2e10", accent: "#d97706", muted: "#8a7a4a" },
  sketch_notes: { bg: "#fdfcf7", fg: "#1f2937", accent: "#2563eb", muted: "#6b7280" },
  cartoon_doodle: { bg: "#ffffff", fg: "#111827", accent: "#16a34a", muted: "#6b7280" },
};

export default function CarouselPreview({
  slides,
  colorTheme = "dark_tech",
  brandHandle,
}: {
  slides: Slide[];
  colorTheme?: ColorTheme;
  brandHandle?: string | null;
}) {
  const p = PALETTES[colorTheme] || PALETTES.dark_tech;

  if (slides.length === 0) {
    return <p className="text-sm text-muted-foreground">No slides yet.</p>;
  }

  return (
    <div className="flex snap-x gap-3 overflow-x-auto pb-2">
      {slides.map((s, i) =>
        s.imageFileId ? (
          // Image-style slide: show the AI-generated image.
          <div
            key={i}
            className="relative aspect-square w-64 shrink-0 snap-center overflow-hidden rounded-xl border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageProxyUrl(s.imageFileId)}
              alt={s.title || `Slide ${i + 1}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {i + 1} / {slides.length}
            </span>
          </div>
        ) : (
        <div
          key={i}
          className="relative flex aspect-square w-64 shrink-0 snap-center flex-col rounded-xl border p-5"
          style={{ background: p.bg, color: p.fg, borderColor: "rgba(0,0,0,0.15)" }}
        >
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: p.accent }} />
          <div className="mb-2 text-right text-xs font-semibold" style={{ color: p.muted }}>
            {i + 1} / {slides.length}
          </div>
          <div className="flex-1 overflow-hidden">
            {s.title && (
              <p
                className="font-bold leading-tight"
                style={{ color: p.accent, fontSize: i === 0 ? 22 : 18 }}
              >
                {s.title}
              </p>
            )}
            {s.body && (
              <p className="mt-2 leading-snug" style={{ color: p.fg, fontSize: 13 }}>
                {s.body}
              </p>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs font-semibold">
            <span style={{ color: p.muted }}>{brandHandle || ""}</span>
            {i < slides.length - 1 && <span style={{ color: p.accent }}>Swipe →</span>}
          </div>
        </div>
        )
      )}
    </div>
  );
}
