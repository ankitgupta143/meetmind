"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import UploadMeetingModal from "../upload/UploadMeetingModal";
import ExportDrawer from "../export/ExportDrawer";
import { useAuth } from "@/context/AuthContext";

const AppLayout = ({ children }) => {
  const menuButton = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { loading, isAuthenticated, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      const returnUrl =
        pathname && pathname !== "/dashboard"
          ? `?redirect=${encodeURIComponent(pathname)}`
          : "";
      router.replace(`/login${returnUrl}`);
    } else if (!loading && user && !user.onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [loading, isAuthenticated, user, pathname, router]);

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <p className="text-xs text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-background text-foreground selection:bg-indigo-500/30 selection:text-white">
        <div className="mx-auto flex min-h-dvh max-w-[1800px] items-start gap-0 lg:gap-5 lg:p-5">
          <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} menuButton={menuButton} />

          <div className="flex min-h-dvh min-w-0 flex-1 flex-col lg:min-h-[calc(100dvh-40px)]">
            <Navbar menuButton={menuButton} menuOpen={mobileOpen} onMenuClick={() => setMobileOpen(true)} />

            <motion.main
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="app-content min-w-0 flex-1 overflow-visible border-t border-border bg-background px-3 py-4 sm:px-6 sm:py-6 lg:mt-3 lg:rounded-xl lg:border lg:bg-card lg:p-7"
            >
              {children}
            </motion.main>
          </div>

          <UploadMeetingModal />
          <ExportDrawer />
        </div>
      </div>
    </MotionConfig>
  );
};

export default AppLayout;
