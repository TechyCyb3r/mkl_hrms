"use client";

import { createContext, useContext, ReactNode, useEffect } from "react";
import { useAuthStore } from "@/store/auth-store";
import type { User } from "@/types";

type AuthContextType = Record<string, never>;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setUser, setIsAuthenticated, setIsLoading } = useAuthStore();

  useEffect(() => {
    let mounted = true;

    async function hydrateSession() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
        });

        if (!mounted) return;

        if (!response.ok) {
          setUser(null);
          setIsAuthenticated(false);
          return;
        }

        const result = await response.json();
        const user = (result.data?.user ?? result.data) as User | null;

        setUser(user);
        setIsAuthenticated(Boolean(user));
      } catch {
        if (!mounted) return;

        setUser(null);
        setIsAuthenticated(false);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      mounted = false;
    };
  }, [setIsAuthenticated, setIsLoading, setUser]);

  return (
    <AuthContext.Provider value={{}}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
