"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DateTimePicker } from "@/components/ui/date-time-picker";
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

function initialDate(iso: string | null): Date {
  return iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
}

export default function RescheduleDialog({
  current,
  onConfirm,
  onClose,
  title = "Reschedule post",
  description = "Pick a new date and time to publish.",
}: RescheduleDialogProps) {
  const [value, setValue] = useState<Date | null>(initialDate(current));
  const [busy, setBusy] = useState(false);
  const minDate = new Date(Date.now() + 60 * 1000);

  const confirm = async () => {
    if (!value) return;
    setBusy(true);
    try {
      await onConfirm(value.toISOString());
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
          <Label>Publish at</Label>
          <DateTimePicker
            value={value}
            onChange={setValue}
            minDate={minDate}
            disabled={busy}
            modal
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
