"use client";

import React from "react";
import Link from "next/link";
import { usePosts } from "@/hooks/usePosts";
import { Button } from "@/components/ui/button";
import PostTable from "@/components/posts/PostTable";
import {
  LayoutDashboard,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  FileText,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";

export default function DashboardPage() {
  const { posts, loading, publishNow } = usePosts("all");

  const count = (s: string) => posts.filter((p) => p.status === s).length;
  const recent = posts.slice(0, 5);

  const stats = [
    { label: "Total", value: posts.length, icon: FileText, color: "text-white" },
    { label: "Published", value: count("PUBLISHED"), icon: CheckCircle2, color: "text-emerald-400" },
    { label: "Scheduled", value: count("SCHEDULED"), icon: CalendarClock, color: "text-blue-400" },
    { label: "Failed", value: count("FAILED"), icon: AlertTriangle, color: "text-red-400" },
  ];

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-violet-400" />
            Dashboard
          </h1>
          <p className="text-sm text-white/40 mt-1">Your content pipeline at a glance.</p>
        </div>
        <Link href="/generate">
          <Button className="gap-2">
            <Sparkles className="h-4 w-4" />
            Generate
          </Button>
        </Link>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5"
          >
            <div className="flex items-center justify-between mb-2">
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-white/30 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Recent activity</h2>
          <Link
            href="/history"
            className="text-xs text-violet-300/70 hover:text-violet-300 flex items-center gap-1"
          >
            View all
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <PostTable
          posts={recent}
          loading={loading}
          variant="history"
          onPublishNow={publishNow}
          emptyHint="No posts yet — generate your first one."
        />
      </div>
    </div>
  );
}
