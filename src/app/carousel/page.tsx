"use client";

import React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import CarouselPreview from "@/components/generate/CarouselPreview";
import LinkedInCarouselPreview from "@/components/generate/LinkedInCarouselPreview";
import {
  generateCarousel,
  publishCarousel,
  scheduleCarousel,
  downloadCarouselPdf,
  deletePost,
  getAiProvider,
  setAiProvider,
  getApiErrorMessage,
  COLOR_THEME_OPTIONS,
  isGradientTheme,
  isMeshLayoutTheme,
  type Post,
  type Slide,
  type ColorTheme,
  type GradientPreset,
  type MeshLayout,
  type SlideStyle,
  type CaptionLength,
  type AiProvider,
  type FontStyle,
} from "@/lib/api";
import { GradientPicker } from "@/components/generate/GradientPicker";
import { MeshLayoutPicker } from "@/components/generate/MeshLayoutPicker";
import { FontPicker } from "@/components/generate/FontPicker";
import { cn } from "@/lib/utils";
import {
  GalleryHorizontalEnd,
  Loader2,
  Sparkles,
  Send,
  Plus,
  Trash2,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  Type,
  ImageIcon,
  Cpu,
  Gem,
  CalendarClock,
  Download,
  Copy,
} from "lucide-react";

const SLIDE_STYLES: { key: SlideStyle; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "text", label: "Text slides", sub: "Clean typographic PDF — fast, free", icon: Type },
  { key: "image", label: "Image slides", sub: "AI-generated visual per slide", icon: ImageIcon },
];

const CAPTION_LENGTHS: { key: CaptionLength; label: string; sub: string }[] = [
  { key: "short", label: "Short", sub: "2-4 lines — pure hook" },
  { key: "detailed", label: "A bit more", sub: "One extra line of context" },
  { key: "standard", label: "Standard", sub: "Near a normal post — a touch shorter" },
];

const PROVIDERS: { key: AiProvider; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "free", label: "Free (Groq)", sub: "No credit used", icon: Cpu },
  { key: "claude", label: "Claude", sub: "Best quality, uses credit", icon: Gem },
];

