"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, Palette, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ACCENTS, useAccent, type Accent } from "./theme-provider";

const ACCENT_SWATCH: Record<Accent, string> = {
  purple: "bg-[hsl(262_83%_58%)]",
  blue: "bg-[hsl(217_91%_55%)]",
  green: "bg-[hsl(142_71%_41%)]",
  orange: "bg-[hsl(25_95%_53%)]",
  yellow: "bg-[hsl(45_93%_47%)]",
};

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const { accent, setAccent } = useAccent();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Customize theme">
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        {MODES.map((m) => (
          <DropdownMenuItem
            key={m.value}
            onClick={() => setTheme(m.value)}
            className="justify-between"
          >
            <span className="flex items-center gap-2">
              <m.icon className="h-4 w-4" />
              {m.label}
            </span>
            {mounted && theme === m.value && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="flex items-center gap-2">
          <Palette className="h-3.5 w-3.5" />
          Accent color
        </DropdownMenuLabel>
        <div className="flex items-center gap-2 px-2 py-1.5">
          {ACCENTS.map((a) => (
            <button
              key={a}
              onClick={() => setAccent(a)}
              aria-label={`${a} accent`}
              className={cn(
                "relative h-6 w-6 rounded-full ring-offset-2 ring-offset-popover transition-transform hover:scale-110",
                ACCENT_SWATCH[a],
                accent === a && "ring-2 ring-ring"
              )}
            >
              {accent === a && (
                <Check className="absolute inset-0 m-auto h-3.5 w-3.5 text-white drop-shadow" />
              )}
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
