"use client";

import * as React from "react";
import { Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface TimePickerProps {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
  disabled?: boolean;
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * shadcn-style time picker — a popover with two scrollable hour/minute columns.
 * Matches DateTimePicker's styling; a drop-in replacement for native
 * <input type="time"> for recurring schedules with no date component.
 */
export function TimePicker({ hour, minute, onChange, disabled, className }: TimePickerProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn("w-36 justify-start text-left font-normal tabular-nums", className)}
        >
          <Clock className="h-4 w-4" />
          {pad(hour)}:{pad(minute)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          Time
        </div>
        <div className="flex">
          <TimeColumn values={HOURS} selected={hour} onSelect={(h) => onChange(h, minute)} />
          <TimeColumn values={MINUTES} selected={minute} onSelect={(m) => onChange(hour, m)} />
        </div>
        <div className="flex justify-end border-t p-2">
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TimeColumn({
  values,
  selected,
  onSelect,
}: {
  values: number[];
  selected: number;
  onSelect: (v: number) => void;
}) {
  const activeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center" });
  }, [selected]);

  return (
    <div className="flex max-h-[232px] w-14 flex-col gap-1 overflow-y-auto p-1">
      {values.map((v) => (
        <Button
          key={v}
          ref={selected === v ? activeRef : undefined}
          type="button"
          variant={selected === v ? "default" : "ghost"}
          size="sm"
          className="shrink-0 justify-center px-0 text-xs tabular-nums"
          onClick={() => onSelect(v)}
        >
          {String(v).padStart(2, "0")}
        </Button>
      ))}
    </div>
  );
}
