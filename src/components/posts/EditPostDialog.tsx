"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Pencil } from "lucide-react";
import type { Post } from "@/lib/api";

interface EditPostDialogProps {
  post: Post;
  onConfirm: (updates: { topic: string; content: string }) => Promise<void>;
  onClose: () => void;
}

export default function EditPostDialog({ post, onConfirm, onClose }: EditPostDialogProps) {
  const [topic, setTopic] = useState(post.topic);
  const [content, setContent] = useState(post.content);
  const [busy, setBusy] = useState(false);

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const dirty = topic !== post.topic || content !== post.content;

  const save = async () => {
    if (!content.trim() || busy) return;
    setBusy(true);
    try {
      await onConfirm({ topic: topic.trim(), content });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-4 w-4" />
            Edit post
          </DialogTitle>
          <DialogDescription>
            Update the topic and content of this draft. Changes are saved without publishing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-topic">Topic</Label>
            <Input
              id="edit-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={busy}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-content">Content</Label>
              <span className="text-xs text-muted-foreground">{wordCount} words</span>
            </div>
            <Textarea
              id="edit-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[280px]"
              disabled={busy}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy || !content.trim() || !dirty}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
