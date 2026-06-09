"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GenerateBody, GenerateMode } from "@/lib/api";
import { Zap, FileText, Loader2, Sparkles } from "lucide-react";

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
    });
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-white/[0.06]">
        <button
          onClick={() => setMode("quick")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-colors",
            mode === "quick"
              ? "text-white bg-white/[0.04] border-b-2 border-violet-500"
              : "text-white/40 hover:text-white/70"
          )}
        >
          <Zap className="h-4 w-4" />
          Quick Generate
        </button>
        <button
          onClick={() => setMode("detailed")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-colors",
            mode === "detailed"
              ? "text-white bg-white/[0.04] border-b-2 border-violet-500"
              : "text-white/40 hover:text-white/70"
          )}
        >
          <FileText className="h-4 w-4" />
          Detailed Brief
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
            Topic
          </label>
          <Input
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

        {mode === "quick" ? (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
              Post type
            </label>
            <div className="flex flex-wrap gap-2">
              {POST_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPostType(type)}
                  disabled={generating}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs border transition-colors",
                    postType === type
                      ? "bg-violet-500/20 border-violet-500/40 text-violet-200"
                      : "bg-white/5 border-white/10 text-white/50 hover:text-white/80"
                  )}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
              Your brief
            </label>
            <Textarea
              placeholder="Describe what you want to say, your angle, key points, audience… The AI will research and write around this."
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              disabled={generating}
              className="min-h-[140px]"
            />
            <p className="text-[11px] text-white/30">Minimum 10 characters.</p>
          </div>
        )}

        <Button onClick={submit} disabled={!canSubmit} className="w-full gap-2">
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Researching & writing…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate Draft
            </>
          )}
        </Button>

        {generating && (
          <div className="flex items-center gap-3 rounded-xl bg-violet-500/10 border border-violet-500/20 p-3">
            <div className="relative">
              <div className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
              <div className="absolute inset-0 h-2 w-2 rounded-full bg-violet-400 animate-ping" />
            </div>
            <p className="text-sm text-violet-300/80">
              4-agent pipeline running — research → write → critique → humanize…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
