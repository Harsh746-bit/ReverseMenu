import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import { setUnauthorizedHandler } from "@/services/apiClient";
import type { LoginPayload, UserRole, UserSummary } from "@/types/api";

export interface AuthContextValue {
  user: UserSummary | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "RESTAURANT":
      return "/restaurant";
    case "DELIVERY":
      return "/delivery";
    case "ADMIN":
      return "/admin";
    default:
      return "/";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    try {
      const me = await authService.getMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      cache.clear();
      setUser(null);
    });
    void refreshSession();
  }, [refreshSession, cache]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const data = await authService.login(payload);
      cache.clear();
      setUser(data.user);
      return data.user;
    },
    [cache],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      cache.clear();
      setUser(null);
    }
  }, [cache]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      logout,
      refreshSession,
    }),
    [user, isLoading, login, logout, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
