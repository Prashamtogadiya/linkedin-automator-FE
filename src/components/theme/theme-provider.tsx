"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from "next-themes";

export const ACCENTS = ["purple", "blue", "green", "orange", "yellow"] as const;
export type Accent = (typeof ACCENTS)[number];
const ACCENT_STORAGE_KEY = "accent-theme";
const DEFAULT_ACCENT: Accent = "purple";

/** Dark-mode surface (neutral) palettes — independent of accent. */
export const SURFACES = ["midnight", "slate", "graphite", "obsidian", "ocean", "plum"] as const;
export type Surface = (typeof SURFACES)[number];
const SURFACE_STORAGE_KEY = "surface-theme";
const DEFAULT_SURFACE: Surface = "midnight";

interface AccentContextValue {
  accent: Accent;
  setAccent: (a: Accent) => void;
}

interface SurfaceContextValue {
  surface: Surface;
  setSurface: (s: Surface) => void;
}

const AccentContext = React.createContext<AccentContextValue | undefined>(undefined);
const SurfaceContext = React.createContext<SurfaceContextValue | undefined>(undefined);

function AccentProvider({ children }: { children: React.ReactNode }) {
  const [accent, setAccentState] = React.useState<Accent>(DEFAULT_ACCENT);

  // Sync from localStorage on mount (the inline head script already painted it)
  React.useEffect(() => {
    const stored = window.localStorage.getItem(ACCENT_STORAGE_KEY) as Accent | null;
    if (stored && ACCENTS.includes(stored)) setAccentState(stored);
  }, []);

  const setAccent = React.useCallback((next: Accent) => {
    setAccentState(next);
    window.localStorage.setItem(ACCENT_STORAGE_KEY, next);
    document.documentElement.dataset.accent = next;
  }, []);

  return (
    <AccentContext.Provider value={{ accent, setAccent }}>
      {children}
    </AccentContext.Provider>
  );
}

export function useAccent(): AccentContextValue {
  const ctx = React.useContext(AccentContext);
  if (!ctx) throw new Error("useAccent must be used within ThemeProvider");
  return ctx;
}

function SurfaceProvider({ children }: { children: React.ReactNode }) {
  const [surface, setSurfaceState] = React.useState<Surface>(DEFAULT_SURFACE);

  // Sync from localStorage on mount (the inline head script already painted it)
  React.useEffect(() => {
    const stored = window.localStorage.getItem(SURFACE_STORAGE_KEY) as Surface | null;
    if (stored && SURFACES.includes(stored)) setSurfaceState(stored);
  }, []);

  const setSurface = React.useCallback((next: Surface) => {
    setSurfaceState(next);
    window.localStorage.setItem(SURFACE_STORAGE_KEY, next);
    document.documentElement.dataset.surface = next;
  }, []);

  return (
    <SurfaceContext.Provider value={{ surface, setSurface }}>
      {children}
    </SurfaceContext.Provider>
  );
}

export function useSurface(): SurfaceContextValue {
  const ctx = React.useContext(SurfaceContext);
  if (!ctx) throw new Error("useSurface must be used within ThemeProvider");
  return ctx;
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <AccentProvider>
        <SurfaceProvider>{children}</SurfaceProvider>
      </AccentProvider>
    </NextThemesProvider>
  );
}

/**
 * Inline script injected before paint to apply the persisted accent and avoid
 * a flash of the default palette. Mirrors next-themes' own anti-flash strategy.
 */
export function AccentScript() {
  const js = `(function(){var d=document.documentElement;try{var a=localStorage.getItem('${ACCENT_STORAGE_KEY}');var aa=['purple','blue','green','orange','yellow'];d.dataset.accent=(a&&aa.indexOf(a)>-1)?a:'${DEFAULT_ACCENT}';}catch(e){d.dataset.accent='${DEFAULT_ACCENT}';}try{var s=localStorage.getItem('${SURFACE_STORAGE_KEY}');var ss=['midnight','slate','graphite','obsidian','ocean','plum'];d.dataset.surface=(s&&ss.indexOf(s)>-1)?s:'${DEFAULT_SURFACE}';}catch(e){d.dataset.surface='${DEFAULT_SURFACE}';}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
