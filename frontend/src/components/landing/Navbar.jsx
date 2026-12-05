"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, useCloseSheetAt } from "@/components/ui/sheet";
import { Sparkles, ArrowRight, Menu } from "lucide-react";
import { navLinks } from "./constants";
import { MOTION_EASE } from "@/components/motion/MotionPrimitives";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const entryHref = user ? (user.onboardingCompleted ? "/dashboard" : "/onboarding") : "/login";
  const entryLabel = user ? (user.onboardingCompleted ? "Dashboard" : "Continue setup") : "Log in";
  const { scrollY } = useScroll();
  useCloseSheetAt("(min-width: 48rem)", setOpen);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const isScrolled = latest > 16;
    if (isScrolled !== scrolled) {
      setScrolled(isScrolled);
    }
  });

  return (
    <motion.nav
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: MOTION_EASE }}
      aria-label="Public navigation"
      className={`sticky top-0 z-50 border-b transition-all duration-300 backdrop-blur-xl ${
        scrolled
          ? "border-white/[0.12] bg-slate-950/90 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.8)]"
          : "border-white/[0.08] bg-slate-950/75"
      }`}
    >
      {/* Top subtle highlight */}
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-20 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-1.5 font-bold sm:gap-2.5">
          <motion.div
            whileHover={{ rotate: [0, -8, 8, 0], scale: 1.07 }}
            transition={{ duration: 0.4 }}
            className="relative flex size-8 items-center sm:size-10 justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-600/30"
          >
            <Sparkles className="size-5" />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-500"></span>
            </span>
          </motion.div>
          <span className="text-base font-extrabold sm:text-xl tracking-tight text-foreground">
            Meet<span className="text-primary">Mind</span>
          </span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link}
              className="group relative py-1 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
              href={`#${link.toLowerCase().replaceAll(" ", "-")}`}
            >
              <span>{link}</span>
              <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </a>
          ))}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          {!user && (
            <Link
              href="/login"
              className="motion-press hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:bg-white/[0.06] hover:text-foreground sm:block"
            >
              Log in
            </Link>
          )}
          <Link
            href={user ? entryHref : "/register"}
            className="motion-shimmer motion-press group relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 min-h-11 px-2.5 py-2.5 text-xs font-semibold sm:px-5 sm:text-sm text-white shadow-lg shadow-indigo-600/25 transition-all duration-300 hover:shadow-indigo-600/45 hover:-translate-y-0.5"
          >
            <span>{user ? entryLabel : "Start Free"}</span>
            <ArrowRight className="hidden size-4 transition-transform duration-200 sm:block group-hover:translate-x-0.5" />
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              aria-label="Open site menu"
              className="flex size-11 items-center justify-center rounded-xl text-foreground hover:bg-white/10 md:hidden"
            >
              <Menu size={20} />
            </SheetTrigger>
            <SheetContent className="safe-drawer bg-slate-950 p-4 text-foreground md:hidden">
              <SheetTitle className="text-foreground">MeetMind</SheetTitle>
              <nav aria-label="Site sections" className="mt-3 flex flex-col gap-2">
                {navLinks.map((link) => (
                  <a key={link} onClick={() => setOpen(false)} href={`#${link.toLowerCase().replaceAll(" ", "-")}`}
                    className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-white/10">
                    {link}
                  </a>
                ))}
                <Link href={entryHref} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-white/10">
                  {entryLabel}
                </Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </motion.nav>
  );
}
