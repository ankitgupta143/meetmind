"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, QrCode, ShieldAlert, ShieldCheck, Smartphone, X } from "lucide-react";

export default function TwoFactorModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md rounded-3xl border border-white/10 bg-slate-950 p-6 shadow-2xl backdrop-blur-2xl sm:p-7 z-10 text-white"
        >
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Two-Factor Authentication (2FA)</h3>
                <p className="text-xs text-slate-400">
                  Add an extra layer of security to your MeetMind workspace.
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

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-slate-900/60 p-4">
              <div className="flex items-center gap-3">
                <Smartphone className="size-5 text-indigo-400" />
                <div>
                  <p className="text-xs font-bold text-white">Authenticator App (TOTP)</p>
                  <p className="text-[11px] text-slate-400">Google Authenticator, Authy, or 1Password</p>
                </div>
              </div>
              <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                Disabled
              </span>
            </div>

            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-xs text-indigo-200">
              <div className="flex items-start gap-2.5">
                <QrCode className="size-5 shrink-0 text-indigo-400 mt-0.5" />
                <div>
                  <p className="font-bold text-white">Enterprise TOTP Integration</p>
                  <p className="mt-1 leading-relaxed text-indigo-200/90 text-[11px]">
                    Time-based One-Time Passwords (RFC 6238) with QR code provisioning and emergency recovery backup codes is slated for the upcoming enterprise security release.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-slate-900/40 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Current Security Safeguards Active:
              </p>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                  <span>Argon2id cryptographic password hashing</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                  <span>Mandatory Email Verification activation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-emerald-400 shrink-0" />
                  <span>Cross-device session revocation on password update</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex justify-end pt-2 border-t border-white/[0.06]">
            <button
              onClick={onClose}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 transition cursor-pointer"
            >
              Understood
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
