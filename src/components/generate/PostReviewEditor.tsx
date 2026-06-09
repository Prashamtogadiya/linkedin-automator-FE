"use client";

import React, { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { publishPost, schedulePost, type Post } from "@/lib/api";
import {
  Send,
  CalendarClock,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from "lucide-react";

interface PostReviewEditorProps {
  draft: Post;
  onDone: (action: "published" | "scheduled") => void;
  onDiscard: () => void;
}

function minDateTime(): string {
  return new Date(Date.now() + 60 * 1000).toISOString().slice(0, 16);
}

export default function PostReviewEditor({ draft, onDone, onDiscard }: PostReviewEditorProps) {
  const [content, setContent] = useState(draft.content);
  const [scheduleMode, setScheduleMode] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [busy, setBusy] = useState<"publish" | "schedule" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handlePublish = async () => {
    setError(null);
    setBusy("publish");
    try {
      await publishPost(draft.id, content);
      onDone("published");
    } catch (e) {
      setError(extractError(e));
    } finally {
      setBusy(null);
    }
  };

  const handleSchedule = async () => {
    if (!scheduledAt) return;
    setError(null);
    setBusy("schedule");
    try {
      await schedulePost(draft.id, new Date(scheduledAt).toISOString(), content);
      onDone("scheduled");
    } catch (e) {
      setError(extractError(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <p className="text-sm font-semibold text-white">Review & edit before publishing</p>
        </div>
        <Badge variant="DRAFT">DRAFT</Badge>
      </div>

      <div className="p-5 space-y-4">
        <div className="text-xs text-white/40 flex items-center gap-2">
          <span className="text-white/60 font-medium truncate">{draft.topic}</span>
          {draft.postType && <Badge variant="default">{draft.postType}</Badge>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
              Generated post — edit freely
            </label>
            <span className="text-[11px] text-white/30">{wordCount} words</span>
          </div>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[280px] font-normal"
            disabled={busy !== null}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/20 p-3">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-300/90">{error}</p>
          </div>
        )}

        {scheduleMode && (
          <div className="space-y-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
            <label className="text-xs font-medium text-white/50 flex items-center gap-1.5">
              <Clock className="h-3 w-3" />
              Publish at
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              min={minDateTime()}
              onChange={(e) => setScheduledAt(e.target.value)}
              disabled={busy !== null}
              className="w-full rounded-lg bg-white/5 border border-white/10 text-white/80 text-sm px-3 py-2 focus:outline-none focus:border-violet-500/50 [color-scheme:dark]"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!scheduleMode ? (
            <>
              <Button
                onClick={handlePublish}
                disabled={busy !== null || !content.trim()}
                className="gap-2"
              >
                {busy === "publish" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Publish Now
              </Button>
              <Button
                variant="secondary"
                onClick={() => setScheduleMode(true)}
                disabled={busy !== null}
                className="gap-2"
              >
                <CalendarClock className="h-4 w-4" />
                Schedule
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={handleSchedule}
                disabled={busy !== null || !scheduledAt || !content.trim()}
                className="gap-2"
              >
                {busy === "schedule" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CalendarClock className="h-4 w-4" />
                )}
                Confirm Schedule
              </Button>
              <Button
                variant="ghost"
                onClick={() => setScheduleMode(false)}
                disabled={busy !== null}
              >
                Back
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            onClick={onDiscard}
            disabled={busy !== null}
            className="gap-2 ml-auto text-white/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Discard
          </Button>
        </div>
      </div>
    </div>
  );
}

function extractError(e: unknown): string {
  if (typeof e === "object" && e !== null && "response" in e) {
    const resp = (e as { response?: { data?: { message?: string; error?: string } } }).response;
    return resp?.data?.error || resp?.data?.message || "Request failed.";
  }
  return e instanceof Error ? e.message : "Request failed.";
}
