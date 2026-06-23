"use client";

import { useState, useEffect, useCallback } from "react";
import {
  fetchHistory,
  fetchQueue,
  cancelSchedule,
  reschedulePost,
  publishPost,
  schedulePost,
  publishCarousel,
  scheduleCarousel,
  deletePost,
  updatePost,
  type Post,
} from "@/lib/api";

interface UsePostsReturn {
  posts: Post[];
  loading: boolean;
  refresh: () => Promise<void>;
  cancel: (postId: string) => Promise<void>;
  reschedule: (postId: string, scheduledAt: string) => Promise<void>;
  scheduleDraft: (postId: string, scheduledAt: string) => Promise<void>;
  publishNow: (postId: string) => Promise<void>;
  deleteDraft: (postId: string) => Promise<void>;
  editDraft: (
    postId: string,
    updates: { topic?: string; content?: string; includeImage?: boolean }
  ) => Promise<void>;
}

/**
 * Loads posts for the current user.
 * mode "all" → full history (newest first). mode "queue" → SCHEDULED only.
 */
export function usePosts(mode: "all" | "queue" = "all"): UsePostsReturn {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = mode === "queue" ? await fetchQueue() : await fetchHistory();
      setPosts(data);
    } catch (err) {
      console.error("Failed to load posts:", err);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  const cancel = useCallback(
    async (postId: string) => {
      await cancelSchedule(postId);
      await refresh();
    },
    [refresh]
  );

  const reschedule = useCallback(
    async (postId: string, scheduledAt: string) => {
      await reschedulePost(postId, scheduledAt);
      await refresh();
    },
    [refresh]
  );

  const scheduleDraft = useCallback(
    async (postId: string, scheduledAt: string) => {
      // Carousels schedule through the document endpoint (renders slides to PDF).
      const post = posts.find((p) => p.id === postId);
      if (post?.postFormat === "carousel") await scheduleCarousel(postId, scheduledAt);
      else await schedulePost(postId, scheduledAt);
      await refresh();
    },
    [posts, refresh]
  );

  const publishNow = useCallback(
    async (postId: string) => {
      // Carousels publish as a LinkedIn document, text posts as a normal share.
      const post = posts.find((p) => p.id === postId);
      if (post?.postFormat === "carousel") await publishCarousel(postId);
      else await publishPost(postId);
      await refresh();
    },
    [posts, refresh]
  );

  const deleteDraft = useCallback(
    async (postId: string) => {
      await deletePost(postId);
      await refresh();
    },
    [refresh]
  );

  const editDraft = useCallback(
    async (postId: string, updates: { topic?: string; content?: string; includeImage?: boolean }) => {
      await updatePost(postId, updates);
      await refresh();
    },
    [refresh]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { posts, loading, refresh, cancel, reschedule, scheduleDraft, publishNow, deleteDraft, editDraft };
}
