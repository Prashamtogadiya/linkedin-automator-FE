"use client";

import React, { useState } from "react";
import {
  imageProxyUrl,
  linkedinPostUrl,
  metricsReasonMessage,
  downloadDriveImage,
  downloadCarouselPdf,
  getApiErrorMessage,
  type Post,
} from "@/lib/api";
import { toast } from "sonner";
import LinkedInPreview from "@/components/generate/LinkedInPreview";
import CarouselPreview from "@/components/generate/CarouselPreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import RescheduleDialog from "./RescheduleDialog";
import EditPostDialog from "./EditPostDialog";
import ConfirmDialog from "./ConfirmDialog";
import {
  ChevronDown,
  Clock,
  CalendarClock,
  X,
  Send,
  Inbox,
  Loader2,
  AlertTriangle,
  Trash2,
  Pencil,
  Image as ImageIcon,
  ExternalLink,
  Eye,
  GalleryHorizontalEnd,
  ThumbsUp,
  MessageCircle,
  Info,
  Download,
} from "lucide-react";

interface PostTableProps {
  posts: Post[];
  loading: boolean;
  variant: "history" | "queue";
  onCancel?: (postId: string) => Promise<void>;
  onReschedule?: (postId: string, iso: string) => Promise<void>;
  onSchedule?: (postId: string, iso: string) => Promise<void>;
  onPublishNow?: (postId: string) => Promise<void>;
  onDelete?: (postId: string) => Promise<void>;
  onEdit?: (
    postId: string,
    updates: { topic: string; content: string; includeImage?: boolean }
  ) => Promise<void>;
  onToggleImage?: (postId: string, includeImage: boolean) => Promise<void>;
  emptyHint?: string;
}

