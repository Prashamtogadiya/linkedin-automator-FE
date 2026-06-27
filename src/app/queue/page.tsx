"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { usePosts } from "@/hooks/usePosts";
import PostTable from "@/components/posts/PostTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/PageHeader";
import { getApiErrorMessage } from "@/lib/api";
import { CalendarClock, Sparkles } from "lucide-react";

export default function QueuePage() {
  const { posts, loading, cancel, reschedule, publishNow, editDraft } = usePosts("queue");

  const handleToggleImage = async (id: string, includeImage: boolean) => {
    try {
      await editDraft(id, { includeImage });
      toast.success(includeImage ? "Image included" : "Image discarded");
    } catch (e) {
      toast.error("Update failed", { description: getApiErrorMessage(e) });
    }
  };

  const handleEdit = async (
    id: string,
    updates: { topic: string; content: string; includeImage?: boolean }
  ) => {
    try {
      await editDraft(id, updates);
      toast.success("Post updated");
    } catch (e) {
      toast.error("Update failed", { description: getApiErrorMessage(e) });
      throw e;
    }
  };

  function withToast<A extends unknown[]>(
    fn: (...args: A) => Promise<void>,
    success: string
  ) {
    return async (...args: A) => {
      try {
        await fn(...args);
        toast.success(success);
      } catch (e) {
        toast.error("Action failed", { description: getApiErrorMessage(e) });
      }
    };
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scheduled queue"
        description="Posts waiting to publish. Reschedule, publish early, or cancel."
        icon={<CalendarClock className="h-5 w-5" />}
        actions={
          <Button asChild variant="outline">
            <Link href="/generate">
              <Sparkles className="h-4 w-4" />
              Generate
            </Link>
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          <PostTable
            posts={posts}
            loading={loading}
            variant="queue"
            onCancel={withToast(cancel, "Schedule cancelled")}
            onReschedule={withToast(reschedule, "Post rescheduled")}
            onPublishNow={withToast(publishNow, "Published to LinkedIn")}
            onEdit={handleEdit}
            onToggleImage={handleToggleImage}
            emptyHint="No scheduled posts. Schedule one from the Generate page."
          />
        </CardContent>
      </Card>
    </div>
  );
}
