"use client";

import React from "react";
import { toast } from "sonner";
import { usePosts } from "@/hooks/usePosts";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { TimePicker } from "@/components/ui/time-picker";
import PostTable from "@/components/posts/PostTable";
import {
  fetchAutopilot,
  saveAutopilot,
  getApiErrorMessage,
  COLOR_THEME_OPTIONS,
  isGradientTheme,
  isMeshLayoutTheme,
  type AutopilotConfig,
  type AutopilotMode,
  type AiProvider,
  type ColorTheme,
  type GradientPreset,
  type MeshLayout,
  type PostFormat,
  type SlideStyle,
  type CaptionLength,
  type FontStyle,
} from "@/lib/api";
import { GradientPicker } from "@/components/generate/GradientPicker";
import { FontPicker } from "@/components/generate/FontPicker";
import { MeshLayoutPicker } from "@/components/generate/MeshLayoutPicker";
import { cn } from "@/lib/utils";
import {
  Bot,
  Loader2,
  Save,
  ShieldCheck,
  Send,
  Cpu,
  Gem,
  Image as ImageIcon,
  Inbox,
  FileText,
  GalleryHorizontalEnd,
  Type,
  LayoutTemplate,
} from "lucide-react";

// UI order Mon→Sun mapped to JS day numbers.
const DAYS: { label: string; value: number }[] = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];

const MODES: { key: AutopilotMode; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "approval", label: "Need approval", sub: "Generate drafts I review before publishing", icon: ShieldCheck },
  { key: "auto_publish", label: "Auto-publish", sub: "Generate and post automatically — no review", icon: Send },
];

const PROVIDERS: { key: AiProvider; label: string; icon: React.ElementType }[] = [
  { key: "free", label: "Free (Groq)", icon: Cpu },
  { key: "claude", label: "Claude", icon: Gem },
];

const FORMATS: { key: PostFormat; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "text", label: "Text post", sub: "A normal post — optionally with a cover image", icon: FileText },
  { key: "carousel", label: "Carousel", sub: "A multi-slide swipeable document", icon: GalleryHorizontalEnd },
];

const SLIDE_STYLES: { key: SlideStyle; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "text", label: "Text slides", sub: "Clean typographic slides", icon: Type },
  { key: "image", label: "Designed slides", sub: "Rendered slides with icons + accents", icon: LayoutTemplate },
];

const CAPTIONS: { key: CaptionLength; label: string }[] = [
  { key: "short", label: "Short" },
  { key: "standard", label: "Standard" },
  { key: "detailed", label: "Detailed" },
];

