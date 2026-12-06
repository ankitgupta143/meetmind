"use client";

import ResponsiveDialogPanel from "@/components/ui/responsive-dialog-panel";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Eye, EyeOff, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { deleteAccountApi } from "../services/settings.service";

export default function DeleteAccountModal({ isOpen, onClose, user }) {
  const { clearAuthSession } = useAuth();
  const isOAuthUser = user?.authProvider && user.authProvider !== "local";

  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleClose = useCallback(() => {
    if (isDeleting) return;
    setConfirmation("");
    setPassword("");
    setShowPassword(false);
    setError("");
    onClose();
  }, [isDeleting, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  const handleDelete = async (e) => {
    e.preventDefault();
    setError("");

    if (confirmation.trim() !== "DELETE") {
      setError('Type "DELETE" exactly to confirm permanent account deletion.');
      return;
    }

    if (!isOAuthUser && !password) {
      setError("Please enter your current password to continue.");
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAccountApi({
        confirmation: confirmation.trim(),
        password: isOAuthUser ? undefined : password,
      });

      toast.success("Your account and workspace data have been permanently deleted.");
      handleClose();
      clearAuthSession();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to delete account. Please verify your details and try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              handleClose();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          <ResponsiveDialogPanel
            as={motion.div}
            label="Delete account"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            className="responsive-dialog relative z-10 w-full max-w-md rounded-3xl border border-rose-500/20 bg-slate-950/95 p-5 shadow-2xl backdrop-blur-2xl sm:p-6"
          >
          <div className="flex items-start justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Account</h3>
                <p className="text-xs text-slate-400">
                  This action is permanent and cannot be undone.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={isDeleting}
              aria-label="Close modal"
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleDelete} className="mt-4 space-y-4">
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-200/90">
              Deleting your account permanently removes your profile, recordings, transcripts, AI
              summaries, action items, saved conversations, integrations, and active sessions.
            </div>

            {!isOAuthUser && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 pr-10 text-xs text-white placeholder-slate-500 outline-none focus:border-rose-500/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Type <span className="font-mono text-rose-300">DELETE</span> to confirm
              </label>
              <input
                type="text"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-rose-500/60"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2.5 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isDeleting || confirmation.trim() !== "DELETE"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Permanently Delete</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </ResponsiveDialogPanel>
        </div>
      )}
    </AnimatePresence>
  );
}
