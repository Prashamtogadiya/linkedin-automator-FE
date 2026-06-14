"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, type ThemeProviderProps } from "next-themes";

export const ACCENTS = ["purple", "blue", "green", "orange", "yellow"] as const;
export type Accent = (typeof ACCENTS)[number];
const ACCENT_STORAGE_KEY = "accent-theme";
const DEFAULT_ACCENT: Accent = "purple";

interface AccentContextValue {
  accent: Accent;
  setAccent: (a: Accent) => void;
}

const AccentContext = React.createContext<AccentContextValue | undefined>(undefined);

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

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <AccentProvider>{children}</AccentProvider>
    </NextThemesProvider>
  );
}

/**
 * Inline script injected before paint to apply the persisted accent and avoid
 * a flash of the default palette. Mirrors next-themes' own anti-flash strategy.
 */
export function AccentScript() {
  const js = `(function(){try{var a=localStorage.getItem('${ACCENT_STORAGE_KEY}');var allowed=['purple','blue','green','orange','yellow'];document.documentElement.dataset.accent=(a&&allowed.indexOf(a)>-1)?a:'${DEFAULT_ACCENT}';}catch(e){document.documentElement.dataset.accent='${DEFAULT_ACCENT}';}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