export default function CarouselPage() {
  const [topic, setTopic] = React.useState("");
  const [brief, setBrief] = React.useState("");
  const [slideCount, setSlideCount] = React.useState(6);
  const [slideStyle, setSlideStyle] = React.useState<SlideStyle>("text");
  const [captionLength, setCaptionLength] = React.useState<CaptionLength>("short");
  const [provider, setProvider] = React.useState<AiProvider>("free");
  const [colorTheme, setColorTheme] = React.useState<ColorTheme>("dark_tech");
  const [gradientPreset, setGradientPreset] = React.useState<GradientPreset>("indigo");
  const [meshLayout, setMeshLayout] = React.useState<MeshLayout>("corners");
  const [fontStyle, setFontStyle] = React.useState<FontStyle>("classic");
  const [brandHandle, setBrandHandle] = React.useState("");
  // What the corner badge + "Follow …" CTA on the last slide shows:
  // "account" → the @handle the user typed; "topic" → "@<topic>".
  const [handleMode, setHandleMode] = React.useState<"account" | "topic">("account");

  // Resolve the handle string actually rendered into the deck.
  const effectiveHandle = (
    handleMode === "topic"
      ? topic.trim()
        ? `@${topic.trim()}`
        : ""
      : brandHandle.trim()
  ).slice(0, 60);

  React.useEffect(() => setProvider(getAiProvider()), []);
  const pickProvider = (p: AiProvider) => {
    setProvider(p);
    setAiProvider(p);
  };

  const [generating, setGenerating] = React.useState(false);
  const [regenerating, setRegenerating] = React.useState(false);
  // F6 job progress (0-100) + stage label, shown while generating/regenerating.
  const [progress, setProgress] = React.useState<{ pct: number; label: string | null } | null>(null);
  const [publishing, setPublishing] = React.useState(false);
  const [scheduling, setScheduling] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [scheduleAt, setScheduleAt] = React.useState<Date | null>(null);
  // A/B variants (F7): one or more candidate decks; activeIdx is the shown one.
  const [variants, setVariants] = React.useState(1);
  const [drafts, setDrafts] = React.useState<Post[]>([]);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const draft = drafts[activeIdx] ?? null;
  const [caption, setCaption] = React.useState("");
  const [slides, setSlides] = React.useState<Slide[]>([]);
  const [done, setDone] = React.useState(false);
  // When set, the done screen reflects a scheduled (not published) carousel.
  const [scheduledFor, setScheduledFor] = React.useState<Date | null>(null);

  const canGenerate = topic.trim().length >= 3 && !generating;

  const carouselBody = () => ({
    topic: topic.trim(),
    ...(brief.trim() ? { brief: brief.trim() } : {}),
    slideCount,
    slideStyle,
    captionLength,
    colorTheme,
    ...(isGradientTheme(colorTheme) ? { gradientPreset } : {}),
    ...(isMeshLayoutTheme(colorTheme) ? { meshLayout } : {}),
    fontStyle,
    ...(effectiveHandle ? { brandHandle: effectiveHandle, brandHandleType: handleMode } : {}),
    provider,
  });

  // Load a variant into the editable caption/slides state.
  const selectVariant = (i: number) => {
    const d = drafts[i];
    if (!d) return;
    setActiveIdx(i);
    setCaption(d.content);
    setSlides(d.slides);
  };

  // Best-effort delete of unselected variant decks.
  const discardOthers = (keepId: string) => {
    for (const d of drafts) if (d.id !== keepId) deletePost(d.id).catch(() => {});
  };

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setGenerating(true);
    setProgress({ pct: 0, label: "Queued" });
    try {
      const n = Math.max(1, Math.min(3, variants));
      const results = await Promise.allSettled(
        Array.from({ length: n }, () =>
          generateCarousel(carouselBody(), (p) => setProgress({ pct: p.progress, label: p.label }))
        )
      );
      const ok = results
        .filter((r): r is PromiseFulfilledResult<Post> => r.status === "fulfilled")
        .map((r) => r.value);
      if (ok.length === 0) {
        const first = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
        throw first?.reason ?? new Error("Carousel generation failed.");
      }
      setDrafts(ok);
      setActiveIdx(0);
      setCaption(ok[0].content);
      setSlides(ok[0].slides);
      if (ok.length < n) {
        toast.warning(`${ok.length} of ${n} variants generated`, { description: "Some variants failed and were skipped." });
      }
    } catch (e) {
      toast.error("Carousel generation failed", { description: getApiErrorMessage(e) });
    } finally {
      setGenerating(false);
      setProgress(null);
    }
  };

  // Regenerate a fresh carousel with the SAME settings (new content + visuals).
  // Replaces the current draft and best-effort deletes the old one so review
  // drafts don't pile up.
  const handleRegenerate = async () => {
    if (!draft || regenerating) return;
    setRegenerating(true);
    const oldId = draft.id;
    setProgress({ pct: 0, label: "Queued" });
    try {
      const post = await generateCarousel(carouselBody(), (p) => setProgress({ pct: p.progress, label: p.label }));
      // Replace just the active variant; keep the others intact.
      setDrafts((ds) => ds.map((d, i) => (i === activeIdx ? post : d)));
      setCaption(post.content);
      setSlides(post.slides);
      deletePost(oldId).catch(() => {});
      toast.success("Carousel regenerated");
    } catch (e) {
      toast.error("Regenerate failed", { description: getApiErrorMessage(e) });
    } finally {
      setRegenerating(false);
      setProgress(null);
    }
  };

  const updateSlide = (i: number, patch: Partial<Slide>) =>
    setSlides((s) => s.map((sl, idx) => (idx === i ? { ...sl, ...patch } : sl)));
  const removeSlide = (i: number) => setSlides((s) => s.filter((_, idx) => idx !== i));
  const addSlide = () => setSlides((s) => [...s, { title: "", body: "" }]);

  const handlePublish = async () => {
    if (!draft) return;
    setPublishing(true);
    try {
      await publishCarousel(draft.id, caption, slides);
      discardOthers(draft.id);
      setDone(true);
      toast.success("Carousel published to LinkedIn");
    } catch (e) {
      toast.error("Publish failed", { description: getApiErrorMessage(e) });
    } finally {
      setPublishing(false);
    }
  };

  const handleSchedule = async () => {
    if (!draft) return;
    if (!scheduleAt) {
      toast.error("Pick a date and time first");
      return;
    }
    const when = scheduleAt;
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      toast.error("Schedule time must be in the future");
      return;
    }
    setScheduling(true);
    try {
      await scheduleCarousel(draft.id, when.toISOString(), caption, slides);
      discardOthers(draft.id);
      setScheduledFor(when);
      setDone(true);
      toast.success("Carousel scheduled");
    } catch (e) {
      toast.error("Schedule failed", { description: getApiErrorMessage(e) });
    } finally {
      setScheduling(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!draft || downloading) return;
    setDownloading(true);
    try {
      await downloadCarouselPdf(draft.id, caption, slides, draft.topic || "carousel");
      toast.success("PDF downloaded");
    } catch (e) {
      toast.error("Download failed", { description: getApiErrorMessage(e) });
    } finally {
      setDownloading(false);
    }
  };

  const reset = () => {
    setDrafts([]);
    setActiveIdx(0);
    setDone(false);
    setScheduledFor(null);
    setScheduleAt(null);
    setSlides([]);
    setCaption("");
    setTopic("");
    setBrief("");
  };

  // Discard the whole draft set (delete server-side) and start over.
  const discardAll = () => {
    discardOthers("");
    reset();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Carousel"
        description="Generate a swipeable multi-slide document post — LinkedIn's highest-reach format."
        icon={<GalleryHorizontalEnd className="h-5 w-5" />}
      />

      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="h-7 w-7 text-success" />
            </div>
            <p className="text-lg font-semibold text-foreground">
              {scheduledFor ? "Carousel scheduled" : "Carousel published"}
            </p>
            <p className="text-sm text-muted-foreground">
              {scheduledFor
                ? `Goes live on ${scheduledFor.toLocaleString()}.`
                : "Your document post is live on LinkedIn."}
            </p>
            <div className="mt-2 flex gap-2">
              <Button onClick={reset}>
                <Plus className="h-4 w-4" />
                New carousel
              </Button>
              <Button asChild variant="outline">
                <Link href="/history">
                  View history
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !draft ? (
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="c-topic">Topic</Label>
              <Input
                id="c-topic"
                placeholder="e.g., 7 Postgres indexing mistakes"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={generating}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="c-brief">Angle / brief (optional)</Label>
              <Textarea
                id="c-brief"
                placeholder="Audience, angle, key points to cover…"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                disabled={generating}
                className="min-h-[80px]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-count">Slides: {slideCount}</Label>
                <input
                  id="c-count"
                  type="range"
                  min={3}
                  max={10}
                  value={slideCount}
                  onChange={(e) => setSlideCount(Number(e.target.value))}
                  disabled={generating}
                  className="w-full accent-[hsl(var(--primary))]"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-handle">Corner badge (optional)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: "account", label: "Account name" },
                      { key: "topic", label: "Topic" },
                    ] as const
                  ).map((m) => {
                    const active = handleMode === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setHandleMode(m.key)}
                        disabled={generating}
                        className={cn(
                          "rounded-md border px-2 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                        )}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                {handleMode === "account" ? (
                  <Input
                    id="c-handle"
                    placeholder="@yourname"
                    value={brandHandle}
                    onChange={(e) => setBrandHandle(e.target.value.slice(0, 50))}
                    disabled={generating}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Badge &amp; &ldquo;Follow&rdquo; cue show{" "}
                    <span className="font-medium text-foreground">{effectiveHandle || "@topic"}</span>.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Slide style</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {SLIDE_STYLES.map((st) => {
                  const Icon = st.icon;
                  const active = slideStyle === st.key;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setSlideStyle(st.key)}
                      disabled={generating}
                      className={cn(
                        "flex items-start gap-2 rounded-lg border p-3 text-left transition-colors disabled:opacity-50",
                        active ? "border-primary bg-primary/5" : "border-border hover:bg-accent"
                      )}
                    >
                      <Icon className={cn("mt-0.5 h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
                      <span>
                        <span className="block text-sm font-medium text-foreground">{st.label}</span>
                        <span className="block text-xs text-muted-foreground">{st.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {slideStyle === "image" && (
                <p className="text-xs text-muted-foreground">
                  Each slide is rendered as an AI image — generation takes longer and (on Claude) uses credit.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Caption length</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {CAPTION_LENGTHS.map((cl) => {
                  const active = captionLength === cl.key;
                  return (
                    <button
                      key={cl.key}
                      type="button"
                      onClick={() => setCaptionLength(cl.key)}
                      disabled={generating}
                      className={cn(
                        "flex flex-col items-start gap-0.5 rounded-lg border p-3 text-left transition-colors disabled:opacity-50",
                        active ? "border-primary bg-primary/5" : "border-border hover:bg-accent"
                      )}
                    >
                      <span className="text-sm font-medium text-foreground">{cl.label}</span>
                      <span className="text-xs text-muted-foreground">{cl.sub}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">Only the caption above the document — slide content is unchanged.</p>
            </div>

            <div className="space-y-1.5">
              <Label>AI engine</Label>
              <div className="grid grid-cols-2 gap-2 sm:max-w-md">
                {PROVIDERS.map((p) => {
                  const Icon = p.icon;
                  const active = provider === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => pickProvider(p.key)}
                      disabled={generating}
                      className={cn(
                        "flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-50",
                        active ? "border-primary bg-primary/10" : "border-border hover:bg-accent"
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Icon className="h-3.5 w-3.5" />
                        {p.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{p.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5">
                <Copy className="h-3.5 w-3.5" />
                Variants
              </Label>
              <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setVariants(n)}
                    disabled={generating}
                    className={cn(
                      "rounded-md border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50",
                      variants === n
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {n === 1 ? "Single deck" : `${n} variants`}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {variants > 1
                  ? `Builds ${variants} distinct decks to compare — ${variants}× the generation cost${provider === "claude" ? " (credit)" : ""}.`
                  : "Build a single deck."}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Slide theme</Label>
              <div className="flex flex-wrap gap-2">
                {COLOR_THEME_OPTIONS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setColorTheme(t.key as ColorTheme)}
                    disabled={generating}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                      colorTheme === t.key
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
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
              {isGradientTheme(colorTheme) && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs text-muted-foreground">Gradient color</p>
                  <GradientPicker value={gradientPreset} onChange={setGradientPreset} />
                </div>
              )}
              {isMeshLayoutTheme(colorTheme) && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs text-muted-foreground">Gradient position</p>
                  <MeshLayoutPicker value={meshLayout} preset={gradientPreset} onChange={setMeshLayout} />
                </div>
              )}
              <div className="space-y-1.5 pt-1">
                <p className="text-xs text-muted-foreground">Font style</p>
                <FontPicker value={fontStyle} onChange={setFontStyle} />
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={!canGenerate} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {progress ? `${progress.label ?? "Working"}… ${progress.pct}%` : "Researching & building slides…"}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate carousel
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Variant switcher (F7) — only when more than one deck was generated. */}
          {drafts.length > 1 && (
            <Card>
              <CardContent className="flex flex-wrap items-center gap-2 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Compare decks — pick one to publish:
                </span>
                {drafts.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => selectVariant(i)}
                    disabled={publishing || regenerating || scheduling}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                      i === activeIdx
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    Variant {String.fromCharCode(65 + i)}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Slide strip (design preview) */}
          <Card>
            <CardContent className="space-y-2 p-5">
              <Label>Slides preview</Label>
              <CarouselPreview slides={slides} colorTheme={colorTheme} gradientPreset={gradientPreset} meshLayout={meshLayout} brandHandle={effectiveHandle || draft.brandHandle} />
            </CardContent>
          </Card>

          {/* LinkedIn feed preview — how the document post looks in-feed */}
          <Card>
            <CardContent className="space-y-2 p-5">
              <Label>LinkedIn preview</Label>
              <LinkedInCarouselPreview
                caption={caption}
                slides={slides}
                colorTheme={colorTheme}
                gradientPreset={gradientPreset}
                meshLayout={meshLayout}
                brandHandle={effectiveHandle || draft.brandHandle}
                documentTitle={draft.topic}
              />
            </CardContent>
          </Card>

          {/* Caption */}
          <Card>
            <CardContent className="space-y-1.5 p-5">
              <Label htmlFor="c-caption">Post caption (above the document)</Label>
              <Textarea
                id="c-caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="min-h-[100px]"
                disabled={publishing}
              />
            </CardContent>
          </Card>

          {/* Slide editor */}
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <Label>Slides ({slides.length})</Label>
                <Button variant="outline" size="sm" onClick={addSlide} disabled={publishing || slides.length >= 10}>
                  <Plus className="h-3.5 w-3.5" />
                  Add slide
                </Button>
              </div>
              {slides.map((s, i) => (
                <div key={i} className="space-y-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Slide {i + 1}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSlide(i)}
                      disabled={publishing || slides.length <= 1}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Input
                    value={s.title}
                    onChange={(e) => updateSlide(i, { title: e.target.value.slice(0, 80) })}
                    placeholder="Slide title"
                    disabled={publishing}
                  />
                  <Textarea
                    value={s.body}
                    onChange={(e) => updateSlide(i, { body: e.target.value.slice(0, 280) })}
                    placeholder="Slide body"
                    className="min-h-[60px]"
                    disabled={publishing}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Theme picker for regenerate — swap the deck's look, then rebuild. */}
          <Card>
            <CardContent className="space-y-1.5 p-5">
              <Label>Slide theme</Label>
              <p className="text-xs text-muted-foreground">Pick a theme, then Regenerate to rebuild the slides with it.</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {COLOR_THEME_OPTIONS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setColorTheme(t.key as ColorTheme)}
                    disabled={publishing || regenerating}
                    title={t.note}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                      colorTheme === t.key
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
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
              {isGradientTheme(colorTheme) && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs text-muted-foreground">Gradient color</p>
                  <GradientPicker value={gradientPreset} onChange={setGradientPreset} />
                </div>
              )}
              {isMeshLayoutTheme(colorTheme) && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs text-muted-foreground">Gradient position</p>
                  <MeshLayoutPicker value={meshLayout} preset={gradientPreset} onChange={setMeshLayout} />
                </div>
              )}
              <div className="space-y-1.5 pt-2">
                <p className="text-xs text-muted-foreground">Font style</p>
                <FontPicker value={fontStyle} onChange={setFontStyle} />
              </div>
            </CardContent>
          </Card>

          {/* Schedule — render the carousel to a document PDF at a future time. */}
          <Card>
            <CardContent className="space-y-1.5 p-5">
              <Label htmlFor="c-schedule">Schedule (optional)</Label>
              <div className="flex flex-wrap items-center gap-2">
                <DateTimePicker
                  value={scheduleAt}
                  onChange={setScheduleAt}
                  minDate={new Date(Date.now() + 5 * 60 * 1000)}
                  disabled={publishing || regenerating || scheduling}
                  placeholder="Pick date & time"
                  className="w-auto min-w-[15rem]"
                />
                <Button
                  variant="outline"
                  onClick={handleSchedule}
                  disabled={publishing || regenerating || scheduling || slides.length === 0 || !scheduleAt}
                >
                  {scheduling ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
                  Schedule
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Leave empty to publish now with the button below.</p>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handlePublish} disabled={publishing || regenerating || scheduling || slides.length === 0}>
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Publish carousel
            </Button>
            <Button variant="outline" onClick={handleRegenerate} disabled={publishing || regenerating || scheduling}>
              {regenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Regenerate
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={publishing || regenerating || scheduling || downloading || slides.length === 0}>
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Download PDF
            </Button>
            <Button variant="ghost" onClick={discardAll} disabled={publishing || regenerating || scheduling} className="ml-auto text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" />
              Discard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
