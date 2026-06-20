"use client";

import * as React from "react";
import { Wallet, RefreshCw, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fetchCredit, setStartingCredit, type CreditStatus, getApiErrorMessage } from "@/lib/api";

const REFRESH_MS = 60_000;

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function compact(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/**
 * Shared Claude/Anthropic credit indicator. All logged-in users see the same
 * numbers (the app uses one API key). Anthropic has no "balance" endpoint, so
 * spend is self-tracked from each response's token usage; "remaining" subtracts
 * tracked spend from a prepaid amount any user can set here.
 */
export function CreditBadge() {
  const [status, setStatus] = React.useState<CreditStatus | null>(null);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      setLoading(true);
      setStatus(await fetchCredit());
    } catch (err) {
      console.error("Failed to load credit:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    const id = window.setInterval(load, REFRESH_MS);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(id);
    };
  }, [load]);

  const editCredit = React.useCallback(async () => {
    const current = status?.startingCreditUsd ? String(status.startingCreditUsd) : "";
    const raw = window.prompt("Total credit loaded onto the Claude API key (USD):", current);
    if (raw === null) return;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) {
      toast.error("Enter a valid non-negative number.");
      return;
    }
    try {
      setStatus(await setStartingCredit(n));
      toast.success("Credit amount updated.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update credit."));
    }
  }, [status]);

  const remaining = status?.remainingUsd ?? null;
  const spent = status?.totalSpentUsd ?? 0;
  const starting = status?.startingCreditUsd ?? 0;

  // Low-balance warning at <10% of the loaded amount.
  const low = remaining !== null && starting > 0 && remaining < starting * 0.1;

  const label =
    remaining !== null ? `${usd(remaining)} left` : status ? `${usd(spent)} used` : "Credit";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={`h-10 gap-1.5 px-2.5 text-sm font-medium ${low ? "text-destructive" : ""}`}
          aria-label="Claude API credit"
          title="Shared Claude API credit"
        >
          <Wallet className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="font-normal">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Claude API credit</span>
            <button
              onClick={(e) => {
                e.preventDefault();
                load();
              }}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Refresh"
              title="Refresh"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">Shared across all users (one key).</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        <div className="space-y-1.5 px-2 py-1.5 text-sm">
          <Row label="Loaded" value={starting > 0 ? usd(starting) : "not set"} />
          <Row label="Spent" value={usd(spent)} strong />
          <Row
            label="Remaining"
            value={remaining !== null ? usd(remaining) : "—"}
            strong
            className={low ? "text-destructive" : ""}
          />
          <DropdownMenuSeparator />
          <Row label="Posts" value={String(status?.totalPosts ?? 0)} muted />
          <Row
            label="Avg / post"
            value={status ? usd(status.avgCostPerPostUsd) : "—"}
            muted
          />
          <Row
            label="Tokens"
            value={status ? compact(status.totalTokens) : "—"}
            muted
          />
          <Row label="API calls" value={String(status?.totalCalls ?? 0)} muted />
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={editCredit}>
          <Pencil className="h-4 w-4" />
          Set loaded credit
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Row({
  label,
  value,
  strong,
  muted,
  className = "",
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-xs ${muted ? "text-muted-foreground" : "text-foreground"}`}>
        {label}
      </span>
      <span
        className={`tabular-nums ${strong ? "font-semibold" : ""} ${
          muted ? "text-muted-foreground" : "text-foreground"
        } ${className}`}
      >
        {value}
      </span>
    </div>
  );
}
