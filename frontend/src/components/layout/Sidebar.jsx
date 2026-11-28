"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sheet, SheetContent, SheetTitle, useCloseSheetAt } from "@/components/ui/sheet";
import { MOTION_EASE, SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  Search,
  Users,
  Settings,
  Puzzle,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Zap,
} from "lucide-react";

const menu = [
  { title: "Dashboard",    href: "/dashboard",    icon: LayoutDashboard },
  { title: "Meetings",     href: "/meetings",     icon: CalendarDays    },
  { title: "AI Assistant", href: "/ai-assistant", icon: Sparkles, badge: "AI" },
  { title: "Search",       href: "/search",       icon: Search          },
  { title: "Workspace",    href: "/workspace",    icon: Users           },
  { title: "Integrations", href: "/integrations", icon: Puzzle          },
];

function SidebarContent({ collapsed, setCollapsed, onClose }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto overscroll-contain">
      {/* Header */}
      <div>
        <div className={`px-4 pt-5 ${collapsed ? "flex flex-col items-center" : ""}`}>
          {collapsed ? (
            <>
                <div className="relative mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-300 text-slate-950">
                <Sparkles size={19} />
              </div>
              <button
                onClick={() => setCollapsed(false)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                title="Expand sidebar"
              >
                <PanelLeftOpen size={18} />
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <Link href="/" onClick={onClose ?? undefined} className="group flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-300 text-slate-950 transition-colors group-hover:bg-indigo-200">
                  <Sparkles size={19} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold tracking-tight text-white">MeetMind</h2>
                  </div>
                  <p className="text-[11px] font-medium text-muted-foreground">AI meeting intelligence</p>
                </div>
              </Link>

              {onClose ? (
                <button
                  onClick={onClose}
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close navigation menu"
                >
                  <X size={18} />
                </button>
              ) : (
                <button
                  onClick={() => setCollapsed(true)}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose size={18} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="mt-8 flex-1 space-y-1.5 px-3">
          {menu.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.title}
                href={item.href}
                aria-label={collapsed ? item.title : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (item.href === "/ai-assistant") {
                    try {
                      sessionStorage.setItem("meetmind_force_new_chat", "true");
                      localStorage.removeItem("meetmind_active_chat_id");
                    } catch (_) {}
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("meetmind:new_chat"));
                    }
                  }
                  onClose?.();
                }}
                className={`relative group flex min-h-11 items-center rounded-xl py-2.5 transition-all duration-200 ${
                  collapsed ? "justify-center px-0" : "gap-3.5 px-3.5"
                } ${
                  isActive
                    ? "text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-sidebar-accent"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebarActivePill"
                    className="absolute inset-0 rounded-lg border border-indigo-300/20 bg-indigo-300/12 shadow-[0_0_20px_-6px_rgba(129,140,248,0.45)]"
                    transition={SPRING_SNAPPY}
                  />
                )}

                <div className="relative z-10 flex items-center justify-center">
                  <item.icon
                    size={19}
                    className={`transition-transform duration-200 ${
                      isActive ? "text-white scale-105" : "text-slate-400 group-hover:text-slate-200 group-hover:scale-110"
                    }`}
                  />
                </div>

                {!collapsed && (
                  <motion.div
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className="relative z-10 flex flex-1 items-center justify-between"
                  >
                    <span className="text-sm">{item.title}</span>
                    {item.badge && (
                      <span className="rounded-full bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                        {item.badge}
                      </span>
                    )}
                  </motion.div>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="px-3 pb-4">
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: "auto", marginBottom: 12 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.22, ease: MOTION_EASE }}
              className="overflow-hidden rounded-xl border border-border bg-surface-raised p-3.5"
            >
              <div className="flex items-center gap-2 text-foreground">
                <Zap size={15} className="text-indigo-300 animate-pulse" />
                <span className="text-xs font-semibold">AI Copilot Ready</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                Auto-diarization & sentiment analytics active.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="border-t border-border pt-3">
          <Link
            href="/settings"
            aria-label={collapsed ? "Settings" : undefined}
            aria-current={pathname === "/settings" ? "page" : undefined}
            onClick={onClose ?? undefined}
            className={`relative group flex items-center rounded-xl py-2.5 transition-all duration-200 ${
              collapsed ? "justify-center px-0" : "gap-3.5 px-3.5"
            } ${
              pathname === "/settings"
                ? "text-foreground font-medium"
                : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            {pathname === "/settings" && (
              <motion.div
                layoutId="sidebarActivePill"
                className="absolute inset-0 rounded-lg border border-indigo-300/20 bg-indigo-300/12 shadow-[0_0_20px_-6px_rgba(129,140,248,0.45)]"
                transition={SPRING_SNAPPY}
              />
            )}
            <Settings
              size={19}
              className={`relative z-10 transition-transform duration-300 group-hover:rotate-90 ${
                pathname === "/settings" ? "text-white" : "text-slate-400 group-hover:text-white"
              }`}
            />
            {!collapsed && <span className="relative z-10 text-sm font-medium">Settings</span>}
          </Link>
        </div>
      </div>
    </div>
  );
}

const Sidebar = ({ mobileOpen, setMobileOpen, menuButton }) => {
  const [collapsed, setCollapsed] = useState(false);

  useCloseSheetAt("(min-width: 64rem)", setMobileOpen);

  return (
    <>
      {/* Desktop sidebar - instant snappy toggle */}
      <aside
        data-app-sidebar={collapsed ? "collapsed" : "expanded"}
        className={`sticky top-5 self-start hidden h-[calc(100dvh-40px)] flex-shrink-0 rounded-xl border border-border bg-sidebar p-2 text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:flex lg:flex-col ${
          collapsed ? "w-20" : "w-[260px]"
        }`}
      >
        <SidebarContent
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          onClose={null}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          id="app-navigation"
          side="left"
          showCloseButton={false}
          finalFocus={menuButton}
          className="safe-drawer gap-0 bg-sidebar p-2 text-sidebar-foreground data-[side=left]:w-[min(18rem,calc(100%-2rem))] lg:hidden"
        >
          <SheetTitle className="sr-only">Application navigation</SheetTitle>
          <SidebarContent collapsed={false} onClose={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
};

export default Sidebar;
