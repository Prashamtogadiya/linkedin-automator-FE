"use client";

import React, { useState } from "react";
import { ThumbsUp, MessageSquare, Repeat2, Send, Globe, ChevronLeft, ChevronRight, FileText } from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";

// Mirrors the backend square-slide / text-PDF palettes so the preview matches
// the published document.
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

const TRUNCATE_AT = 210;

function initials(name?: string): string {
  if (!name) return "U";
  return name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
}

/**
 * LinkedIn feed card for a DOCUMENT (carousel) post — the carousel equivalent of
 * LinkedInPreview. Shows the author row, the caption with the "…more" fold, a
 * swipeable square document viewer (one slide at a time with arrows + page
 * counter + a LinkedIn-style title bar), and the reaction/action bar — so users
 * see exactly how the carousel will look in the feed before publishing.
 */
export default function LinkedInCarouselPreview({
  caption,
  slides,
  colorTheme = "dark_tech",
  gradientPreset = "indigo",
  meshLayout = "corners",
  brandHandle,
  documentTitle,
  className,
}: {
  caption: string;
  slides: Slide[];
  colorTheme?: ColorTheme;
  gradientPreset?: GradientPreset;
  meshLayout?: MeshLayout;
  brandHandle?: string | null;
  documentTitle?: string | null;
  className?: string;
}) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(0);

  const name = user?.name ?? "Your Name";
  const base = PALETTES[colorTheme] || PALETTES.dark_tech;
  const gradient = isGradientTheme(colorTheme);
  const p = gradient
    ? { ...base, accent: gradientAccentColor(gradientPreset, colorTheme === "gradient_mesh") }
    : base;
  const slideBg = isMeshLayoutTheme(colorTheme)
    ? meshLayoutCss(meshLayout, gradientPreset)
    : gradient
      ? gradientThemeBg(colorTheme, gradientPreset)
      : base.bg;

  const body = (caption ?? "").trim();
  const tooLong = body.length > TRUNCATE_AT;
  const shown = !expanded && tooLong ? body.slice(0, TRUNCATE_AT).trimEnd() : body;

  const total = slides.length;
  const i = Math.min(page, Math.max(0, total - 1));
  const slide = slides[i];
  const go = (d: number) => setPage((cur) => Math.min(total - 1, Math.max(0, cur + d)));

  return (
    <div
      className={className}
      style={{
        background: "#ffffff",
        border: "1px solid rgba(0,0,0,0.12)",
        borderRadius: 10,
        boxShadow: "0 0 0 1px rgba(0,0,0,0.02), 0 2px 8px rgba(0,0,0,0.06)",
        color: "rgba(0,0,0,0.9)",
        fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        overflow: "hidden",
        maxWidth: 540,
      }}
    >
      {/* Author row */}
      <div style={{ display: "flex", gap: 8, padding: "12px 16px 0" }}>
        <div
          style={{
            width: 48, height: 48, borderRadius: "50%",
            background: "linear-gradient(135deg,#0a66c2,#378fe9)", color: "#fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 600, fontSize: 16, flexShrink: 0,
          }}
        >
          {initials(name)}
        </div>
        <div style={{ minWidth: 0, lineHeight: 1.3 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "rgba(0,0,0,0.9)" }}>
            {name}
            <span style={{ fontWeight: 400, color: "rgba(0,0,0,0.6)" }}> • You</span>
          </div>
          <div style={{ fontSize: 12, color: "rgba(0,0,0,0.6)" }}>{user?.email ?? "you@example.com"}</div>
          <div style={{ fontSize: 12, color: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", gap: 4 }}>
            Now · <Globe size={12} />
          </div>
        </div>
      </div>

      {/* Caption */}
      <div style={{ padding: "8px 16px 12px", fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
        {shown || <span style={{ color: "rgba(0,0,0,0.4)" }}>Your caption will appear here…</span>}
        {tooLong && !expanded && (
          <button
            onClick={() => setExpanded(true)}
            style={{ color: "rgba(0,0,0,0.6)", background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: 14 }}
          >
            …more
          </button>
        )}
      </div>

      {/* Document viewer */}
      <div style={{ position: "relative", borderTop: "1px solid rgba(0,0,0,0.08)", background: "#000" }}>
        <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1" }}>
          {slide?.imageFileId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageProxyUrl(slide.imageFileId)}
              alt={slide.title || `Slide ${i + 1}`}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", background: p.bg }}
            />
          ) : (
            // Text slide — render the designed slide so the preview matches the PDF.
            <DocTextSlide slide={slide} i={i} total={total} p={p} bg={slideBg} brandHandle={brandHandle} />
          )}

          {/* Page counter */}
          <span style={{ position: "absolute", right: 10, top: 10, borderRadius: 4, background: "rgba(0,0,0,0.65)", color: "#fff", fontSize: 11, fontWeight: 600, padding: "2px 6px" }}>
            {i + 1} / {total}
          </span>

          {/* Prev / next */}
          {i > 0 && (
            <button
              onClick={() => go(-1)}
              aria-label="Previous slide"
              style={navBtn("left")}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          {i < total - 1 && (
            <button
              onClick={() => go(1)}
              aria-label="Next slide"
              style={navBtn("right")}
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>

        {/* LinkedIn document title bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#eef3f8", color: "rgba(0,0,0,0.85)" }}>
          <FileText size={18} style={{ color: "#0a66c2", flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {documentTitle || "Carousel"}
            </div>
            <div style={{ fontSize: 11, color: "rgba(0,0,0,0.6)" }}>{total} page{total === 1 ? "" : "s"} · Document</div>
          </div>
        </div>
      </div>

      {/* Reaction strip */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 16px", fontSize: 12, color: "rgba(0,0,0,0.6)", borderTop: "1px solid rgba(0,0,0,0.08)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ display: "inline-flex", width: 16, height: 16, borderRadius: "50%", background: "#0a66c2", color: "#fff", alignItems: "center", justifyContent: "center" }}>
            <ThumbsUp size={9} fill="#fff" />
          </span>
          Likes
        </span>
        <span>Comments · Reposts</span>
      </div>

      {/* Action bar */}
      <div style={{ display: "flex", borderTop: "1px solid rgba(0,0,0,0.08)", padding: "4px 8px", color: "rgba(0,0,0,0.6)" }}>
        {[
          { icon: ThumbsUp, label: "Like" },
          { icon: MessageSquare, label: "Comment" },
          { icon: Repeat2, label: "Repost" },
          { icon: Send, label: "Send" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 4px", fontSize: 13, fontWeight: 600 }}>
            <Icon size={18} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

// Split a body into scannable points — mirrors bulletsFromBody() in the backend
// slide renderer so the content slide matches the published PDF.
function bulletsFromBody(body?: string, max = 3): string[] {
  return String(body ?? "")
    .split(/(?:[.;]\s+|•|\n|\s→\s)/)
    .map((s) => s.trim().replace(/[.;]+$/, ""))
    .filter((s) => s.length >= 3)
    .slice(0, max);
}

/**
 * One designed text document slide (cover → content → cta flow, accent bar, slide
 * counter, watermark number, scannable bullets, progress segments, brand footer)
 * — mirrors the backend SVG slide system so the feed preview matches the PDF.
 */
function DocTextSlide({
  slide,
  i,
  total,
  p,
  bg,
  brandHandle,
}: {
  slide?: Slide;
  i: number;
  total: number;
  p: { bg: string; fg: string; accent: string; muted: string };
  bg: string;
  brandHandle?: string | null;
}) {
  const kind = i === 0 ? "cover" : i === total - 1 ? "cta" : "content";
  const isLast = i === total - 1;
  const bullets = kind === "content" ? bulletsFromBody(slide?.body) : [];

  return (
    <div style={{ position: "absolute", inset: 0, background: bg, color: p.fg, display: "flex", flexDirection: "column", padding: "8%" }}>
      <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 6, background: p.accent }} />

      {kind === "content" && (
        <span style={{ position: "absolute", right: 14, top: -10, fontSize: 150, fontWeight: 800, lineHeight: 1, color: p.accent, opacity: 0.07, pointerEvents: "none" }}>
          {String(i + 1).padStart(2, "0")}
        </span>
      )}

      <div style={{ textAlign: "right", fontSize: 13, fontWeight: 600, color: p.muted }}>{i + 1} / {total}</div>

      <div style={{ position: "relative", flex: 1, overflow: "hidden", marginTop: 10, display: "flex", flexDirection: "column", justifyContent: kind === "content" ? "flex-start" : "center" }}>
        {kind === "cover" && (
          <>
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: p.accent }}>
              {brandHandle || "Carousel"}
            </span>
            {slide?.title && <p style={{ color: p.fg, fontWeight: 800, lineHeight: 1.12, fontSize: 33, margin: "10px 0 0" }}>{slide.title}</p>}
            <span style={{ display: "block", height: 5, width: 56, borderRadius: 3, background: p.accent, marginTop: 16 }} />
            {slide?.body && <p style={{ color: p.muted, lineHeight: 1.4, fontSize: 18, marginTop: 18 }}>{slide.body}</p>}
          </>
        )}

        {kind === "content" && (
          <>
            {slide?.title && <p style={{ color: p.accent, fontWeight: 800, lineHeight: 1.15, fontSize: 27, margin: 0 }}>{slide.title}</p>}
            <span style={{ display: "block", height: 5, width: 46, borderRadius: 3, background: p.accent, margin: "12px 0 18px" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(bullets.length ? bullets : slide?.body ? [slide.body] : []).map((b, bi) => (
                <div key={bi} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ marginTop: 9, width: 9, height: 9, borderRadius: "50%", background: p.accent, flexShrink: 0 }} />
                  <span style={{ color: p.fg, fontSize: 17, lineHeight: 1.35 }}>{b}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {kind === "cta" && (
          <>
            {slide?.title && <p style={{ color: p.fg, fontWeight: 800, lineHeight: 1.12, fontSize: 30, margin: 0 }}>{slide.title}</p>}
            <span style={{ display: "block", height: 5, width: 56, borderRadius: 3, background: p.accent, marginTop: 16 }} />
            {slide?.body && <p style={{ color: p.accent, fontWeight: 500, lineHeight: 1.4, fontSize: 18, marginTop: 18 }}>{slide.body}</p>}
            {brandHandle && (
              <span style={{ alignSelf: "flex-start", marginTop: 18, borderRadius: 999, padding: "6px 16px", fontSize: 15, fontWeight: 700, background: p.accent, color: p.bg }}>
                Follow {brandHandle}
              </span>
            )}
          </>
        )}
      </div>

      {/* Progress segments */}
      <div style={{ display: "flex", gap: 5, marginBottom: 8 }}>
        {Array.from({ length: total }).map((_, si) => (
          <span key={si} style={{ height: 5, flex: 1, borderRadius: 3, background: si <= i ? p.accent : "rgba(127,127,127,0.22)" }} />
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700 }}>
        <span style={{ color: p.muted }}>{brandHandle || ""}</span>
        <span style={{ color: p.accent }}>{isLast ? "♥ Save" : "Swipe →"}</span>
      </div>
    </div>
  );
}

function navBtn(side: "left" | "right"): React.CSSProperties {
  return {
    position: "absolute",
    [side]: 8,
    top: "50%",
    transform: "translateY(-50%)",
    width: 34,
    height: 34,
    borderRadius: "50%",
    border: "none",
    background: "rgba(255,255,255,0.92)",
    color: "rgba(0,0,0,0.8)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
  };
}
