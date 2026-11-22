"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import api, { setAccessToken, refreshSession } from "@/lib/api";

const AuthContext = createContext();

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/onboarding",
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Check user session on mount
  useEffect(() => {
    async function checkSession() {
      try {
        await refreshSession(false);
        const response = await api.get("/users/me");
        if (response.data?.success) {
          setUser(response.data.data.user);
        }
      } catch (error) {
        setUser(null);
        setAccessToken("");
      } finally {
        setLoading(false);
      }
    }

    checkSession();
  }, []);

  // Sync user accent color to DOM
  useEffect(() => {
    if (user?.settings?.appearance?.accentColor) {
      const accent = user.settings.appearance.accentColor;
      try {
        localStorage.setItem("meetmind_accent_color", accent);
      } catch (_) {}
      document.documentElement.setAttribute("data-accent", accent);
    }
  }, [user]);

  // Route guard effect: redirect unauthenticated users to login, and authenticated users away from auth pages
  useEffect(() => {
    if (loading) return;

    const isPublic =
      PUBLIC_ROUTES.includes(pathname) ||
      pathname?.startsWith("/reset-password") ||
      pathname?.startsWith("/verify-email");

    if (!user && !isPublic) {
      const returnUrl =
        pathname && pathname !== "/dashboard"
          ? `?redirect=${encodeURIComponent(pathname)}`
          : "";
      router.replace(`/login${returnUrl}`);
    } else if (user && (pathname === "/login" || pathname === "/register")) {
      router.replace("/dashboard");
    }
  }, [user, loading, pathname, router]);

  // Listen for global logout events triggered by interceptor auth failures
  useEffect(() => {
    const handleGlobalLogout = () => {
      setUser(null);
      setAccessToken("");
      const isPublic =
        PUBLIC_ROUTES.includes(pathname) ||
        pathname?.startsWith("/reset-password") ||
        pathname?.startsWith("/verify-email");
      if (!isPublic) {
        const returnUrl =
          pathname && pathname !== "/dashboard"
            ? `?redirect=${encodeURIComponent(pathname)}`
            : "";
        router.replace(`/login${returnUrl}`);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("auth:logout", handleGlobalLogout);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("auth:logout", handleGlobalLogout);
      }
    };
  }, [pathname, router]);

  // Login handler
  const login = async (email, password) => {
    try {
      const response = await api.post("/auth/login", { email, password });
      
      if (response.data?.success) {
        if (response.data.requiresTwoFactor) {
          return {
            requiresTwoFactor: true,
            twoFactorToken: response.data.data?.twoFactorToken,
            message: response.data.message,
          };
        }
        const { accessToken, user: userData } = response.data.data;
        setAccessToken(accessToken);
        setUser(userData);
        return { success: true, message: response.data.message };
      }
    } catch (error) {
      const message = error.response?.data?.message || "Login failed. Please check your credentials.";
      throw new Error(message);
    }
  };

  // Complete 2FA Login
  const completeTwoFactorLogin = async ({ twoFactorToken, code }) => {
    try {
      const response = await api.post("/auth/2fa/login", { twoFactorToken, code });
      if (response.data?.success) {
        const { accessToken, user: userData } = response.data.data;
        setAccessToken(accessToken);
        setUser(userData);
        return { success: true, message: response.data.message };
      }
    } catch (error) {
      const message = error.response?.data?.message || "Two-factor verification failed.";
      throw new Error(message);
    }
  };

  // Register handler
  const register = async (userData) => {
    try {
      const response = await api.post("/auth/register", userData);
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message || "Registration failed.";
      throw new Error(message);
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout request to backend failed:", error);
    } finally {
      // Always clear local state even if backend request fails
      setUser(null);
      setAccessToken("");
      toast.success("Logged out successfully");
      router.push("/");
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        completeTwoFactorLogin,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
