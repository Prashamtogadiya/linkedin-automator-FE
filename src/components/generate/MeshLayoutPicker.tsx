"use client";

import { MESH_LAYOUTS, meshLayoutCss, type GradientPreset, type MeshLayout } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Placement picker for the gradient_aurora ("Mesh Gradient") theme — shown only
 * when that theme is selected. Each swatch previews where the gradient blobs sit
 * (corners / bloom / band / full mesh), tinted with the active color preset.
 */
export function MeshLayoutPicker({
  value,
  preset,
  onChange,
  className,
}: {
  value: MeshLayout;
  preset: GradientPreset;
  onChange: (l: MeshLayout) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {MESH_LAYOUTS.map((l) => (
        <button
          key={l.key}
          type="button"
          onClick={() => onChange(l.key)}
          aria-pressed={value === l.key}
          title={l.desc}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors",
            value === l.key
              ? "border-primary text-primary ring-2 ring-primary/30"
              : "border-border text-muted-foreground hover:bg-accent"
          )}
        >
          <span
            className="inline-block h-3.5 w-3.5 rounded-full border border-black/10"
            style={{ background: meshLayoutCss(l.key, preset) }}
          />
          {l.name}
        </button>
      ))}
    </div>
  );
}
