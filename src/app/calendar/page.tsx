"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { usePosts } from "@/hooks/usePosts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import RescheduleDialog from "@/components/posts/RescheduleDialog";
import { linkedinPostUrl, fetchBestTimes, type BestTimes, type Post } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Clock,
  TrendingUp,
} from "lucide-react";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ymd(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Date a post belongs to on the calendar. */
function postDate(p: Post): Date | null {
  if (p.status === "SCHEDULED" && p.scheduledAt) return new Date(p.scheduledAt);
  // Use publishedAt (stable), NOT updatedAt — the analytics sync bumps updatedAt,
  // which would otherwise drag every published post onto today's date.
  if (p.status === "PUBLISHED") return new Date(p.publishedAt || p.createdAt);
  return null; // drafts/failed aren't placed on the calendar
}

const STATUS_DOT: Record<string, string> = {
  SCHEDULED: "bg-info",
  PUBLISHED: "bg-success",
  FAILED: "bg-destructive",
  DRAFT: "bg-muted-foreground",
};

export default function CalendarPage() {
  const { posts, loading, reschedule } = usePosts("all");
  const [cursor, setCursor] = React.useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selected, setSelected] = React.useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = React.useState<string | null>(null);
  // Drag-to-reschedule state: which post is being dragged + which day is hovered.
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = React.useState<string | null>(null);
  const [bestTimes, setBestTimes] = React.useState<BestTimes | null>(null);

  React.useEffect(() => {
    fetchBestTimes().then(setBestTimes).catch(() => {});
  }, []);

  const rescheduleTarget = posts.find((p) => p.id === rescheduleId) ?? null;

  // Drop a scheduled post onto a day: keep its original time-of-day, move the date.
  const handleDropOnDay = async (day: Date) => {
    const id = draggingId;
    setDraggingId(null);
    setDragOverKey(null);
    if (!id) return;
    const post = posts.find((p) => p.id === id);
    if (!post || post.status !== "SCHEDULED" || !post.scheduledAt) return;

    const orig = new Date(post.scheduledAt);
    const next = new Date(day.getFullYear(), day.getMonth(), day.getDate(), orig.getHours(), orig.getMinutes());
    if (ymd(next) === ymd(orig)) return; // dropped on the same day — no-op
    if (next.getTime() <= Date.now()) {
      toast.error("Can't schedule in the past", { description: "Pick a future day." });
      return;
    }
    try {
      await reschedule(id, next.toISOString());
      toast.success("Rescheduled", {
        description: next.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
      });
    } catch {
      toast.error("Reschedule failed");
    }
  };

  // Bucket posts by day key.
  const byDay = React.useMemo(() => {
    const map = new Map<string, Post[]>();
    for (const p of posts) {
      const d = postDate(p);
      if (!d) continue;
      const key = ymd(d);
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return map;
  }, [posts]);

  // Build the month grid (Monday-first).
  const cells = React.useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const lead = (first.getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: (Date | null)[] = [];
    for (let i = 0; i < lead; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(new Date(year, month, d));
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [cursor]);

  const today = new Date();
  const isToday = (d: Date) => ymd(d) === ymd(today);
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const selectedPosts = selected ? byDay.get(selected) ?? [] : [];

  const move = (delta: number) =>
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content calendar"
        description="See your scheduled and published posts across the month. Drag a scheduled post to another day to reschedule it."
        icon={<CalendarDays className="h-5 w-5" />}
        actions={
          <Button asChild>
            <Link href="/generate">
              <Sparkles className="h-4 w-4" />
              Generate
            </Link>
          </Button>
        }
      />

      {bestTimes && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <TrendingUp className="h-4 w-4 text-primary" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Best time to post</p>
              <p className="text-xs text-muted-foreground">
                {bestTimes.suggestion}
                {bestTimes.source === "heuristic" && " Personalises once your posts gather engagement."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 sm:p-5">
          {/* Toolbar */}
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => move(-1)} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => move(1)} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
              >
                Today
              </Button>
            </div>
            <h2 className="text-base font-semibold text-foreground">{monthLabel}</h2>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-info" /> Scheduled</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" /> Published</span>
            </div>
          </div>

          {/* Weekday header */}
          <div className="mb-1 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="px-1 py-1 text-center text-[11px] font-medium text-muted-foreground">
                {w}
              </div>
            ))}
          </div>

          {/* Grid */}
          {loading ? (
            <Skeleton className="h-[420px] w-full" />
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                if (!d) return <div key={i} className="min-h-[84px] rounded-md bg-muted/20" />;
                const key = ymd(d);
                const dayPosts = byDay.get(key) ?? [];
                const isDropTarget = dragOverKey === key && draggingId !== null;
                return (
                  <button
                    key={i}
                    onClick={() => setSelected(key)}
                    onDragOver={(e) => {
                      // Allow dropping only while a post is being dragged.
                      if (!draggingId) return;
                      e.preventDefault();
                      if (dragOverKey !== key) setDragOverKey(key);
                    }}
                    onDragLeave={() => setDragOverKey((k) => (k === key ? null : k))}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleDropOnDay(d);
                    }}
                    className={cn(
                      "min-h-[84px] rounded-md border p-1.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/50",
                      isToday(d) ? "border-primary/60 bg-primary/5" : "border-border",
                      selected === key && "ring-2 ring-ring",
                      isDropTarget && "border-primary bg-primary/10 ring-2 ring-primary"
                    )}
                  >
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isToday(d) ? "text-primary" : "text-foreground"
                      )}
                    >
                      {d.getDate()}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayPosts.slice(0, 3).map((p) => {
                        const draggable = p.status === "SCHEDULED";
                        return (
                          <div
                            key={p.id}
                            draggable={draggable}
                            onDragStart={(e) => {
                              if (!draggable) return;
                              setDraggingId(p.id);
                              e.dataTransfer.effectAllowed = "move";
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverKey(null);
                            }}
                            title={draggable ? "Drag to another day to reschedule" : undefined}
                            className={cn(
                              "flex items-center gap-1 truncate rounded bg-muted/60 px-1 py-0.5 text-[10px] text-foreground",
                              draggable && "cursor-grab active:cursor-grabbing hover:bg-muted",
                              draggingId === p.id && "opacity-50"
                            )}
                          >
                            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[p.status])} />
                            <span className="truncate">{p.topic}</span>
                          </div>
                        );
                      })}
                      {dayPosts.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">+{dayPosts.length - 3} more</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Selected day detail */}
      {selected && selectedPosts.length > 0 && (
        <Card>
          <CardContent className="space-y-3 p-5">
            <h3 className="text-sm font-semibold text-foreground">
              {(() => {
                const [y, m, dd] = selected.split("-").map(Number);
                return new Date(y, m, dd).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                });
              })()}
            </h3>
            {selectedPosts.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2 w-2 rounded-full", STATUS_DOT[p.status])} />
                    <span className="truncate text-sm font-medium text-foreground">{p.topic}</span>
                  </div>
                  {p.status === "SCHEDULED" && p.scheduledAt && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(p.scheduledAt).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  {p.status === "SCHEDULED" && (
                    <Button variant="outline" size="sm" onClick={() => setRescheduleId(p.id)}>
                      Reschedule
                    </Button>
                  )}
                  {p.status === "PUBLISHED" && p.linkedinPostId && (
                    <Button asChild variant="outline" size="sm">
                      <a href={linkedinPostUrl(p.linkedinPostId)} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {rescheduleTarget && (
        <RescheduleDialog
          current={rescheduleTarget.scheduledAt}
          onConfirm={(iso) => reschedule(rescheduleTarget.id, iso)}
          onClose={() => setRescheduleId(null)}
        />
      )}
    </div>
  );
}
