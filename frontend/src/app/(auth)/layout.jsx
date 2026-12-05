"use client";

import { usePathname } from "next/navigation";
import AuthLayout from "@/components/auth/AuthLayout";
import { LoadingState } from "@/components/ui/loading-state";
import { useAuth } from "@/context/AuthContext";

export default function AuthenticationLayout({ children }) {
  const pathname = usePathname();
  const { loading, isAuthenticated } = useAuth();
  const isGuestPage = pathname === "/login" || pathname === "/register";

  if (isGuestPage && (loading || isAuthenticated)) {
    return <LoadingState fullscreen message="Opening MeetMind…" />;
  }

  return <AuthLayout>{children}</AuthLayout>;
}
