"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { Search, UploadCloud, LogOut, Menu } from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";
import { NotificationDrawer } from "@/components/notifications";
import { useAuth } from "@/context/AuthContext";
import { MOTION_EASE } from "@/components/motion/MotionPrimitives";

const Navbar = ({ onMenuClick, menuButton, menuOpen }) => {
  const router = useRouter();
  const hasPageUpload = ["/dashboard", "/meetings", "/workspace"].includes(usePathname());
  const { setOpen } = useUploadModal();
  const { user, logout } = useAuth();
  const [searchVal, setSearchVal] = useState("");

  const avatarUrl = user?.avatar?.url;

  const avatarInitials =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const handleSearchSubmit = (e) => {
    if (e.key === "Enter" && searchVal.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchVal.trim())}`);
    }
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: MOTION_EASE }}
      className="flex min-h-16 items-center justify-between gap-2 border-b border-border bg-background px-3 sm:px-6 lg:rounded-xl lg:border lg:bg-card"
    >
      {/* Hamburger — mobile/tablet only */}
      <button
        ref={menuButton}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? "app-navigation" : undefined}
        onClick={onMenuClick}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-hover hover:text-foreground lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      {/* Search bar — desktop only */}
      <div className="relative hidden min-w-0 max-w-[440px] flex-1 lg:block">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={17}
        />

        <input
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
          onKeyDown={handleSearchSubmit}
          placeholder="Search meetings, transcripts, action items..."
          className="h-10 w-full rounded-lg border border-border bg-surface-raised pl-10 pr-12 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-indigo-300/50 focus:ring-2 focus:ring-indigo-300/10"
        />

        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          <span>↵</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-4">
        {!hasPageUpload && (
          <button
            onClick={() => setOpen(true)}
            aria-label="Upload meeting"
            className="motion-press group flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg bg-primary px-2.5 py-2.5 sm:px-3.5 text-sm font-semibold text-primary-foreground shadow-md shadow-indigo-600/20 transition-all duration-200 hover:bg-indigo-200 hover:-translate-y-0.5 hover:shadow-indigo-600/35"
          >
            <UploadCloud size={17} className="transition-transform duration-200 group-hover:-translate-y-0.5" />
            <span className="hidden sm:inline">Upload meeting</span>
            <span className="hidden min-[360px]:inline sm:hidden">Upload</span>
          </button>
        )}

        <NotificationDrawer />

        {user && (
          <div className="flex items-center gap-0.5 border-l border-border pl-1 sm:gap-3 sm:pl-4">
            <span className="hidden max-w-28 truncate text-sm font-medium text-foreground xl:block">
              {user.firstName}
            </span>

            {/* Avatar with glowing ring */}
            <Link href="/profile" aria-label="Open profile" className="motion-press relative flex size-11 sm:size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-semibold text-primary ring-2 ring-transparent transition-all duration-200 hover:ring-indigo-400/60 hover:scale-105">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "User Avatar"}
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs">{avatarInitials}</span>
              )}
            </Link>

            <button
              onClick={logout}
              title="Sign Out"
              aria-label="Sign out"
              className="group flex size-11 items-center sm:size-9 justify-center rounded-xl text-slate-400 transition-all duration-200 hover:bg-rose-500/10 hover:text-rose-400 active:scale-95"
            >
              <LogOut size={17} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        )}
      </div>
    </motion.header>
  );
};

export default Navbar;
