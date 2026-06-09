"use client";

import React, { useState } from "react";
import Link from "next/link";
import TrendingTopics from "@/components/generate/TrendingTopics";
import GenerateForm from "@/components/generate/GenerateForm";
import PostReviewEditor from "@/components/generate/PostReviewEditor";
import { Button } from "@/components/ui/button";
import { generateDraft, type GenerateBody, type Post } from "@/lib/api";
import { Sparkles, CheckCircle2, AlertTriangle, Plus, ArrowRight } from "lucide-react";

type Done = { action: "published" | "scheduled" } | null;

export default function GeneratePage() {
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done>(null);

  const handleGenerate = async (body: GenerateBody) => {
    setError(null);
    setDone(null);
    setGenerating(true);
    try {
      const post = await generateDraft(body);
      setDraft(post);
    } catch (e) {
      setError(extractError(e));
    } finally {
      setGenerating(false);
    }
  };

  const reset = () => {
    setDraft(null);
    setDone(null);
    setError(null);
    setTopic("");
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-violet-400" />
          Generate a Post
        </h1>
        <p className="text-sm text-white/40 mt-1">
          Research, write, critique, and humanize — then review before publishing.
        </p>
      </header>

      {done ? (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
          <p className="text-lg font-semibold text-white">
            {done.action === "published" ? "Published to LinkedIn" : "Post scheduled"}
          </p>
          <p className="text-sm text-white/40 mt-1">
            {done.action === "published"
              ? "Your post is live on your LinkedIn profile."
              : "It will publish automatically at the scheduled time."}
          </p>
          <div className="flex items-center justify-center gap-2 mt-5">
            <Button onClick={reset} className="gap-2">
              <Plus className="h-4 w-4" />
              Generate another
            </Button>
            <Link href={done.action === "scheduled" ? "/queue" : "/history"}>
              <Button variant="secondary" className="gap-2">
                {done.action === "scheduled" ? "View queue" : "View history"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      ) : draft ? (
        <PostReviewEditor
          draft={draft}
          onDone={(action) => {
            setDraft(null);
            setDone({ action });
          }}
          onDiscard={reset}
        />
      ) : (
        <>
          <TrendingTopics onPick={setTopic} />
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/20 p-3">
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-sm text-red-300/90">{error}</p>
            </div>
          )}
          <GenerateForm
            topic={topic}
            setTopic={setTopic}
            generating={generating}
            onGenerate={handleGenerate}
          />
        </>
      )}
    </div>
  );
}

function extractError(e: unknown): string {
  if (typeof e === "object" && e !== null && "response" in e) {
    const resp = (e as { response?: { data?: { message?: string; error?: string } } }).response;
    return resp?.data?.error || resp?.data?.message || "Generation failed.";
  }
  return e instanceof Error ? e.message : "Generation failed.";
}
