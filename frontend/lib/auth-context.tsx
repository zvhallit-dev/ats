"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useUser } from "@auth0/nextjs-auth0/client";
import { api, ApiError } from "./api";
import type { AuthedUser } from "./types";

type AuthContextValue = {
  user: AuthedUser | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user: auth0User, isLoading: auth0Loading } = useUser();
  const [user, setUser] = useState<AuthedUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (auth0Loading) return;
    if (!auth0User) {
      setUser(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function sync() {
      try {
        const res = await api.get<{ user: AuthedUser }>("/api/auth/me");
        if (!cancelled) setUser(res.user);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          // First login: link to a pre-seeded row by email, or create a new
          // RECRUITER. The backend ignores any role the client might send.
          try {
            const res = await api.post<{ user: AuthedUser }>("/api/auth/provision", {
              email: auth0User!.email,
              name: auth0User!.name || auth0User!.email,
            });
            if (!cancelled) setUser(res.user);
          } catch {
            if (!cancelled) setUser(null);
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    sync();
    return () => {
      cancelled = true;
    };
  }, [auth0User, auth0Loading]);

  return <AuthContext.Provider value={{ user, loading: loading || auth0Loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { ApiError };
