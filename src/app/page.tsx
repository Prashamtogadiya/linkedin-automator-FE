"use client";

import React from "react";
import Link from "next/link";
import { usePosts } from "@/hooks/usePosts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { BarChart, HBarList, Ring } from "@/components/dashboard/Charts";
import { computeAnalytics } from "@/lib/analytics";
import {
  LayoutDashboard,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  FileText,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  CalendarDays,
  Hash,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const money = (n: number) =>
  n >= 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(n < 0.01 ? 4 : 3)}`;

export default function DashboardPage() {
  const { posts, loading } = usePosts("all");
  const a = React.useMemo(() => computeAnalytics(posts), [posts]);

  const stats = [
    { label: "Total posts", value: a.total, icon: FileText, tone: "text-foreground", bg: "bg-muted" },
    { label: "Published", value: a.published, icon: CheckCircle2, tone: "text-success", bg: "bg-success/10" },
    { label: "Scheduled", value: a.scheduled, icon: CalendarClock, tone: "text-info", bg: "bg-info/10" },
    { label: "Failed", value: a.failed, icon: AlertTriangle, tone: "text-destructive", bg: "bg-destructive/10" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your content pipeline and performance at a glance."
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

      {/* Stat cards */}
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

      {/* Activity + success */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Activity — last 8 weeks
            </CardTitle>
            <CardDescription>Bars = posts created · filled = published.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-[140px] w-full" />
            ) : (
              <BarChart
                data={a.weeks.map((w) => ({ label: w.label, value: w.total, sub: w.published }))}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Publish success
            </CardTitle>
            <CardDescription>Published vs. failed attempts.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            {loading ? (
              <Skeleton className="h-24 w-24 rounded-full" />
            ) : (
              <>
                <Ring value={a.successRate} label="success" />
                <p className="text-center text-xs text-muted-foreground">
                  {a.published} published · {a.failed} failed
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cost + cadence */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <DollarSign className="h-4 w-4 text-primary" />
              AI spend
            </CardTitle>
            <CardDescription>Anthropic credit attributed to your posts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-lg font-semibold text-foreground">{money(a.totalCostUsd)}</p>
                <p className="text-[11px] text-muted-foreground">All time</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{money(a.costThisMonthUsd)}</p>
                <p className="text-[11px] text-muted-foreground">This month</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{money(a.avgCostPerPostUsd)}</p>
                <p className="text-[11px] text-muted-foreground">Avg / post</p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Free (Groq) posts cost $0 — only Claude generations draw credit.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4 text-primary" />
              Best day to publish
            </CardTitle>
            <CardDescription>Where your published posts land.</CardDescription>
          </CardHeader>
          <CardContent>
            {a.bestWeekday && a.published > 0 && (
              <p className="mb-2 text-sm">
                Most posts go out on{" "}
                <span className="font-semibold text-primary">{a.bestWeekday.label}</span>.
              </p>
            )}
            <HBarList
              data={a.weekdays.map((w) => ({ label: w.label, value: w.published }))}
              emptyHint="Publish posts to see your cadence."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Hash className="h-4 w-4 text-primary" />
              Top topics
            </CardTitle>
            <CardDescription>Your most-used subjects.</CardDescription>
          </CardHeader>
          <CardContent>
            <HBarList
              data={a.topTopics.map((t) => ({ label: t.topic, value: t.count, hint: `${t.count}×` }))}
              emptyHint="No posts yet."
            />
          </CardContent>
        </Card>
      </div>

      {/* Footer mini-metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-xl font-semibold text-foreground">{a.postsLast30}</p>
              <p className="text-xs text-muted-foreground">Posts · 30 days</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-xl font-semibold text-foreground">{a.drafts}</p>
              <p className="text-xs text-muted-foreground">Drafts waiting</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-xl font-semibold text-foreground">{a.withImage}</p>
              <p className="text-xs text-muted-foreground">With image</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CalendarClock className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-xl font-semibold text-foreground">{a.scheduled}</p>
              <p className="text-xs text-muted-foreground">In queue</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
