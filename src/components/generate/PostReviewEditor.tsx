"use client";

import React, { useState, useRef } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  publishPost,
  schedulePost,
  regenerateImage,
  uploadPostImage,
  imageProxyUrl,
  getApiErrorMessage,
  getAiProvider,
  isGradientTheme,
  type Post,
  type ColorTheme,
  type GradientPreset,
  COLOR_THEME_OPTIONS,
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_HINT,
} from "@/lib/api";
import { GradientPicker } from "@/components/generate/GradientPicker";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import LinkedInPreview from "./LinkedInPreview";
import AiTextTools from "./AiTextTools";
import {
  Send,
  CalendarClock,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Hash,
  Image as ImageIcon,
  RefreshCw,
  Upload,
  Eye,
  EyeOff,
} from "lucide-react";

interface PostReviewEditorProps {
  draft: Post;
  onDone: (action: "published" | "scheduled") => void;
  onDiscard: () => void;
}

function buildFinalContent(content: string, hashtagsText: string): string {
  const tags = hashtagsText.trim();
  return tags ? `${content}\n\n${tags}` : content;
}

export default function PostReviewEditor({ draft, onDone, onDiscard }: PostReviewEditorProps) {
  const [content, setContent] = useState(draft.content);
  const [hashtagsText, setHashtagsText] = useState(
    draft.hashtags && draft.hashtags.length > 0 ? draft.hashtags.join(" ") : ""
  );
  const [scheduleMode, setScheduleMode] = useState(false);
  const [scheduledAt, setScheduledAt] = useState<Date | null>(null);
  const [busy, setBusy] = useState<"publish" | "schedule" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(
    draft.imageGoogleDriveId ? imageProxyUrl(draft.imageGoogleDriveId) : null
  );
  const [includeImage, setIncludeImage] = useState(draft.includeImage);
  const [imageRegenerating, setImageRegenerating] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<ColorTheme>(draft.colorTheme ?? "dark_tech");
  const [gradientPreset, setGradientPreset] = useState<GradientPreset>(draft.gradientPreset ?? "indigo");
  const [brandHandle, setBrandHandle] = useState(draft.brandHandle ?? "");
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const imageBusy = imageRegenerating || imageUploading;

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const previewTags = hashtagsText.trim()
    ? hashtagsText.trim().split(/\s+/).map((t) => (t.startsWith("#") ? t : `#${t}`))
    : [];

  const handlePublish = async () => {
    setError(null);
    setBusy("publish");
    try {
      await publishPost(draft.id, buildFinalContent(content, hashtagsText), imageUrl ? includeImage : false);
      onDone("published");
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleSchedule = async () => {
    if (!scheduledAt) return;
    setError(null);
    setBusy("schedule");
    try {
      await schedulePost(draft.id, scheduledAt.toISOString(), buildFinalContent(content, hashtagsText));
      onDone("scheduled");
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleRegenerateImage = async () => {
    setImageRegenerating(true);
    setShowThemePicker(false);
    setError(null);
    try {
      const result = await regenerateImage(
        draft.id,
        selectedTheme,
        brandHandle.trim() || null,
        getAiProvider(),
        isGradientTheme(selectedTheme) ? gradientPreset : undefined
      );
      setImageUrl(imageProxyUrl(result.imageGoogleDriveId));
      setIncludeImage(true);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setImageRegenerating(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // let the user re-pick the same file later
    if (!file) return;
    setImageUploading(true);
    setShowThemePicker(false);
    setError(null);
    try {
      const result = await uploadPostImage(draft.id, file);
      setImageUrl(imageProxyUrl(result.imageGoogleDriveId));
      setIncludeImage(true);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setImageUploading(false);
    }
  };

  return (
    <div className={cn("grid gap-6", showPreview && "xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)]")}>
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b py-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-success" />
          <p className="text-sm font-semibold text-foreground">Review &amp; edit before publishing</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowPreview((v) => !v)}
            className="text-muted-foreground"
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPreview ? "Hide preview" : "Show preview"}
          </Button>
          <Badge variant="DRAFT">DRAFT</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <div className="flex items-center gap-2 text-sm">
          <span className="truncate font-medium text-foreground">{draft.topic}</span>
          {draft.postType && <Badge variant="primary">{draft.postType}</Badge>}
        </div>

        <Separator />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="content">Generated post — edit freely</Label>
            <span className="text-xs text-muted-foreground">{wordCount} words</span>
          </div>
          <AiTextTools
            value={content}
            onChange={setContent}
            topic={draft.topic}
            textareaRef={contentRef}
            disabled={busy !== null}
          />
          <Textarea
            id="content"
            ref={contentRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[280px]"
            disabled={busy !== null}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="hashtags" className="flex items-center gap-1.5">
            <Hash className="h-3.5 w-3.5" />
            Hashtags — edit freely
          </Label>
          <Input
            id="hashtags"
            value={hashtagsText}
            onChange={(e) => setHashtagsText(e.target.value)}
            placeholder="#softwaredevelopment #programming #typescript"
            disabled={busy !== null}
          />
          {hashtagsText.trim() && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {hashtagsText.trim().split(/\s+/).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                >
                  {tag.startsWith("#") ? tag : `#${tag}`}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Image section — preview, include/discard toggle, regenerate */}
        <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
          <div className="flex items-center justify-between">
            <Label className="flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" />
              Cover image
            </Label>
            <div className="flex items-center gap-2">
              {imageUrl && (
                <div className="mr-1 flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Include</span>
                  <Switch
                    checked={includeImage}
                    onCheckedChange={setIncludeImage}
                    disabled={busy !== null || imageBusy}
                  />
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept={IMAGE_UPLOAD_ACCEPT}
                onChange={handleUploadImage}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy !== null || imageBusy}
              >
                {imageUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowThemePicker((p) => !p)}
                disabled={busy !== null || imageBusy}
              >
                {imageRegenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {imageUrl ? "Regenerate" : "Generate image"}
              </Button>
            </div>
          </div>

          {/* Theme picker + confirm — shown when regenerate button clicked */}
          {showThemePicker && (
            <div className="space-y-2 rounded-md border bg-background p-3">
              <p className="text-xs font-medium text-foreground">Pick color theme</p>
              <div className="flex flex-wrap gap-2">
                {COLOR_THEME_OPTIONS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSelectedTheme(t.key)}
                    aria-pressed={selectedTheme === t.key}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      selectedTheme === t.key
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <span
                      className="inline-block h-3 w-3 rounded-full border border-black/10 flex-shrink-0"
                      style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }}
                    />
                    {t.name}
                  </button>
                ))}
              </div>
              {isGradientTheme(selectedTheme) && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-medium text-foreground">Gradient color</p>
                  <GradientPicker value={gradientPreset} onChange={setGradientPreset} />
                </div>
              )}
              <div className="space-y-1 pt-1">
                <Label className="text-xs">
                  Corner handle <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  placeholder="e.g. @yourname"
                  value={brandHandle}
                  onChange={(e) => setBrandHandle(e.target.value.slice(0, 50))}
                  className="h-7 text-xs"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <Button size="sm" onClick={handleRegenerateImage} disabled={imageRegenerating}>
                  {imageRegenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Confirm &amp; generate
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowThemePicker(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {imageUrl ? (
            <div className={`overflow-hidden rounded-md transition-opacity ${!includeImage ? "opacity-40" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Generated cover image"
                className="mx-auto object-contain"
                style={{ maxHeight: 480 }}
              />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No image yet. Generate one with AI, or{" "}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy !== null || imageBusy}
                className="font-medium text-primary underline-offset-2 hover:underline disabled:opacity-50"
              >
                upload your own
              </button>{" "}
              <span className="text-muted-foreground/80">({IMAGE_UPLOAD_HINT}).</span>
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <p className="text-xs text-destructive">{error}</p>
          </div>
        )}

        {scheduleMode && (
          <div className="space-y-1.5 rounded-lg border bg-muted/40 p-3">
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Publish at
            </Label>
            <DateTimePicker
              value={scheduledAt}
              onChange={setScheduledAt}
              minDate={new Date(Date.now() + 60 * 1000)}
              disabled={busy !== null}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!scheduleMode ? (
            <>
              <Button onClick={handlePublish} disabled={busy !== null || !content.trim()}>
                {busy === "publish" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Publish now
              </Button>
              <Button variant="outline" onClick={() => setScheduleMode(true)} disabled={busy !== null}>
                <CalendarClock className="h-4 w-4" />
                Schedule
              </Button>
            </>
          ) : (
            <>
              <Button
                onClick={handleSchedule}
                disabled={busy !== null || !scheduledAt || !content.trim()}
              >
                {busy === "schedule" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CalendarClock className="h-4 w-4" />
                )}
                Confirm schedule
              </Button>
              <Button variant="ghost" onClick={() => setScheduleMode(false)} disabled={busy !== null}>
                Back
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            onClick={onDiscard}
            disabled={busy !== null}
            className="ml-auto text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Discard
          </Button>
        </div>
      </CardContent>
    </Card>

      {/* Live LinkedIn preview — sticky on wide screens, updates as you edit */}
      {showPreview && (
        <div className="space-y-2 xl:sticky xl:top-20 xl:h-fit">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Eye className="h-3.5 w-3.5" />
            Live LinkedIn preview
          </p>
          <LinkedInPreview
            content={content}
            hashtags={previewTags}
            imageUrl={imageUrl && includeImage ? imageUrl : null}
          />
          <p className="text-[11px] leading-snug text-muted-foreground">
            Approximate — LinkedIn folds posts after ~210 characters with “…see more”.
          </p>
        </div>
      )}
    </div>
  );
}
