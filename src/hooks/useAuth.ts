"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchMe, logout as apiLogout } from "@/lib/api";

interface UseAuthReturn {
  isAuthenticated: boolean;
  checking: boolean;
  linkedinUserId: string | null;
  recheck: () => Promise<void>;
  logout: () => Promise<void>;
  connect: () => void;
}

export function useAuth(): UseAuthReturn {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [linkedinUserId, setLinkedinUserId] = useState<string | null>(null);

  const recheck = useCallback(async () => {
    try {
      setChecking(true);
      const me = await fetchMe();
      setLinkedinUserId(me.linkedinUserId);
      setIsAuthenticated(true);
    } catch {
      setIsAuthenticated(false);
      setLinkedinUserId(null);
    } finally {
      setChecking(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setIsAuthenticated(false);
      setLinkedinUserId(null);
    }
  }, []);

  const connect = useCallback(() => {
    const clientId = process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID || "";
    const redirectUri = process.env.NEXT_PUBLIC_LINKEDIN_REDIRECT_URI || "";
    const scope = "openid%20profile%20w_member_social";
    window.location.href = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${scope}`;
  }, []);

  useEffect(() => {
    recheck();
  }, [recheck]);

  return { isAuthenticated, checking, linkedinUserId, recheck, logout, connect };
}
