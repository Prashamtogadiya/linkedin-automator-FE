"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { CalendarClock, X, Loader2 } from "lucide-react";

interface RescheduleDialogProps {
  current: string | null;
  onConfirm: (iso: string) => Promise<void>;
  onClose: () => void;
}

function toLocalInput(iso: string | null): string {
  const base = iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
  // adjust to local time for the input value
  const off = base.getTimezoneOffset() * 60000;
  return new Date(base.getTime() - off).toISOString().slice(0, 16);
}

function minDateTime(): string {
  const d = new Date(Date.now() + 60 * 1000);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export default function RescheduleDialog({ current, onConfirm, onClose }: RescheduleDialogProps) {
  const [value, setValue] = useState(toLocalInput(current));
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    if (!value) return;
    setBusy(true);
    try {
      await onConfirm(new Date(value).toISOString());
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0d0d12] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-violet-400" />
            <p className="text-sm font-semibold text-white">Reschedule post</p>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          type="datetime-local"
          value={value}
          min={minDateTime()}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          className="w-full rounded-lg bg-white/5 border border-white/10 text-white/80 text-sm px-3 py-2 focus:outline-none focus:border-violet-500/50 [color-scheme:dark] mb-4"
        />

        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button size="sm" onClick={confirm} disabled={busy || !value} className="gap-2">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
