"use client";

import React from "react";
import Link from "next/link";
import { usePosts } from "@/hooks/usePosts";
import PostTable from "@/components/posts/PostTable";
import { Button } from "@/components/ui/button";
import { CalendarClock, Sparkles } from "lucide-react";

export default function QueuePage() {
  const { posts, loading, cancel, reschedule, publishNow } = usePosts("queue");

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarClock className="h-6 w-6 text-blue-400" />
            Scheduled Queue
          </h1>
          <p className="text-sm text-white/40 mt-1">
            Posts waiting to publish. Reschedule, publish early, or cancel.
          </p>
        </div>
        <Link href="/generate">
          <Button variant="secondary" className="gap-2">
            <Sparkles className="h-4 w-4" />
            Generate
          </Button>
        </Link>
      </header>

      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
        <PostTable
          posts={posts}
          loading={loading}
          variant="queue"
          onCancel={cancel}
          onReschedule={reschedule}
          onPublishNow={publishNow}
          emptyHint="No scheduled posts. Schedule one from the Generate page."
        />
      </div>
    </div>
  );
}