export default function AutopilotPage() {
  const [cfg, setCfg] = React.useState<AutopilotConfig | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const { posts, loading: postsLoading, publishNow, scheduleDraft, deleteDraft, editDraft } =
    usePosts("all");
  const pending = posts.filter((p) => p.source === "autopilot" && p.status === "DRAFT");

  React.useEffect(() => {
    (async () => {
      try {
        setCfg(await fetchAutopilot());
      } catch (e) {
        toast.error("Could not load autopilot", { description: getApiErrorMessage(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const patch = (p: Partial<AutopilotConfig>) => setCfg((c) => (c ? { ...c, ...p } : c));

  const toggleDay = (value: number) => {
    if (!cfg) return;
    const has = cfg.daysOfWeek.includes(value);
    patch({
      daysOfWeek: has ? cfg.daysOfWeek.filter((d) => d !== value) : [...cfg.daysOfWeek, value],
    });
  };

  // Wrap a queue action with success/error toasts (parity with History/Queue).
  function withToast<A extends unknown[]>(fn: (...a: A) => Promise<void>, success: string) {
    return async (...a: A) => {
      try {
        await fn(...a);
        toast.success(success);
      } catch (e) {
        toast.error("Action failed", { description: getApiErrorMessage(e) });
      }
    };
  }

  const save = async () => {
    if (!cfg) return;
    if (cfg.enabled && cfg.daysOfWeek.length === 0) {
      toast.error("Pick at least one day", { description: "Autopilot won't run with no days selected." });
      return;
    }
    setSaving(true);
    try {
      const saved = await saveAutopilot({
        ...cfg,
        tzOffset: new Date().getTimezoneOffset(), // keep server timing aligned to this browser
      });
      setCfg(saved);
      toast.success(saved.enabled ? "Autopilot on" : "Autopilot saved");
    } catch (e) {
      toast.error("Save failed", { description: getApiErrorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Autopilot"
        description="Let the AI research trending topics and draft (or publish) posts on a schedule."
        icon={<Bot className="h-5 w-5" />}
      />

      {loading || !cfg ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Schedule</CardTitle>
              <CardDescription>
                {cfg.enabled ? "Autopilot is active." : "Autopilot is off."}
              </CardDescription>
            </div>
            <Switch checked={cfg.enabled} onCheckedChange={(v) => patch({ enabled: v })} />
          </CardHeader>

          <CardContent className={cn("space-y-6", !cfg.enabled && "opacity-60")}>
            {/* Days */}
            <div className="space-y-2">
              <Label>Days</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    aria-pressed={cfg.daysOfWeek.includes(d.value)}
                    className={cn(
                      "h-10 w-12 rounded-md border text-sm font-medium transition-colors",
                      cfg.daysOfWeek.includes(d.value)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent"
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Time */}
            <div className="space-y-2">
              <Label>Time (your local time)</Label>
              <TimePicker
                hour={cfg.hour}
                minute={cfg.minute}
                onChange={(h, m) => patch({ hour: h, minute: m })}
              />
            </div>

            {/* Mode */}
            <div className="space-y-2">
              <Label>When a post is generated</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = cfg.mode === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => patch({ mode: m.key })}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                        active ? "border-primary bg-primary/5" : "border-border hover:bg-accent"
                      )}
                    >
                      <Icon className={cn("mt-0.5 h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
                      <span>
                        <span className="block text-sm font-medium text-foreground">{m.label}</span>
                        <span className="block text-xs text-muted-foreground">{m.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {cfg.mode === "auto_publish" && (
                <p className="text-xs text-warning">
                  Auto-publish posts to LinkedIn with no review. Use with care.
                </p>
              )}
            </div>

            {/* Engine */}
            <div className="space-y-2">
              <Label>AI engine</Label>
              <div className="grid grid-cols-2 gap-2 sm:max-w-md">
                {PROVIDERS.map((p) => {
                  const Icon = p.icon;
                  const active = cfg.provider === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => patch({ provider: p.key })}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                        active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Post format */}
            <div className="space-y-2">
              <Label>Post format</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {FORMATS.map((f) => {
                  const Icon = f.icon;
                  const active = (cfg.postFormat ?? "text") === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => patch({ postFormat: f.key })}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                        active ? "border-primary bg-primary/5" : "border-border hover:bg-accent"
                      )}
                    >
                      <Icon className={cn("mt-0.5 h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
                      <span>
                        <span className="block text-sm font-medium text-foreground">{f.label}</span>
                        <span className="block text-xs text-muted-foreground">{f.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text-post cover image toggle */}
            {(cfg.postFormat ?? "text") === "text" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5">
                    <ImageIcon className="h-4 w-4" />
                    Generate a cover image
                  </Label>
                  <Switch
                    checked={cfg.generateImage}
                    onCheckedChange={(v) => patch({ generateImage: v })}
                  />
                </div>
              </div>
            )}

            {/* Carousel controls */}
            {cfg.postFormat === "carousel" && (
              <div className="space-y-4">
                {/* Slide style */}
                <div className="space-y-2">
                  <Label>Slide style</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SLIDE_STYLES.map((s) => {
                      const Icon = s.icon;
                      const active = (cfg.slideStyle ?? "text") === s.key;
                      return (
                        <button
                          key={s.key}
                          type="button"
                          onClick={() => patch({ slideStyle: s.key })}
                          className={cn(
                            "flex items-start gap-2 rounded-lg border p-3 text-left transition-colors",
                            active ? "border-primary bg-primary/5" : "border-border hover:bg-accent"
                          )}
                        >
                          <Icon className={cn("mt-0.5 h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
                          <span>
                            <span className="block text-sm font-medium text-foreground">{s.label}</span>
                            <span className="block text-xs text-muted-foreground">{s.sub}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slide count */}
                <div className="space-y-2">
                  <Label>Slides: {cfg.slideCount ?? 6}</Label>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    value={cfg.slideCount ?? 6}
                    onChange={(e) => patch({ slideCount: Number(e.target.value) })}
                    className="w-full max-w-md accent-[hsl(var(--primary))]"
                  />
                </div>

                {/* Caption length */}
                <div className="space-y-2">
                  <Label>Caption length</Label>
                  <div className="flex flex-wrap gap-2">
                    {CAPTIONS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => patch({ captionLength: c.key })}
                        className={cn(
                          "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                          (cfg.captionLength ?? "short") === c.key
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-accent"
                        )}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Theme — used by cover images AND carousel slides */}
            {(cfg.postFormat === "carousel" || cfg.generateImage) && (
              <div className="space-y-2">
                <Label>Theme</Label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_THEME_OPTIONS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => patch({ colorTheme: t.key as ColorTheme })}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        cfg.colorTheme === t.key
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:bg-accent"
                      )}
                    >
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-black/10"
                        style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.accent} 50%)` }}
                      />
                      {t.name}
                    </button>
                  ))}
                </div>
                {isGradientTheme(cfg.colorTheme) && (
                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs text-muted-foreground">Gradient color</Label>
                    <GradientPicker
                      value={(cfg.gradientPreset ?? "indigo") as GradientPreset}
                      onChange={(g) => patch({ gradientPreset: g })}
                    />
                  </div>
                )}
                {isMeshLayoutTheme(cfg.colorTheme) && (
                  <div className="space-y-1.5 pt-1">
                    <Label className="text-xs text-muted-foreground">Gradient position</Label>
                    <MeshLayoutPicker
                      value={(cfg.meshLayout ?? "corners") as MeshLayout}
                      preset={(cfg.gradientPreset ?? "indigo") as GradientPreset}
                      onChange={(l) => patch({ meshLayout: l })}
                    />
                  </div>
                )}
                <div className="space-y-1.5 pt-1">
                  <Label className="text-xs text-muted-foreground">Font style</Label>
                  <FontPicker
                    value={(cfg.fontStyle ?? "classic") as FontStyle}
                    onChange={(f) => patch({ fontStyle: f })}
                  />
                </div>
              </div>
            )}

            {cfg.lastError && (
              <p className="text-xs text-destructive">Last run error: {cfg.lastError}</p>
            )}

            <div className="flex items-center gap-3">
              <Button onClick={save} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save settings
              </Button>
              {cfg.lastRunAt && (
                <span className="text-xs text-muted-foreground">
                  Last run {new Date(cfg.lastRunAt).toLocaleString()}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Approval queue */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Inbox className="h-4 w-4 text-primary" />
            Approval queue
            {pending.length > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                {pending.length}
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Autopilot drafts waiting for you to publish, schedule, edit, or reject.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PostTable
            posts={pending}
            loading={postsLoading}
            variant="history"
            onPublishNow={withToast(publishNow, "Published to LinkedIn")}
            onSchedule={withToast(scheduleDraft, "Post scheduled")}
            onEdit={async (id, u) => {
              await editDraft(id, u);
              toast.success("Post updated");
            }}
            onDelete={withToast(deleteDraft, "Draft removed")}
            emptyHint="No drafts waiting. Turn on autopilot to start generating."
          />
        </CardContent>
      </Card>
    </div>
  );
}
