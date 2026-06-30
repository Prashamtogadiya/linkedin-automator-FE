"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { GenerateBody, GenerateMode, ColorTheme, AiProvider, FontStyle } from "@/lib/api";
import { COLOR_THEME_OPTIONS, getAiProvider, setAiProvider, isGradientTheme, type GradientPreset } from "@/lib/api";
import { GradientPicker } from "@/components/generate/GradientPicker";
import { FontPicker } from "@/components/generate/FontPicker";
import { Zap, FileText, Loader2, Sparkles, Image as ImageIcon, Ban, Upload, Cpu, Gem, Copy } from "lucide-react";

const PROVIDER_OPTIONS: { key: AiProvider; label: string; sub: string; icon: React.ElementType }[] = [
  { key: "free", label: "Free (Groq)", sub: "Llama 3.3 70B · no credit used", icon: Cpu },
  { key: "claude", label: "Claude", sub: "Anthropic · best quality, uses credit", icon: Gem },
];

type ImageMode = "none" | "ai" | "upload";
const IMAGE_MODES: { key: ImageMode; label: string; icon: React.ElementType }[] = [
  { key: "none", label: "No image", icon: Ban },
  { key: "ai", label: "Generate with AI", icon: Sparkles },
  { key: "upload", label: "Upload my own", icon: Upload },
];

const POST_TYPES = ["Insight", "How-to", "Hot take", "Story", "Tips", "News reaction"];

interface GenerateFormProps {
  topic: string;
  setTopic: (v: string) => void;
  generating: boolean;
  progressLabel?: string | null;
  onGenerate: (body: GenerateBody, variants: number) => void;
}

// A/B variants (F7): generate N distinct drafts in one go, then pick the winner.
const VARIANT_OPTIONS = [1, 2, 3];

