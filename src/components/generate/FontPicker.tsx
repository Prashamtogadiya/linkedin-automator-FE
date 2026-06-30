"use client";

import { FONT_STYLE_OPTIONS, type FontStyle } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Font-pairing picker for the AI image / carousel renderers. Each tile previews
 * its actual heading font (the label) + body font (the sample line) so the user
 * sees the typography before generating. One pick sets BOTH heading and body for
 * the whole image/deck — code blocks always stay monospace.
 *
 * Preview fonts are loaded via the Google Fonts <link> in layout.tsx; the real
 * render uses the matching fonts bundled on the server (constants/fonts.js).
 */
export function FontPicker({
  value,
  onChange,
  className,
}: {
  value: FontStyle;
  onChange: (f: FontStyle) => void;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {FONT_STYLE_OPTIONS.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onChange(f.key)}
          aria-pressed={value === f.key}
          title={f.note}
          className={cn(
            "flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors",
            value === f.key
              ? "border-primary bg-primary/10 ring-2 ring-primary/30"
              : "border-border bg-background hover:bg-accent"
          )}
        >
          <span
            className="text-lg leading-tight text-foreground"
            style={{ fontFamily: f.headingCss }}
          >
            {f.name}
          </span>
          <span
            className="text-[11px] leading-tight text-muted-foreground"
            style={{ fontFamily: f.bodyCss }}
          >
            The quick brown fox
          </span>
        </button>
      ))}
    </div>
  );
}
