"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, LogOut, User as UserIcon, Settings, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { Brand } from "./Brand";
import { NavLinks } from "./NavLinks";
import { LinkedInStatus } from "./LinkedInStatus";
import { CreditBadge } from "./CreditBadge";
import type { UserInfo } from "@/lib/api";

interface TopbarProps {
  user: UserInfo | null;
  onLogout: () => void;
  onLinkLinkedIn: () => void;
}

function initials(name?: string): string {
  if (!name) return "U";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Topbar({ user, onLogout, onLinkLinkedIn }: TopbarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      {/* Mobile menu */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex w-72 flex-col p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center border-b px-5">
            <Brand />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="border-t p-3">
            <LinkedInStatus user={user} onLinkLinkedIn={onLinkLinkedIn} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Brand on mobile */}
      <div className="lg:hidden">
        <Brand />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <CreditBadge />
        {/* beUI circle theme toggle — quick light/dark flip with a View
            Transition circular reveal. The ThemeSwitcher dropdown below stays
            for system mode + accent/surface pickers (no functionality lost). */}
        <ThemeToggle
          variant="circle"
          start="bottom-up"
          className="h-10 w-10 rounded-md border border-input bg-background transition-colors hover:bg-accent hover:text-accent-foreground"
          iconClassName="h-4 w-4"
        />
        <ThemeSwitcher />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Account menu">
              <Avatar className="h-8 w-8">
                <AvatarFallback>{initials(user?.name)}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[120px] truncate text-sm font-medium sm:inline">
                {user?.name ?? "Account"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="text-sm font-medium text-foreground">{user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            {!user?.hasLinkedIn && (
              <DropdownMenuItem onClick={onLinkLinkedIn}>
                <Link2 className="h-4 w-4" />
                Connect LinkedIn
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onLogout}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
