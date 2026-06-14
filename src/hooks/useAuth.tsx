"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  fetchMe,
  login as apiLogin,
  register as apiRegister,
  refreshAuth,
  logout as apiLogout,
  UserInfo,
  getLinkedInConnectUrl,
} from "@/lib/api";

interface AuthContextValue {
  isAuthenticated: boolean;
  checking: boolean;
  user: UserInfo | null;
  recheck: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    name: string,
    password: string,
    registerSecret: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  linkLinkedIn: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);

  const recheck = useCallback(async () => {
    try {
      setChecking(true);
      const me = await fetchMe();
      setUser(me);
      setIsAuthenticated(true);
    } catch {
      try {
        const refreshed = await refreshAuth();
        setUser(refreshed);
        setIsAuthenticated(true);
      } catch {
        setUser(null);
        setIsAuthenticated(false);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const userInfo = await apiLogin(email, password);
    setUser(userInfo);
    setIsAuthenticated(true);
  }, []);

  const register = useCallback(
    async (email: string, name: string, password: string, registerSecret: string) => {
      await apiRegister(email, name, password, registerSecret);
      const userInfo = await apiLogin(email, password);
      setUser(userInfo);
      setIsAuthenticated(true);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const linkLinkedIn = useCallback(() => {
    window.location.href = getLinkedInConnectUrl();
  }, []);

  useEffect(() => {
    recheck();
  }, [recheck]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated, checking, user, recheck, login, register, logout, linkLinkedIn }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
