"use client";

import React from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/useAuth";
import { useAccent, ACCENTS, type Accent } from "@/components/theme/theme-provider";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Check,
  Link2,
  CheckCircle2,
  LogOut,
} from "lucide-react";

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const ACCENT_SWATCH: Record<Accent, string> = {
  purple: "bg-[hsl(262_83%_58%)]",
  blue: "bg-[hsl(217_91%_55%)]",
  green: "bg-[hsl(142_71%_41%)]",
  orange: "bg-[hsl(25_95%_53%)]",
  yellow: "bg-[hsl(45_93%_47%)]",
};

function initials(name?: string): string {
  if (!name) return "U";
  return name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
}

export default function SettingsPage() {
  const { user, logout, linkLinkedIn } = useAuth();
  const { theme, setTheme } = useTheme();
  const { accent, setAccent } = useAccent();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account, LinkedIn connection, and appearance."
        icon={<Settings className="h-5 w-5" />}
      />

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
          <CardDescription>Your profile details.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="text-base">{initials(user?.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="font-medium text-foreground">{user?.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <Separator />
          <Button variant="outline" onClick={logout} className="text-destructive hover:text-destructive">
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </CardContent>
      </Card>

      {/* LinkedIn */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">LinkedIn connection</CardTitle>
          <CardDescription>
            Link your LinkedIn account to publish and schedule posts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user?.hasLinkedIn ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/20 bg-success/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div>
                  <p className="text-sm font-medium text-success">Connected</p>
                  <p className="text-xs text-success/70">ID: {user.linkedinUserId}</p>
                </div>
              </div>
              <Badge variant="PUBLISHED">Active</Badge>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">No LinkedIn account linked yet.</p>
              <Button onClick={linkLinkedIn}>
                <Link2 className="h-4 w-4" />
                Connect LinkedIn
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Choose a theme mode and accent color.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Theme mode</Label>
            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              {MODES.map((m) => {
                const active = mounted && theme === m.value;
                return (
                  <button
                    key={m.value}
                    onClick={() => setTheme(m.value)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-lg border p-4 text-sm font-medium transition-colors",
                      active
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <m.icon className="h-5 w-5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Accent color</Label>
            <div className="flex flex-wrap gap-3">
              {ACCENTS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAccent(a)}
                  aria-label={`${a} accent`}
                  className={cn(
                    "relative flex h-11 w-11 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-105",
                    ACCENT_SWATCH[a],
                    accent === a && "ring-2 ring-ring"
                  )}
                >
                  {accent === a && <Check className="h-5 w-5 text-white drop-shadow" />}
                </button>
              ))}
            </div>
            <p className="text-xs capitalize text-muted-foreground">Selected: {accent}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
