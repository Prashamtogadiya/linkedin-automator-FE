"use client";

import React from "react";
import Link from "next/link";
import { usePosts } from "@/hooks/usePosts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  LayoutDashboard,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PostStatus } from "@/lib/api";

export default function DashboardPage() {
  const { posts, loading } = usePosts("all");

  const count = (s: PostStatus) => posts.filter((p) => p.status === s).length;

  const stats = [
    { label: "Total posts", value: posts.length, icon: FileText, tone: "text-foreground", bg: "bg-muted" },
    { label: "Published", value: count("PUBLISHED"), icon: CheckCircle2, tone: "text-success", bg: "bg-success/10" },
    { label: "Scheduled", value: count("SCHEDULED"), icon: CalendarClock, tone: "text-info", bg: "bg-info/10" },
    { label: "Failed", value: count("FAILED"), icon: AlertTriangle, tone: "text-destructive", bg: "bg-destructive/10" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your content pipeline at a glance."
        icon={<LayoutDashboard className="h-5 w-5" />}
        actions={
          <Button asChild>
            <Link href="/generate">
              <Sparkles className="h-4 w-4" />
              Generate
            </Link>
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <div className={cn("mb-3 flex h-9 w-9 items-center justify-center rounded-lg", s.bg)}>
                <s.icon className={cn("h-5 w-5", s.tone)} />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className={cn("text-3xl font-semibold tracking-tight", s.tone)}>{s.value}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

    </div>
  );
}
