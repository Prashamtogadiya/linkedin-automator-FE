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
import { History, Sparkles } from "lucide-react";
import { getApiErrorMessage, type PostStatus } from "@/lib/api";

const FILTERS: { label: string; value: PostStatus | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Published", value: "PUBLISHED" },
  { label: "Scheduled", value: "SCHEDULED" },
  { label: "Drafts", value: "DRAFT" },
  { label: "Failed", value: "FAILED" },
];

export default function HistoryPage() {
  const { posts, loading, publishNow, scheduleDraft, deleteDraft, editDraft } = usePosts("all");
  const [filter, setFilter] = useState<PostStatus | "ALL">("ALL");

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
          <Button asChild variant="outline">
            <Link href="/generate">
              <Sparkles className="h-4 w-4" />
              Generate
            </Link>
          </Button>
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
