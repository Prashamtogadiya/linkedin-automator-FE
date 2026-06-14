"use client";

import { Brand } from "./Brand";
import { NavLinks } from "./NavLinks";
import { LinkedInStatus } from "./LinkedInStatus";
import type { UserInfo } from "@/lib/api";

interface SidebarProps {
  user: UserInfo | null;
  onLinkLinkedIn: () => void;
}

export default function Sidebar({ user, onLinkLinkedIn }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
      <div className="flex h-16 items-center border-b px-5">
        <Brand />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavLinks />
      </div>

      <div className="border-t p-3">
        <LinkedInStatus user={user} onLinkLinkedIn={onLinkLinkedIn} />
      </div>
    </aside>
  );
}
