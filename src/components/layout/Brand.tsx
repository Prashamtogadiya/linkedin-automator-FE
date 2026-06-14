import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Bot className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <p className="font-display text-sm font-semibold text-foreground">LinkedIn AI</p>
        <p className="text-xs text-muted-foreground">Automator</p>
      </div>
    </div>
  );
}
