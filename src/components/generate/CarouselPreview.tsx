"use client";

import React from "react";
import {
  imageProxyUrl,
  isGradientTheme,
  isMeshLayoutTheme,
  gradientAccentColor,
  gradientThemeBg,
  meshLayoutCss,
  type Slide,
  type ColorTheme,
  type GradientPreset,
  type MeshLayout,
} from "@/lib/api";

// Mirrors the backend PDF palettes so the on-screen preview matches the export.
const PALETTES: Record<string, { bg: string; fg: string; accent: string; muted: string }> = {
  dark_tech: { bg: "#262624", fg: "#e6edf7", accent: "#38bdf8", muted: "#8a8a86" },
  dark_gold: { bg: "#0a0a0a", fg: "#f5f5f5", accent: "#f5a623", muted: "#8a8a8a" },
  light_blue: { bg: "#f0f8ff", fg: "#0b2545", accent: "#1565c0", muted: "#5b7088" },
  pastel_purple: { bg: "#f5f0ff", fg: "#2a1b3d", accent: "#7c3aed", muted: "#7a6e90" },
  editorial: { bg: "#fafaf5", fg: "#1a1a1a", accent: "#dc2626", muted: "#6b6b66" },
  warm_cream: { bg: "#fef9e7", fg: "#3a2e10", accent: "#d97706", muted: "#8a7a4a" },
  neon_aurora: { bg: "#ffffff", fg: "#1a0b2e", accent: "#c026d3", muted: "#8b7a9e" },
  emerald_lux: { bg: "#ffffff", fg: "#052e1a", accent: "#059669", muted: "#5f7d70" },
  sunset_coral: { bg: "#fff5f0", fg: "#4a1f12", accent: "#f97316", muted: "#9e7a6a" },
  mono_slate: { bg: "#fafafa", fg: "#18181b", accent: "#6366f1", muted: "#71717a" },
  grid_light: { bg: "#ffffff", fg: "#111827", accent: "#1a1a1a", muted: "#6b7280" },
  gradient_mesh: { bg: "#0b0b14", fg: "#f5f3ff", accent: "#c4b5fd", muted: "#9a92b5" },
  gradient_geo: { bg: "#ffffff", fg: "#1a1330", accent: "#6d28d9", muted: "#7c7391" },
  gradient_aurora: { bg: "#ffffff", fg: "#1a1330", accent: "#6d28d9", muted: "#7c7391" },
  sketch_notes: { bg: "#fdfcf7", fg: "#1f2937", accent: "#2563eb", muted: "#6b7280" },
  cartoon_doodle: { bg: "#ffffff", fg: "#111827", accent: "#16a34a", muted: "#6b7280" },
  dev_poster: { bg: "#ffffff", fg: "#0f1734", accent: "#4f46e5", muted: "#64748b" },
};

export default function CarouselPreview({
  slides,
  colorTheme = "dark_tech",
  gradientPreset = "indigo",
  meshLayout = "corners",
  brandHandle,
}: {
  slides: Slide[];
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  meshLayout?: MeshLayout;
  brandHandle?: string | null;
}) {
  const base = PALETTES[colorTheme] || PALETTES.dark_tech;
  // Gradient themes derive their accent from the chosen preset; the card uses a
  // CSS gradient background so the preview matches the rendered slides. The mesh
  // (aurora) theme additionally honours the chosen blob placement.
  const gradient = isGradientTheme(colorTheme);
  const p = gradient
    ? { ...base, accent: gradientAccentColor(gradientPreset, colorTheme === "gradient_mesh") }
    : base;
  const cardBg = isMeshLayoutTheme(colorTheme)
    ? meshLayoutCss(meshLayout, gradientPreset)
    : gradient
      ? gradientThemeBg(colorTheme, gradientPreset)
      : base.bg;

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
          <TextSlideCard
            key={i}
            slide={s}
            index={i}
            total={slides.length}
            p={p}
            bg={cardBg}
            brandHandle={brandHandle}
          />
        )
      )}
    </div>
  );
}

// Split a body into scannable points when rendering a content slide — mirrors
// bulletsFromBody() in the backend slide renderer so the preview matches the PDF.
function bulletsFromBody(body: string, max = 3): string[] {
  return String(body ?? "")
    .split(/(?:[.;]\s+|•|\n|\s→\s)/)
    .map((s) => s.trim().replace(/[.;]+$/, ""))
    .filter((s) => s.length >= 3)
    .slice(0, max);
}

