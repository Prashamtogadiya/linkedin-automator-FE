"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarClock, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DateTimePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  /** Earliest selectable instant. Past days are disabled; result is clamped. */
  minDate?: Date;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  /** Set true when rendered inside a modal Dialog so the popover stays clickable. */
  modal?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

/**
 * shadcn-style date + time picker (Calendar + scrollable time columns) — a
 * drop-in replacement for native <input type="datetime-local">. No browser
 * date/time UI; consistent across browsers and themes.
 */
export function DateTimePicker({
  value,
  onChange,
  minDate,
  disabled,
  placeholder = "Pick date & time",
  className,
  modal = false,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);

  const hour = value ? value.getHours() : 9;
  const minute = value ? value.getMinutes() : 0;

  const commit = (next: Date) => {
    if (minDate && next.getTime() < minDate.getTime()) onChange(new Date(minDate));
    else onChange(next);
  };

  const handleDay = (day: Date | undefined) => {
    if (!day) return;
    const next = new Date(day);
    next.setHours(hour, minute, 0, 0);
    commit(next);
  };

  const handleHour = (h: number) => {
    const next = value ? new Date(value) : new Date();
    next.setHours(h, minute, 0, 0);
    commit(next);
  };

  const handleMinute = (m: number) => {
    const next = value ? new Date(value) : new Date();
    next.setHours(hour, m, 0, 0);
    commit(next);
  };

  // Disable days strictly before minDate's calendar day.
  const minDay = minDate
    ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
    : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen} modal={modal}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          <CalendarClock className="h-4 w-4" />
          {value ? format(value, "PPP 'at' p") : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0"
        align="start"
        collisionPadding={12}
      >
        <div className="sm:flex">
          <Calendar
            mode="single"
            selected={value ?? undefined}
            onSelect={handleDay}
            defaultMonth={value ?? minDate ?? undefined}
            disabled={minDay ? { before: minDay } : undefined}
            showOutsideDays
          />
          <div className="flex flex-col border-t sm:border-l sm:border-t-0">
            <div className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Time
            </div>
            <div className="flex">
              <TimeColumn values={HOURS} selected={hour} onSelect={handleHour} />
              <TimeColumn values={MINUTES} selected={minute} onSelect={handleMinute} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t p-3">
          <span className="text-sm text-muted-foreground">
            {value ? format(value, "PPP 'at' p") : "No time selected"}
          </span>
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
          className="shrink-0 justify-center px-0 text-xs"
          onClick={() => onSelect(v)}
        >
          {String(v).padStart(2, "0")}
        </Button>
      ))}
    </div>
  );
}
