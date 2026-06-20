"use client";

import React, { useEffect, useState, useCallback } from "react";
import { fetchTrending, type TrendingTopic, type TrendingSource } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { TrendingUp, RefreshCw, ArrowUpRight } from "lucide-react";

interface TrendingTopicsProps {
  onPick: (topic: string) => void;
}

function relativeTime(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function TrendingTopics({ onPick }: TrendingTopicsProps) {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [source, setSource] = useState<TrendingSource>("live");
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    try {
      if (force) setRefreshing(true);
      else setLoading(true);
      const data = await fetchTrending(force);
      setTopics(data.topics);
      setSource(data.source);
      setFetchedAt(data.fetchedAt);
    } catch (err) {
      console.error("Failed to load trending:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Trending in software engineering</p>
            {source === "fallback" ? (
              <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-500">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Evergreen fallback — couldn&apos;t fetch live topics
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                AI-researched{fetchedAt ? ` · updated ${relativeTime(fetchedAt)}` : ""}
              </p>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => load(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[68px] w-full rounded-lg" />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            No trends available right now. Try refresh.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {topics.map((t, i) => (
              <button
                key={i}
                onClick={() => onPick(t.title)}
                className="group rounded-lg border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-snug text-foreground">{t.title}</p>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                </div>
                {t.angle && (
                  <p className="mt-1 text-xs leading-snug text-muted-foreground">{t.angle}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
