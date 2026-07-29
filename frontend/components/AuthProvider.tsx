"use client";

import React, { createContext, useContext, useEffect, ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { initializeAuth, login as loginAction, logout as logoutAction, selectHasRole } from "@/lib/authSlice";
import type { UserRole } from "@/lib/authSlice";

interface AuthContextType {
  user: {
    id: string;
    tenantId: string;
    email: string;
    role: UserRole;
    employeeId?: string;
  } | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const loading = useAppSelector((state) => state.auth.loading);

  useEffect(() => {
    dispatch(initializeAuth());
  }, [dispatch]);

  const login = async (email: string, password: string) => {
    await dispatch(loginAction(email, password));
  };

  const logout = () => {
    dispatch(logoutAction());
  };

  const hasRole = (roles: UserRole | UserRole[]) => {
    return useAppSelector((state) => selectHasRole(state, roles));
  };

  const value = {
    user,
    loading,
    login,
    logout,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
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

export function useAuthState() {
  const user = useAppSelector((state) => state.auth.user);
  const loading = useAppSelector((state) => state.auth.loading);
  return { user, loading };
}