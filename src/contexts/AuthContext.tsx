"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { demoProfiles } from "@/lib/profiles";
import { setSignedOutHandler, startSync, stopSync } from "@/lib/store";
import { User, UserRole } from "@/types";

export { demoProfiles };

type Status = "loading" | "in" | "out" | "error";
type Account = Pick<User, "id" | "email" | "name" | "role" | "department" | "photoUrl">;

interface AuthContextType {
  user: User;
  status: Status;
  /** Returns an error message, or null when signed in. */
  login: (email: string, password: string, remember: boolean) => Promise<string | null>;
  logout: () => Promise<void>;
  retry: () => void;
  isAuthenticated: boolean;
}

const withAvatar = (account: Account): User => ({
  ...account,
  branchId: "branch-1",
  avatar: account.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join(""),
});

/** Placeholder until the session is known; protected pages render after that. */
const GUEST = withAvatar({ id: "", role: "Hospital Admin", email: "", name: "Guest", department: "", photoUrl: "" });

const AuthContext = createContext<AuthContextType>({
  user: GUEST,
  status: "loading",
  login: async () => null,
  logout: async () => {},
  retry: () => {},
  isAuthenticated: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<{ status: Status; user: User }>({ status: "loading", user: GUEST });

  const signedOut = useCallback(() => {
    stopSync();
    setSession({ status: "out", user: GUEST });
  }, []);

  /** Data is loaded before the app counts as signed in. */
  const enter = useCallback(async (account: Account) => {
    const ok = await startSync();
    setSession({ status: ok ? "in" : "error", user: withAvatar(account) });
    return ok;
  }, []);

  const restore = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const { user } = await response.json();
      if (user) await enter(user);
      else setSession({ status: "out", user: GUEST });
    } catch {
      setSession({ status: "error", user: GUEST });
    }
  }, [enter]);

  useEffect(() => {
    setSignedOutHandler(signedOut);
    queueMicrotask(() => void restore());
  }, [restore, signedOut]);

  const login = async (email: string, password: string, remember: boolean) => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const body = await response.json();
      if (!response.ok) return body.error || "Sign in failed";
      return (await enter(body.user)) ? null : "Signed in, but the data could not be loaded";
    } catch {
      return "No connection to the server";
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    signedOut();
  };

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        status: session.status,
        login,
        logout,
        retry: () => void restore(),
        isAuthenticated: session.status === "in",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export type { UserRole };
export const useAuth = () => useContext(AuthContext);
