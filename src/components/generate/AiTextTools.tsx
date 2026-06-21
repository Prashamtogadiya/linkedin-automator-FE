"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  generateHooks,
  transformText,
  getAiProvider,
  getApiErrorMessage,
  type TransformAction,
} from "@/lib/api";
import {
  Wand2,
  Scissors,
  Zap,
  MessageSquarePlus,
  SpellCheck,
  Maximize2,
  Briefcase,
  Smile,
  Loader2,
  ChevronDown,
  Sparkles,
  Plus,
  Undo2,
  AlignLeft,
} from "lucide-react";

interface AiTextToolsProps {
  value: string;
  onChange: (v: string) => void;
  topic: string;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  disabled?: boolean;
}

const PRIMARY: { action: TransformAction; label: string; icon: React.ElementType }[] = [
  { action: "format", label: "Format", icon: AlignLeft },
  { action: "punch_up", label: "Punch up", icon: Zap },
  { action: "shorten", label: "Shorten", icon: Scissors },
  { action: "add_cta", label: "Add CTA", icon: MessageSquarePlus },
  { action: "fix_grammar", label: "Fix grammar", icon: SpellCheck },
];

const MORE: { action: TransformAction; label: string; icon: React.ElementType }[] = [
  { action: "expand", label: "Expand", icon: Maximize2 },
  { action: "professional", label: "More professional", icon: Briefcase },
  { action: "casual", label: "More casual", icon: Smile },
];

export default function AiTextTools({
  value,
  onChange,
  topic,
  textareaRef,
  disabled,
}: AiTextToolsProps) {
  const [busy, setBusy] = useState<TransformAction | null>(null);
  const [hooksOpen, setHooksOpen] = useState(false);
  const [hooksLoading, setHooksLoading] = useState(false);
  const [hooks, setHooks] = useState<string[]>([]);
  // Snapshots taken before each AI change, so AI edits (and only AI edits) can be undone.
  const [history, setHistory] = useState<string[]>([]);

  const anyBusy = busy !== null || hooksLoading;

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      onChange(h[h.length - 1]);
      return h.slice(0, -1);
    });
    toast.success("Reverted last AI change");
  };

  const runTransform = async (action: TransformAction) => {
    const el = textareaRef.current;
    const hasSelection = el && el.selectionStart !== el.selectionEnd;
    const start = el?.selectionStart ?? 0;
    const end = el?.selectionEnd ?? 0;
    const target = hasSelection ? value.slice(start, end) : value;

    if (!target.trim()) {
      toast.error("Nothing to rewrite", { description: "Add some text first." });
      return;
    }

    setBusy(action);
    const before = value;
    try {
      const result = await transformText(target, action, getAiProvider());
      const next = hasSelection ? value.slice(0, start) + result + value.slice(end) : result;
      setHistory((h) => [...h, before]);
      onChange(next);
      toast.success(
        hasSelection ? "Selection rewritten" : "Post rewritten",
        { description: PRIMARY.concat(MORE).find((p) => p.action === action)?.label }
      );
    } catch (e) {
      toast.error("AI rewrite failed", { description: getApiErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const loadHooks = async () => {
    setHooksOpen(true);
    if (hooks.length > 0) return;
    if (!topic.trim()) {
      toast.error("No topic", { description: "Hooks need a topic." });
      return;
    }
    setHooksLoading(true);
    try {
      setHooks(await generateHooks(topic, undefined, getAiProvider()));
    } catch (e) {
      toast.error("Could not generate hooks", { description: getApiErrorMessage(e) });
      setHooksOpen(false);
    } finally {
      setHooksLoading(false);
    }
  };

  const useHook = (hook: string) => {
    // Prepend the hook as the opening line(s).
    const body = value.trim();
    setHistory((h) => [...h, value]);
    onChange(body ? `${hook}\n\n${body}` : hook);
    setHooksOpen(false);
    toast.success("Hook added to top");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <Wand2 className="h-3.5 w-3.5 text-primary" />
          AI
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || anyBusy}
          onClick={loadHooks}
        >
          {hooksLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Hooks
        </Button>

        {PRIMARY.map(({ action, label, icon: Icon }) => (
          <Button
            key={action}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || anyBusy}
            onClick={() => runTransform(action)}
          >
            {busy === action ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
            {label}
          </Button>
        ))}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={disabled || anyBusy}>
              More
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {MORE.map(({ action, label, icon: Icon }) => (
              <DropdownMenuItem key={action} onClick={() => runTransform(action)} disabled={anyBusy}>
                <Icon className="h-4 w-4" />
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {history.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || anyBusy}
            onClick={undo}
            className="text-muted-foreground"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Select text to rewrite just that part — otherwise the whole post is rewritten.
      </p>

      {hooksOpen && (
        <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground">Pick a hook</span>
            <button
              type="button"
              onClick={() => setHooksOpen(false)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Close
            </button>
          </div>
          {hooksLoading ? (
            <p className="py-2 text-xs text-muted-foreground">Generating hooks…</p>
          ) : hooks.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">No hooks.</p>
          ) : (
            <ul className="space-y-1.5">
              {hooks.map((h, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => useHook(h)}
                    className="group flex w-full items-start gap-2 rounded-md border border-transparent bg-background p-2 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
                    <span className="text-foreground/90">{h}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
