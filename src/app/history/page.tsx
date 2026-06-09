"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePosts } from "@/hooks/usePosts";
import PostTable from "@/components/posts/PostTable";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { History, Sparkles } from "lucide-react";
import type { PostStatus } from "@/lib/api";

const FILTERS: { label: string; value: PostStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Drafts", value: "DRAFT" },
  { label: "Failed", value: "FAILED" },
];

export default function HistoryPage() {
  const { posts, loading, publishNow } = usePosts("all");
  const [filter, setFilter] = useState<PostStatus | "ALL">("ALL");

  const filtered = useMemo(
    () => (filter === "ALL" ? posts : posts.filter((p) => p.status === filter)),
    [posts, filter]
  );

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="h-6 w-6 text-violet-400" />
            History
          </h1>
          <p className="text-sm text-white/40 mt-1">Every post you&apos;ve generated.</p>
        </div>
        <Link href="/generate">
          <Button variant="secondary" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Generate
          </Button>
        </Link>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs border transition-colors",
              filter === f.value
                ? "bg-violet-500/20 border-violet-500/40 text-violet-200"
                : "bg-white/5 border-white/10 text-white/50 hover:text-white/80"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
        <PostTable
          posts={filtered}
          loading={loading}
          variant="history"
          onPublishNow={publishNow}
          emptyHint="No posts in this view."
        />
      </div>
    </div>
  );
}
