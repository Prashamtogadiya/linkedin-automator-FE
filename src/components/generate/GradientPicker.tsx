"use client";

import { GRADIENT_PRESETS, gradientCss, type GradientPreset } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Swatch picker for the gradient color presets — shown only when a gradient theme
 * (gradient_mesh / gradient_geo / gradient_aurora) is selected. Each swatch previews the actual
 * gradient used by the renderer.
 */
export function GradientPicker({
  value,
  onChange,
  className,
}: {
  value: GradientPreset;
  onChange: (g: GradientPreset) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {GRADIENT_PRESETS.map((g) => (
        <button
          key={g.key}
          type="button"
          onClick={() => onChange(g.key)}
          aria-pressed={value === g.key}
          title={g.name}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors",
            value === g.key
              ? "border-primary text-primary ring-2 ring-primary/30"
              : "border-border text-muted-foreground hover:bg-accent"
          )}
        >
          <span
            className="inline-block h-3.5 w-3.5 rounded-full border border-black/10"
            style={{ background: gradientCss(g.key) }}
          />
          {g.name}
        </button>
      ))}
    </div>
  );
}
