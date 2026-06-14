"use client";

import React, { useEffect, useState, useCallback } from "react";
import { fetchTrending, type TrendingTopic } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { TrendingUp, RefreshCw, ArrowUpRight } from "lucide-react";

interface TrendingTopicsProps {
  onPick: (topic: string) => void;
}

export default function TrendingTopics({ onPick }: TrendingTopicsProps) {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    try {
      if (force) setRefreshing(true);
      else setLoading(true);
      const data = await fetchTrending(force);
      setTopics(data);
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
            <p className="text-xs text-muted-foreground">AI-researched · pick one to autofill</p>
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
