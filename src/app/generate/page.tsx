"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import TrendingTopics from "@/components/generate/TrendingTopics";
import GenerateForm from "@/components/generate/GenerateForm";
import PostReviewEditor from "@/components/generate/PostReviewEditor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/PageHeader";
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
      const msg = extractError(e);
      setError(msg);
      toast.error("Generation failed", { description: msg });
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
      <PageHeader
        title="Generate a post"
        description="Research, write, critique, and humanize — then review before publishing."
        icon={<Sparkles className="h-5 w-5" />}
      />

      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="h-7 w-7 text-success" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">
                {done.action === "published" ? "Published to LinkedIn" : "Post scheduled"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {done.action === "published"
                  ? "Your post is live on your LinkedIn profile."
                  : "It will publish automatically at the scheduled time."}
              </p>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <Button onClick={reset}>
                <Plus className="h-4 w-4" />
                Generate another
              </Button>
              <Button asChild variant="outline">
                <Link href={done.action === "scheduled" ? "/queue" : "/history"}>
                  {done.action === "scheduled" ? "View queue" : "View history"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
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
        <div className="space-y-6">
          <TrendingTopics onPick={setTopic} />
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <GenerateForm
            topic={topic}
            setTopic={setTopic}
            generating={generating}
            onGenerate={handleGenerate}
          />
        </div>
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
