"use client";

import React, { useEffect, useState, useCallback } from "react";
import { fetchTrending, type TrendingTopic } from "@/lib/api";
import { TrendingUp, RefreshCw, ArrowUpRight, Loader2 } from "lucide-react";

interface TrendingTopicsProps {
  onPick: (topic: string) => void;
}

export default function TrendingTopics({ onPick }: TrendingTopicsProps) {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (force = false) => {
    try {
      force ? setRefreshing(true) : setLoading(true);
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
    <div className="rounded-2xl border border-violet-500/15 bg-gradient-to-br from-violet-500/[0.07] to-blue-500/[0.04] backdrop-blur-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20 border border-violet-500/20">
            <TrendingUp className="h-4 w-4 text-violet-300" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Trending in Software Engineering</p>
            <p className="text-xs text-white/40">AI-researched · pick one to autofill</p>
          </div>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing || loading}
          className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 justify-center text-white/30 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          Researching trends…
        </div>
      ) : topics.length === 0 ? (
        <p className="text-xs text-white/30 py-4 text-center">
          No trends available right now. Try refresh.
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {topics.map((t, i) => (
            <button
              key={i}
              onClick={() => onPick(t.title)}
              className="group text-left rounded-xl border border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06] hover:border-violet-500/30 p-3 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-white/90 leading-snug">{t.title}</p>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/20 group-hover:text-violet-300 shrink-0 mt-0.5" />
              </div>
              {t.angle && <p className="text-xs text-white/40 mt-1 leading-snug">{t.angle}</p>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
