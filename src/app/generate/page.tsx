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
import { generateDraft, deletePost, getApiErrorMessage, type GenerateBody, type Post } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Sparkles, CheckCircle2, AlertTriangle, Plus, ArrowRight } from "lucide-react";

type Done = { action: "published" | "scheduled" } | null;

export default function GeneratePage() {
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  // A/B variants (F7): one or more candidate drafts; activeIdx is the one shown.
  const [drafts, setDrafts] = useState<Post[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done>(null);

  const draft = drafts[activeIdx] ?? null;

  // Best-effort delete of the variants the user didn't keep (DRAFT cleanup).
  const discardOthers = (keepId: string) => {
    for (const d of drafts) {
      if (d.id !== keepId) deletePost(d.id).catch(() => {});
    }
  };

  const handleGenerate = async (body: GenerateBody, variants: number) => {
    setError(null);
    setDone(null);
    setGenerating(true);
    setProgressLabel("Queued");
    try {
      const n = Math.max(1, Math.min(3, variants));
      // Fire N independent pipelines; each draft is its own DRAFT post.
      const results = await Promise.allSettled(
        Array.from({ length: n }, () =>
          generateDraft(body, (p) => setProgressLabel(p.label ? `${p.label}… ${p.progress}%` : `${p.progress}%`))
        )
      );
      const ok = results
        .filter((r): r is PromiseFulfilledResult<Post> => r.status === "fulfilled")
        .map((r) => r.value);
      if (ok.length === 0) {
        const first = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
        throw first?.reason ?? new Error("Generation failed.");
      }
      setDrafts(ok);
      setActiveIdx(0);
      if (ok.length < n) {
        toast.warning(`${ok.length} of ${n} variants generated`, {
          description: "Some variants failed and were skipped.",
        });
      }
    } catch (e) {
      const msg = getApiErrorMessage(e, "Generation failed.");
      setError(msg);
      toast.error("Generation failed", { description: msg });
    } finally {
      setGenerating(false);
      setProgressLabel(null);
    }
  };

  const reset = () => {
    setDrafts([]);
    setActiveIdx(0);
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
        <div className="space-y-4">
          {drafts.length > 1 && (
            <Card>
              <CardContent className="flex flex-wrap items-center gap-2 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Compare variants — pick one to publish:
                </span>
                {drafts.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    aria-pressed={i === activeIdx}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      i === activeIdx
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    Variant {String.fromCharCode(65 + i)}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
          <PostReviewEditor
            key={draft.id}
            draft={draft}
            onDone={(action) => {
              discardOthers(draft.id);
              setDrafts([]);
              setActiveIdx(0);
              setDone({ action });
            }}
            onDiscard={() => {
              discardOthers("");
              reset();
            }}
          />
        </div>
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
            progressLabel={progressLabel}
            onGenerate={handleGenerate}
          />
        </div>
      )}
    </div>
  );
}
