"use client";

import { CheckCircle2, AlertCircle, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { UserInfo } from "@/lib/api";

interface LinkedInStatusProps {
  user: UserInfo | null;
  onLinkLinkedIn: () => void;
}

export function LinkedInStatus({ user, onLinkLinkedIn }: LinkedInStatusProps) {
  if (user?.hasLinkedIn) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-3 py-2">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-success">LinkedIn connected</p>
          <p className="truncate text-[10px] text-success/70">{user.linkedinUserId}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 rounded-lg border border-warning/20 bg-warning/10 px-3 py-2">
        <AlertCircle className="h-4 w-4 shrink-0 text-warning" />
        <p className="text-xs font-medium text-warning">LinkedIn not connected</p>
      </div>
      <Button onClick={onLinkLinkedIn} variant="outline" size="sm" className="w-full">
        <Link2 className="h-3.5 w-3.5" />
        Connect LinkedIn
      </Button>
    </div>
  );
}
