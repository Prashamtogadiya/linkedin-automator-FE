"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { GenerateBody, GenerateMode, ColorTheme } from "@/lib/api";
import { COLOR_THEME_OPTIONS } from "@/lib/api";
import { Zap, FileText, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";

const POST_TYPES = ["Insight", "How-to", "Hot take", "Story", "Tips", "News reaction"];

interface GenerateFormProps {
  topic: string;
  setTopic: (v: string) => void;
  generating: boolean;
  onGenerate: (body: GenerateBody) => void;
}

export default function GenerateForm({
  topic,
  setTopic,
  generating,
  onGenerate,
}: GenerateFormProps) {
  const [mode, setMode] = useState<GenerateMode>("quick");
  const [postType, setPostType] = useState<string>(POST_TYPES[0]);
  const [brief, setBrief] = useState("");
  const [generateImage, setGenerateImage] = useState(false);
  const [colorTheme, setColorTheme] = useState<ColorTheme>("dark_tech");
  const [brandHandle, setBrandHandle] = useState("");

  const canSubmit =
    topic.trim().length >= 3 &&
    !generating &&
    (mode === "quick" || brief.trim().length >= 10);

  const submit = () => {
    if (!canSubmit) return;
    onGenerate({
      mode,
      topic: topic.trim(),
      ...(mode === "quick" ? { postType } : { brief: brief.trim() }),
      generateImage,
      colorTheme: generateImage ? colorTheme : undefined,
      brandHandle: generateImage && brandHandle.trim() ? brandHandle.trim() : undefined,
    });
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

            {/* Image generation opt-in */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="gen-image-toggle" className="flex items-center gap-1.5 cursor-pointer">
                  <ImageIcon className="h-3.5 w-3.5" />
                  Generate cover image
                </Label>
                <Switch
                  id="gen-image-toggle"
                  checked={generateImage}
                  onCheckedChange={setGenerateImage}
                  disabled={generating}
                />
              </div>

              {generateImage && (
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

            <Button onClick={submit} disabled={!canSubmit} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Researching &amp; writing…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate draft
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
