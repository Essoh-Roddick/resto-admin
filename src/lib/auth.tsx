
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, refreshAccessToken, setAccessToken, setAuthLostHandler } from "./api";
import type { User } from "./types";

interface AuthValue {
  user: User | null;
  loading: boolean; // true while we check whether you are already logged in
  setSession: (user: User, accessToken: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On page load, try to restore the session from the refresh cookie.
  useEffect(() => {
    let cancelled = false;
    setAuthLostHandler(() => setUser(null));
    (async () => {
      try {
        const token = await refreshAccessToken();
        if (token) {
          const me = await api<{ user: User }>("/auth/me");
          if (!cancelled) setUser(me.user);
        }
      } catch {
        // Not logged in. That is fine.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setSession = useCallback((u: User, token: string) => {
    setAccessToken(token);
    setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Even if the server call fails, we still leave on this device.
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, setSession, logout }),
    [user, loading, setSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

