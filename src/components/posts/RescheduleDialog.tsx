"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

interface RescheduleDialogProps {
  current: string | null;
  onConfirm: (iso: string) => Promise<void>;
  onClose: () => void;
  title?: string;
  description?: string;
}

function toLocalInput(iso: string | null): string {
  const base = iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
  const off = base.getTimezoneOffset() * 60000;
  return new Date(base.getTime() - off).toISOString().slice(0, 16);
}

function minDateTime(): string {
  const d = new Date(Date.now() + 60 * 1000);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export default function RescheduleDialog({ current, onConfirm, onClose, title = "Reschedule post", description = "Pick a new date and time to publish." }: RescheduleDialogProps) {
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
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor="reschedule-at">Publish at</Label>
          <Input
            id="reschedule-at"
            type="datetime-local"
            value={value}
            min={minDateTime()}
            onChange={(e) => setValue(e.target.value)}
            disabled={busy}
          />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={busy || !value}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
