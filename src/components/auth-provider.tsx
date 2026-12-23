"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { signOut as firebaseSignOut } from "firebase/auth";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  enrolledCount: number;
  isLoading: boolean;
  refreshSession: () => Promise<void>;
  setSessionState: (user: User | null, enrolledCount: number) => void;
  adjustEnrolledCount: (delta: number) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [enrolledCount, setEnrolledCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiClient.api.v1.auth.me.$get();
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setEnrolledCount(data.enrolledCount);
      }
    } catch (err) {
      console.error("Failed to load session", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setSessionState = useCallback((nextUser: User | null, nextCount: number) => {
    setUser(nextUser);
    setEnrolledCount(nextCount);
  }, []);

  const adjustEnrolledCount = useCallback((delta: number) => {
    setEnrolledCount((prev) => Math.max(0, prev + delta));
  }, []);

  const logout = useCallback(async () => {
    const fbAuth = getFirebaseAuth();
    await Promise.allSettled([
      fbAuth ? firebaseSignOut(fbAuth) : Promise.resolve(),
      apiClient.api.v1.auth.logout.$post(),
    ]);
    setUser(null);
    setEnrolledCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        enrolledCount,
        isLoading,
        refreshSession,
        setSessionState,
        adjustEnrolledCount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