function fmt(dateString: string | null): string {
  if (!dateString) return "—";
  try {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

function badgeVariant(status: string) {
  return (["PUBLISHED", "DRAFT", "FAILED", "SCHEDULED"].includes(status)
    ? status
    : "default") as "PUBLISHED" | "DRAFT" | "FAILED" | "SCHEDULED" | "default";
}

export default function PostTable({
  posts,
  loading,
  variant,
  onCancel,
  onReschedule,
  onSchedule,
  onPublishNow,
  onDelete,
  onEdit,
  onToggleImage,
  emptyHint,
}: PostTableProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [downloadId, setDownloadId] = useState<string | null>(null);

  const handleDownload = async (post: Post) => {
    setDownloadId(post.id);
    try {
      if (post.postFormat === "carousel") {
        await downloadCarouselPdf(post.id, post.content, post.slides, post.topic || "carousel");
      } else if (post.imageGoogleDriveId) {
        await downloadDriveImage(post.imageGoogleDriveId, post.topic || "cover");
      }
      toast.success("Download started");
    } catch (e) {
      toast.error("Download failed", { description: getApiErrorMessage(e) });
    } finally {
      setDownloadId(null);
    }
  };

  const rescheduleTarget = posts.find((p) => p.id === rescheduleId) ?? null;
  const scheduleTarget = posts.find((p) => p.id === scheduleId) ?? null;
  const editTarget = posts.find((p) => p.id === editId) ?? null;
  const deleteTarget = posts.find((p) => p.id === deleteId) ?? null;

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-14">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
          <Inbox className="h-7 w-7 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">{emptyHint ?? "Nothing here yet."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {posts.map((post) => {
        const isOpen = expanded === post.id;
        const busy = busyId === post.id;
        return (
          <div key={post.id} className="overflow-hidden rounded-lg border bg-card">
            <div className="flex items-center gap-3 p-3">
              <button
                onClick={() => setExpanded(isOpen ? null : post.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                aria-expanded={isOpen}
              >
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    isOpen && "rotate-180"
                  )}
                />
                <span className="truncate font-medium text-foreground">{post.topic}</span>
              </button>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <Badge variant={badgeVariant(post.status)}>{post.status}</Badge>
                {post.status === "SCHEDULED" && post.scheduledAt && (
                  <span className="flex items-center gap-1 text-[10px] text-info">
                    <Clock className="h-2.5 w-2.5" />
                    {fmt(post.scheduledAt)}
                  </span>
                )}
              </div>
            </div>

            {isOpen && (
              <div className="space-y-3 border-t p-4">
                {post.content ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
                    {post.content}
                  </p>
                ) : (
                  <p className="text-xs italic text-muted-foreground">No content.</p>
                )}

                {/* Carousel slides (PDF document) */}
                {post.postFormat === "carousel" && post.slides.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <GalleryHorizontalEnd className="h-3.5 w-3.5 text-primary" />
                      Carousel · {post.slides.length} slides (PDF document)
                    </span>
                    <CarouselPreview
                      slides={post.slides}
                      colorTheme={post.colorTheme}
                      brandHandle={post.brandHandle}
                    />
                  </div>
                )}

                {/* LinkedIn feed preview for text posts */}
                {post.postFormat !== "carousel" && post.content && (
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewId(previewId === post.id ? null : post.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {previewId === post.id ? "Hide LinkedIn preview" : "LinkedIn preview"}
                    </Button>
                    {previewId === post.id && (
                      <LinkedInPreview
                        content={post.content}
                        hashtags={post.hashtags}
                        imageUrl={
                          post.imageGoogleDriveId && post.includeImage
                            ? imageProxyUrl(post.imageGoogleDriveId)
                            : null
                        }
                      />
                    )}
                  </div>
                )}

                {post.imageGoogleDriveId && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {post.includeImage ? "Image attached" : "Image discarded — won't publish"}
                      </span>
                      {onToggleImage && post.status !== "PUBLISHED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            runAction(post.id, () => onToggleImage(post.id, !post.includeImage))
                          }
                        >
                          {post.includeImage ? (
                            <>
                              <X className="h-3.5 w-3.5" />
                              Discard image
                            </>
                          ) : (
                            <>
                              <ImageIcon className="h-3.5 w-3.5" />
                              Include image
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageProxyUrl(post.imageGoogleDriveId)}
                      alt="Post cover"
                      className={cn(
                        "mx-auto rounded-md object-contain",
                        !post.includeImage && "opacity-40 grayscale"
                      )}
                      style={{ maxHeight: 320 }}
                    />
                  </div>
                )}

                {post.hashtags && post.hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {post.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {post.status === "FAILED" && post.errorMessage && (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-2.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                    <p className="text-xs text-destructive">{post.errorMessage}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>Created {fmt(post.createdAt)}</span>
                </div>

                {/* F1 — engagement metrics (counts only; impressions live on LinkedIn). */}
                {post.status === "PUBLISHED" && (
                  <div className="rounded-lg border bg-muted/30 p-2.5">
                    {post.metrics?.available ? (
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <ThumbsUp className="h-3.5 w-3.5 text-primary" />
                          {post.metrics.likes} likes
                        </span>
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <MessageCircle className="h-3.5 w-3.5 text-primary" />
                          {post.metrics.comments} comments
                        </span>
                        <span className="text-muted-foreground">
                          Impressions only on LinkedIn (API doesn&apos;t expose them).
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{metricsReasonMessage(post.metrics?.reason)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* View published post on LinkedIn (native likes/comments/impressions live there) */}
                {post.status === "PUBLISHED" && post.linkedinPostId && (
                  <Button asChild variant="outline" size="sm" className="w-fit">
                    <a
                      href={linkedinPostUrl(post.linkedinPostId)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View on LinkedIn
                    </a>
                  </Button>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {/* Download — carousel PDF or cover image (any view). */}
                  {(post.postFormat === "carousel" || post.imageGoogleDriveId) && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={downloadId === post.id}
                      onClick={() => handleDownload(post)}
                    >
                      {downloadId === post.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      {post.postFormat === "carousel" ? "Download PDF" : "Download image"}
                    </Button>
                  )}

                  {/* Edit a scheduled post from the queue (not published). */}
                  {variant === "queue" && post.status === "SCHEDULED" && onEdit && (
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => setEditId(post.id)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  )}

                  {variant === "queue" && (
                    <>
                      {onPublishNow && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => runAction(post.id, () => onPublishNow(post.id))}
                        >
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          Publish now
                        </Button>
                      )}
                      {onReschedule && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setRescheduleId(post.id)}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                      )}
                      {onCancel && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => runAction(post.id, () => onCancel(post.id))}
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      )}
                    </>
                  )}

                  {variant === "history" && (
                    <>
                      {(post.status === "DRAFT" || post.status === "FAILED") && onPublishNow && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => runAction(post.id, () => onPublishNow(post.id))}
                        >
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          {post.status === "FAILED" ? "Retry publish" : "Publish now"}
                        </Button>
                      )}
                      {post.status === "DRAFT" && onSchedule && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setScheduleId(post.id)}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Schedule
                        </Button>
                      )}
                      {(post.status === "DRAFT" || post.status === "FAILED") && onEdit && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setEditId(post.id)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      )}
                      {(post.status === "DRAFT" || post.status === "FAILED") && onDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setDeleteId(post.id)}
                        >
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Delete
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {rescheduleTarget && onReschedule && (
        <RescheduleDialog
          current={rescheduleTarget.scheduledAt}
          onConfirm={(iso) => onReschedule(rescheduleTarget.id, iso)}
          onClose={() => setRescheduleId(null)}
        />
      )}

      {scheduleTarget && onSchedule && (
        <RescheduleDialog
          current={null}
          title="Schedule post"
          description="Pick a date and time to publish this draft."
          onConfirm={(iso) => onSchedule(scheduleTarget.id, iso)}
          onClose={() => setScheduleId(null)}
        />
      )}

      {editTarget && onEdit && (
        <EditPostDialog
          post={editTarget}
          onConfirm={(updates) => onEdit(editTarget.id, updates)}
          onClose={() => setEditId(null)}
        />
      )}

      {deleteTarget && onDelete && (
        <ConfirmDialog
          title="Delete this post?"
          description={`"${deleteTarget.topic}" will be permanently deleted. This cannot be undone.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => onDelete(deleteTarget.id)}
          onClose={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
