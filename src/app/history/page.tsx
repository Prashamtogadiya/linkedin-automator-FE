"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { usePosts } from "@/hooks/usePosts";
import PostTable from "@/components/posts/PostTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/layout/PageHeader";
import { History, Sparkles, RefreshCw, Loader2 } from "lucide-react";
import { getApiErrorMessage, syncAnalytics, metricsReasonMessage, type PostStatus } from "@/lib/api";

const FILTERS: { label: string; value: PostStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Drafts", value: "DRAFT" },
  { label: "Failed", value: "FAILED" },
];

export default function HistoryPage() {
  const { posts, loading, refresh, publishNow, scheduleDraft, deleteDraft, editDraft } = usePosts("all");
  const [filter, setFilter] = useState<PostStatus | "ALL">("ALL");
  const [syncing, setSyncing] = useState(false);

  const handleSyncAnalytics = async () => {
    setSyncing(true);
    try {
      const r = await syncAnalytics();
      if (r.available) {
        toast.success("Analytics synced", { description: `Updated ${r.synced} published post(s).` });
        await refresh();
      } else if (r.synced === 0) {
        toast.info("Nothing to sync", { description: "No published posts in the last 30 days." });
      } else {
        // Graceful no-cred path — tell the user exactly why + how to fix.
        toast.warning("Analytics unavailable", { description: metricsReasonMessage(r.reason) });
        await refresh();
      }
    } catch (e) {
      toast.error("Sync failed", { description: getApiErrorMessage(e) });
    } finally {
      setSyncing(false);
    }
  };

  const filtered = useMemo(
    () => (filter === "ALL" ? posts : posts.filter((p) => p.status === filter)),
    [posts, filter]
  );

  const handlePublish = async (id: string) => {
    try {
      await publishNow(id);
      toast.success("Published to LinkedIn");
    } catch (e) {
      toast.error("Publish failed", { description: getApiErrorMessage(e) });
    }
  };

  const handleSchedule = async (id: string, iso: string) => {
    try {
      await scheduleDraft(id, iso);
      toast.success("Post scheduled");
    } catch (e) {
      toast.error("Schedule failed", { description: getApiErrorMessage(e) });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDraft(id);
      toast.success("Post deleted");
    } catch (e) {
      toast.error("Delete failed", { description: getApiErrorMessage(e) });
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

  const handleToggleImage = async (id: string, includeImage: boolean) => {
    try {
      await editDraft(id, { includeImage });
      toast.success(includeImage ? "Image included" : "Image discarded");
    } catch (e) {
      toast.error("Update failed", { description: getApiErrorMessage(e) });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="History"
        description="Every post you've generated."
        icon={<History className="h-5 w-5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleSyncAnalytics} disabled={syncing}>
              {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Sync analytics
            </Button>
            <Button asChild variant="outline">
              <Link href="/generate">
                <Sparkles className="h-4 w-4" />
                Generate
              </Link>
            </Button>
          </div>
        }
      />

      <Tabs value={filter} onValueChange={(v) => setFilter(v as PostStatus | "ALL")}>
        <TabsList className="flex-wrap">
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value}>
              {f.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <PostTable
            posts={filtered}
            loading={loading}
            variant="history"
            onPublishNow={handlePublish}
            onSchedule={handleSchedule}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onToggleImage={handleToggleImage}
            emptyHint="No posts in this view."
          />
        </CardContent>
      </Card>
    </div>
  );
}
