"use client";

import ResponsiveDialogPanel from "@/components/ui/responsive-dialog-panel";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchActiveSessionsApi,
  revokeAllOtherSessionsApi,
  revokeSessionApi,
} from "../services/settings.service";

export default function ActiveSessionsModal({ isOpen, onClose }) {
  const router = useRouter();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [revokingId, setRevokingId] = useState(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const data = await fetchActiveSessionsApi();
      setSessions(data);
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to load active sessions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;

    queueMicrotask(() => {
      if (isMounted) setLoading(true);
    });

    fetchActiveSessionsApi()
      .then((data) => {
        if (isMounted) setSessions(data);
      })
      .catch((err) => {
        if (isMounted) {
          toast.error(
            err.response?.data?.message || err.message || "Failed to load active sessions."
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const parseUserAgent = (ua) => {
    if (!ua || ua === "Unknown Device") {
      return { browser: "Web Browser", os: "Unknown OS", icon: Laptop };
    }

    let os = "Unknown OS";
    let icon = Laptop;

    if (/Windows/i.test(ua)) os = "Windows";
    else if (/Macintosh|Mac OS/i.test(ua)) os = "macOS";
    else if (/Linux/i.test(ua)) os = "Linux";
    else if (/Android/i.test(ua)) {
      os = "Android";
      icon = Smartphone;
    } else if (/iPhone|iPad|iPod/i.test(ua)) {
      os = "iOS";
      icon = Smartphone;
    }

    let browser = "Browser";
    if (/Edg/i.test(ua)) browser = "Microsoft Edge";
    else if (/Chrome/i.test(ua)) browser = "Google Chrome";
    else if (/Safari/i.test(ua)) browser = "Apple Safari";
    else if (/Firefox/i.test(ua)) browser = "Mozilla Firefox";

    return { browser, os, icon };
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return "Recently";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? "s" : ""} ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  };

  const formatIpAddress = (ip) => {
    if (!ip) return "Unknown IP";
    if (ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1") {
      return "127.0.0.1 (Localhost)";
    }
    if (ip.startsWith("::ffff:")) {
      return ip.replace("::ffff:", "");
    }
    return ip;
  };

  const handleRevokeSession = async (sessionId, isCurrent) => {
    setRevokingId(sessionId);
    try {
      await revokeSessionApi(sessionId);
      if (isCurrent) {
        toast.info("Current session revoked. Logging out...");
        router.push("/login");
        return;
      }
      toast.success("Session revoked successfully.");
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to revoke session.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOthers = async () => {
    setRevokingAll(true);
    try {
      await revokeAllOtherSessionsApi();
      toast.success("All other active sessions have been signed out.");
      await loadSessions();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to revoke other sessions.");
    } finally {
      setRevokingAll(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-hidden="true"
          className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <ResponsiveDialogPanel as={motion.div} label="Active sessions"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="responsive-dialog relative w-full max-w-lg rounded-3xl border border-white/10 bg-slate-950 p-4 sm:p-6 shadow-2xl backdrop-blur-2xl sm:p-7 z-10 text-white"
        >
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                <Laptop className="size-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Active Signed-In Sessions</h3>
                <p className="text-xs text-slate-400">
                  Review and manage the devices currently logged into your MeetMind account.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl p-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Action Bar */}
          <div className="mt-4 flex items-center justify-between border-b border-white/[0.08] pb-3 text-xs">
            <span className="font-semibold text-slate-400">
              {sessions.length} {sessions.length === 1 ? "Session" : "Sessions"} detected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={loadSessions}
                disabled={loading}
                title="Refresh sessions"
                className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              {otherSessionsCount > 0 && (
                <button
                  onClick={handleRevokeAllOthers}
                  disabled={revokingAll || loading}
                  className="flex items-center gap-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 px-3 py-1 font-semibold text-rose-300 hover:bg-rose-500/25 transition cursor-pointer"
                >
                  {revokingAll ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <LogOut className="size-3.5" />
                  )}
                  <span>Sign out others ({otherSessionsCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* Sessions List */}
          <div className="mt-3 max-h-80 overflow-y-auto space-y-2.5 pr-1">
            {loading && sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Loader2 className="size-6 animate-spin text-indigo-400" />
                <span className="mt-2 text-xs">Retrieving active sessions...</span>
              </div>
            ) : sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-slate-400">
                <ShieldAlert className="size-8 text-slate-500" />
                <p className="mt-2 text-xs font-semibold text-slate-300">No active sessions found</p>
                <p className="text-[11px] text-slate-500">Your current session is managed via your access token.</p>
              </div>
            ) : (
              sessions.map((session) => {
                const parsed = parseUserAgent(session.userAgent);
                const DeviceIcon = parsed.icon;
                const isRevoking = revokingId === session.id;

                return (
                  <div
                    key={session.id}
                    className={`flex items-center justify-between rounded-2xl border p-3.5 transition ${
                      session.isCurrent
                        ? "border-emerald-500/30 bg-emerald-500/10 shadow-xs"
                        : "border-white/[0.08] bg-slate-900/60 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex size-10 items-center justify-center rounded-xl border shrink-0 ${
                          session.isCurrent
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                            : "bg-white/5 border-white/10 text-indigo-400"
                        }`}
                      >
                        <DeviceIcon className="size-5" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white">
                            {parsed.browser} on {parsed.os}
                          </p>
                          {session.isCurrent && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              This Device
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          IP: <span className="font-mono text-slate-300">{formatIpAddress(session.ipAddress)}</span> •{" "}
                          Last active: {formatRelativeTime(session.lastUsedAt || session.createdAt)}
                        </p>
                      </div>
                    </div>

                    {!session.isCurrent && (
                      <button
                        onClick={() => handleRevokeSession(session.id, session.isCurrent)}
                        disabled={isRevoking}
                        className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300 transition cursor-pointer"
                      >
                        {isRevoking ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-6 flex justify-end pt-2 border-t border-white/[0.06]">
            <button
              onClick={onClose}
              className="rounded-xl bg-white/10 px-5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </ResponsiveDialogPanel>
      </div>
    </AnimatePresence>
  );
}