/**
 * On-screen preview of one designed TEXT slide — mirrors the backend SVG slide
 * system (cover → content → cta flow, accent bar, slide counter, big watermark
 * number, scannable bullets, progress segments, brand footer) so what the user
 * sees matches the published PDF.
 */
function TextSlideCard({
  slide,
  index,
  total,
  p,
  bg,
  brandHandle,
}: {
  slide: Slide;
  index: number;
  total: number;
  p: { bg: string; fg: string; accent: string; muted: string };
  bg: string;
  brandHandle?: string | null;
}) {
  const kind = index === 0 ? "cover" : index === total - 1 ? "cta" : "content";
  const isLast = index === total - 1;
  const bullets = kind === "content" ? bulletsFromBody(slide.body) : [];

  return (
    <div
      className="relative flex aspect-square w-64 shrink-0 snap-center flex-col overflow-hidden rounded-xl border p-5"
      style={{ background: bg, color: p.fg, borderColor: "rgba(0,0,0,0.12)" }}
    >
      {/* Left accent bar — the constant across the deck */}
      <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: p.accent }} />

      {/* Big faint watermark number on content slides */}
      {kind === "content" && (
        <span
          className="pointer-events-none absolute font-extrabold leading-none"
          style={{ right: 8, top: -6, fontSize: 96, color: p.accent, opacity: 0.07 }}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
      )}

      {/* Counter */}
      <div className="mb-1 text-right text-[11px] font-semibold" style={{ color: p.muted }}>
        {index + 1} / {total}
      </div>

      <div className="relative flex-1 overflow-hidden">
        {kind === "cover" && (
          <div className="flex h-full flex-col justify-center">
            <span
              className="mb-2 inline-block w-fit text-[10px] font-bold uppercase tracking-[0.15em]"
              style={{ color: p.accent }}
            >
              {brandHandle ? brandHandle : "Carousel"}
            </span>
            {slide.title && (
              <p className="font-extrabold leading-tight" style={{ color: p.fg, fontSize: 23 }}>
                {slide.title}
              </p>
            )}
            <span className="mt-2 h-1 w-10 rounded-full" style={{ background: p.accent }} />
            {slide.body && (
              <p className="mt-3 leading-snug" style={{ color: p.muted, fontSize: 13 }}>
                {slide.body}
              </p>
            )}
          </div>
        )}

        {kind === "content" && (
          <div>
            {slide.title && (
              <p className="font-extrabold leading-tight" style={{ color: p.accent, fontSize: 18 }}>
                {slide.title}
              </p>
            )}
            <span className="mt-1.5 mb-2 block h-1 w-8 rounded-full" style={{ background: p.accent }} />
            <ul className="space-y-1.5">
              {(bullets.length ? bullets : slide.body ? [slide.body] : []).map((b, bi) => (
                <li key={bi} className="flex gap-2 leading-snug" style={{ fontSize: 12.5 }}>
                  <span
                    className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: p.accent }}
                  />
                  <span style={{ color: p.fg }}>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {kind === "cta" && (
          <div className="flex h-full flex-col justify-center">
            {slide.title && (
              <p className="font-extrabold leading-tight" style={{ color: p.fg, fontSize: 21 }}>
                {slide.title}
              </p>
            )}
            <span className="mt-2 h-1 w-10 rounded-full" style={{ background: p.accent }} />
            {slide.body && (
              <p className="mt-3 font-medium leading-snug" style={{ color: p.accent, fontSize: 13.5 }}>
                {slide.body}
              </p>
            )}
            {brandHandle && (
              <span
                className="mt-3 inline-block w-fit rounded-full px-3 py-1 text-[11px] font-bold"
                style={{ background: p.accent, color: p.bg }}
              >
                Follow {brandHandle}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Progress segments */}
      <div className="mt-3 flex gap-1">
        {Array.from({ length: total }).map((_, si) => (
          <span
            key={si}
            className="h-1 flex-1 rounded-full"
            style={{ background: si <= index ? p.accent : "rgba(127,127,127,0.22)" }}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
        <span style={{ color: p.muted }}>{brandHandle || ""}</span>
        <span style={{ color: p.accent }}>{isLast ? "♥ Save" : "Swipe →"}</span>
      </div>
    </div>
  );
}
