"use client";

import React, { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import AuthForm from "@/components/auth/AuthForm";

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, checking, user, login, register, logout, linkLinkedIn, recheck } =
    useAuth();
  const searchParams = useSearchParams();
  const handledLinkedIn = useRef(false);

  // Handle the LinkedIn OAuth round-trip result (?linkedin=success|error)
  useEffect(() => {
    const linkedinParam = searchParams.get("linkedin");
    if (!linkedinParam || handledLinkedIn.current) return;
    handledLinkedIn.current = true;

    if (linkedinParam === "success") {
      recheck();
      toast.success("LinkedIn account connected");
    } else {
      const reason = searchParams.get("reason");
      toast.error("Could not connect LinkedIn", { description: reason ?? undefined });
    }

    const url = new URL(window.location.href);
    url.searchParams.delete("linkedin");
    url.searchParams.delete("reason");
    window.history.replaceState({}, "", url.toString());
  }, [searchParams, recheck]);

  if (checking) return <FullScreenLoader />;

  if (!isAuthenticated) {
    return <AuthForm onLogin={login} onRegister={register} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar user={user} onLinkLinkedIn={linkLinkedIn} />
      <div className="lg:pl-64">
        <Topbar user={user} onLogout={logout} onLinkLinkedIn={linkLinkedIn} />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