export default function GenerateForm({
  topic,
  setTopic,
  generating,
  progressLabel,
  onGenerate,
}: GenerateFormProps) {
  const [mode, setMode] = useState<GenerateMode>("quick");
  const [postType, setPostType] = useState<string>(POST_TYPES[0]);
  const [brief, setBrief] = useState("");
  const [imageMode, setImageMode] = useState<ImageMode>("none");
  const [colorTheme, setColorTheme] = useState<ColorTheme>("dark_tech");
  const [gradientPreset, setGradientPreset] = useState<GradientPreset>("indigo");
  const [fontStyle, setFontStyle] = useState<FontStyle>("classic");
  const [brandHandle, setBrandHandle] = useState("");
  const [provider, setProvider] = useState<AiProvider>("free");
  const [variants, setVariants] = useState(1);

  // Load persisted provider choice on mount (localStorage isn't available SSR).
  React.useEffect(() => setProvider(getAiProvider()), []);

  const pickProvider = (p: AiProvider) => {
    setProvider(p);
    setAiProvider(p);
  };

  const canSubmit =
    topic.trim().length >= 3 &&
    !generating &&
    (mode === "quick" || brief.trim().length >= 10);

  const wantsAi = imageMode === "ai";

  const submit = () => {
    if (!canSubmit) return;
    onGenerate({
      mode,
      topic: topic.trim(),
      ...(mode === "quick" ? { postType } : { brief: brief.trim() }),
      // "upload" is handled after the draft is created (in the review step),
      // so at generate time it behaves like "none".
      generateImage: wantsAi,
      colorTheme: wantsAi ? colorTheme : undefined,
      gradientPreset: wantsAi && isGradientTheme(colorTheme) ? gradientPreset : undefined,
      fontStyle: wantsAi ? fontStyle : undefined,
      brandHandle: wantsAi && brandHandle.trim() ? brandHandle.trim() : undefined,
      provider,
    }, variants);
  };

  return (
    <Card>
      <CardContent className="p-5">
        <Tabs value={mode} onValueChange={(v) => setMode(v as GenerateMode)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="quick">
              <Zap className="h-4 w-4" />
              Quick generate
            </TabsTrigger>
            <TabsTrigger value="detailed">
              <FileText className="h-4 w-4" />
              Detailed brief
            </TabsTrigger>
          </TabsList>

          <div className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                placeholder={
                  mode === "quick"
                    ? "e.g., Rust async runtimes, LLM eval pipelines…"
                    : "e.g., Postgres connection pooling at scale"
                }
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={generating}
              />
            </div>

            <TabsContent value="quick" className="mt-0 space-y-1.5">
              <Label>Post type</Label>
              <div className="flex flex-wrap gap-2">
                {POST_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPostType(type)}
                    disabled={generating}
                    aria-pressed={postType === type}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                      postType === type
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="detailed" className="mt-0 space-y-1.5">
              <Label htmlFor="brief">Your brief</Label>
              <Textarea
                id="brief"
                placeholder="Describe what you want to say, your angle, key points, audience… The AI will research and write around this."
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                disabled={generating}
                className="min-h-[140px]"
              />
              <p className="text-xs text-muted-foreground">Minimum 10 characters.</p>
            </TabsContent>

            {/* AI engine: free (Groq) vs Claude. Switch any time — no redeploy. */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <Label className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                AI engine
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDER_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => pickProvider(opt.key)}
                      disabled={generating}
                      aria-pressed={provider === opt.key}
                      className={cn(
                        "flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-50",
                        provider === opt.key
                          ? "border-primary bg-primary/10"
                          : "border-border bg-background hover:bg-accent"
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Icon className="h-3.5 w-3.5" />
                        {opt.label}
                      </span>
                      <span className="text-[11px] leading-tight text-muted-foreground">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cover image: none / AI-generated / upload your own */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
              <Label className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" />
                Cover image
              </Label>

              <div className="grid grid-cols-3 gap-2">
                {IMAGE_MODES.map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setImageMode(opt.key)}
                      disabled={generating}
                      aria-pressed={imageMode === opt.key}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-md border px-2 py-2.5 text-xs font-medium transition-colors disabled:opacity-50",
                        imageMode === opt.key
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-center leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {imageMode === "upload" && (
                <p className="text-xs text-muted-foreground">
                  You&apos;ll add your image in the next step, once the draft is ready.
                </p>
              )}

              {imageMode === "ai" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Color theme</p>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_THEME_OPTIONS.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setColorTheme(t.key)}
                          disabled={generating}
                          aria-pressed={colorTheme === t.key}
                          title={t.note}
                          className={cn(
                            "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                            colorTheme === t.key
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
                    {COLOR_THEME_OPTIONS.find((t) => t.key === colorTheme)?.note && (
                      <p className="text-xs text-muted-foreground">
                        {COLOR_THEME_OPTIONS.find((t) => t.key === colorTheme)?.note}
                      </p>
                    )}
                  </div>

                  {isGradientTheme(colorTheme) && (
                    <div className="space-y-1.5">
                      <p className="text-xs text-muted-foreground">Gradient color</p>
                      <GradientPicker value={gradientPreset} onChange={setGradientPreset} />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Font style</p>
                    <FontPicker value={fontStyle} onChange={setFontStyle} />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="brand-handle" className="text-xs">
                      Corner handle <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="brand-handle"
                      placeholder="e.g. @yourname or linkedin.com/in/you"
                      value={brandHandle}
                      onChange={(e) => setBrandHandle(e.target.value.slice(0, 50))}
                      disabled={generating}
                      className="h-8 text-xs"
                    />
                    <p className="text-xs text-muted-foreground">
                      Shown as a small chip in the image corner. Leave blank to omit.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* A/B variants — generate several drafts at once, pick the winner. */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <Label className="flex items-center gap-1.5">
                <Copy className="h-3.5 w-3.5" />
                Variants
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {VARIANT_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setVariants(n)}
                    disabled={generating}
                    aria-pressed={variants === n}
                    className={cn(
                      "rounded-md border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50",
                      variants === n
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {n === 1 ? "Single draft" : `${n} variants`}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {variants > 1
                  ? `Generates ${variants} distinct drafts to compare — uses ${variants}× the generation cost${provider === "claude" ? " (credit)" : ""}.`
                  : "Generate a single draft."}
              </p>
            </div>

            <Button onClick={submit} disabled={!canSubmit} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {progressLabel
                    ? `${variants > 1 ? `${variants}× · ` : ""}${progressLabel}`
                    : variants > 1
                    ? `Generating ${variants} variants…`
                    : "Researching & writing…"}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {variants > 1 ? `Generate ${variants} variants` : "Generate draft"}
                </>
              )}
            </Button>

            {generating && (
              <div className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <p className="text-sm text-muted-foreground">
                  4-agent pipeline running — research → write → critique → humanize…
                </p>
              </div>
            )}
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
}
