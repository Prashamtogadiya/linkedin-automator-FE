"use client";

import React, { useState } from "react";
import type { Post } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import RescheduleDialog from "./RescheduleDialog";
import {
  ChevronDown,
  Clock,
  CalendarClock,
  X,
  Send,
  Inbox,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface PostTableProps {
  posts: Post[];
  loading: boolean;
  variant: "history" | "queue";
  onCancel?: (postId: string) => Promise<void>;
  onReschedule?: (postId: string, iso: string) => Promise<void>;
  onPublishNow?: (postId: string) => Promise<void>;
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
  onPublishNow,
  emptyHint,
}: PostTableProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);

  const rescheduleTarget = posts.find((p) => p.id === rescheduleId) ?? null;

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
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Loader2 className="h-8 w-8 text-violet-400 animate-spin" />
        <p className="text-sm text-white/30">Loading…</p>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/10">
          <Inbox className="h-8 w-8 text-white/20" />
        </div>
        <p className="text-sm text-white/40">{emptyHint ?? "Nothing here yet."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {posts.map((post) => {
        const isOpen = expanded === post.id;
        const busy = busyId === post.id;
        return (
          <div
            key={post.id}
            className="rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden"
          >
            <div className="flex items-center gap-3 p-3">
              <button
                onClick={() => setExpanded(isOpen ? null : post.id)}
                className="flex-1 flex items-center gap-3 text-left min-w-0"
              >
                <ChevronDown
                  className={`h-4 w-4 text-white/30 shrink-0 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
                <span className="font-medium text-white/90 truncate">{post.topic}</span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex flex-col items-end">
                  <Badge variant={badgeVariant(post.status)}>{post.status}</Badge>
                  {post.status === "SCHEDULED" && post.scheduledAt && (
                    <span className="text-[10px] text-blue-300/60 flex items-center gap-1 mt-1">
                      <Clock className="h-2.5 w-2.5" />
                      {fmt(post.scheduledAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {isOpen && (
              <div className="border-t border-white/[0.06] p-4 space-y-3">
                {post.content ? (
                  <p className="text-sm text-white/70 whitespace-pre-wrap leading-relaxed">
                    {post.content}
                  </p>
                ) : (
                  <p className="text-xs text-white/30 italic">No content.</p>
                )}

                {post.status === "FAILED" && post.errorMessage && (
                  <div className="flex items-start gap-2 rounded-lg bg-red-500/10 border border-red-500/20 p-2.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-300/80">{post.errorMessage}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs text-white/30">
                  <span>Created {fmt(post.createdAt)}</span>
                  {post.linkedinPostId && (
                    <span className="font-mono">LinkedIn: {post.linkedinPostId}</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {variant === "queue" && (
                    <>
                      {onPublishNow && (
                        <ActionBtn
                          icon={busy ? "spin" : Send}
                          label="Publish now"
                          disabled={busy}
                          onClick={() => runAction(post.id, () => onPublishNow(post.id))}
                        />
                      )}
                      {onReschedule && (
                        <ActionBtn
                          icon={CalendarClock}
                          label="Reschedule"
                          disabled={busy}
                          onClick={() => setRescheduleId(post.id)}
                        />
                      )}
                      {onCancel && (
                        <ActionBtn
                          icon={X}
                          label="Cancel"
                          danger
                          disabled={busy}
                          onClick={() => runAction(post.id, () => onCancel(post.id))}
                        />
                      )}
                    </>
                  )}

                  {variant === "history" &&
                    (post.status === "DRAFT" || post.status === "FAILED") &&
                    onPublishNow && (
                      <ActionBtn
                        icon={busy ? "spin" : Send}
                        label={post.status === "FAILED" ? "Retry publish" : "Publish now"}
                        disabled={busy}
                        onClick={() => runAction(post.id, () => onPublishNow(post.id))}
                      />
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
    </div>
  );
}

function ActionBtn({
  icon: Icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: React.ElementType | "spin";
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
        danger
          ? "border-red-500/20 text-red-400/80 hover:bg-red-500/10 hover:text-red-300"
          : "border-white/10 text-white/60 hover:bg-white/5 hover:text-white"
      }`}
    >
      {Icon === "spin" ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Icon className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}
