"use client";

import React, { Suspense } from "react";
import { useAuth } from "@/hooks/useAuth";
import Sidebar from "./Sidebar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Bot, ExternalLink, Loader2 } from "lucide-react";

const LinkedInIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

function ConnectGate({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="relative overflow-hidden max-w-md w-full">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl" />
        <CardHeader className="relative z-10 items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 mx-auto mb-3">
            <Bot className="h-7 w-7 text-violet-400" />
          </div>
          <CardTitle className="text-2xl">LinkedIn AI Automator</CardTitle>
          <CardDescription>
            Connect your LinkedIn account to research, generate, schedule, and publish
            AI-crafted posts.
          </CardDescription>
        </CardHeader>
        <CardContent className="relative z-10">
          <Button
            onClick={onConnect}
            className="w-full gap-2 bg-gradient-to-r from-[#0A66C2] to-[#004182] hover:brightness-110 border-0"
          >
            <LinkedInIcon className="h-4 w-4" />
            Authorize LinkedIn
            <ExternalLink className="h-3.5 w-3.5 opacity-50" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, checking, linkedinUserId, logout, connect } = useAuth();

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 text-violet-400 animate-spin" />
          <p className="text-sm text-white/30">Loading…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <ConnectGate onConnect={connect} />;
  }

  return (
    <div className="min-h-screen">
      <Sidebar linkedinUserId={linkedinUserId} onLogout={logout} />
      <div className="lg:pl-64">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">{children}</div>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-violet-400 animate-spin" />
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
