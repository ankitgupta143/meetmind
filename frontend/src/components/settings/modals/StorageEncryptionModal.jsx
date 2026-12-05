"use client";

import ResponsiveDialogPanel from "@/components/ui/responsive-dialog-panel";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Cpu, Database, FileCheck, Lock, Shield, X } from "lucide-react";

export default function StorageEncryptionModal({ isOpen, onClose }) {
  if (!isOpen) return null;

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
        <ResponsiveDialogPanel as={motion.div} label="Storage encryption"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="responsive-dialog relative w-full max-w-md rounded-3xl border border-white/10 bg-slate-950 p-4 sm:p-6 shadow-2xl backdrop-blur-2xl sm:p-7 z-10 text-white"
        >
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                <Cpu className="size-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Media & Storage Encryption</h3>
                <p className="text-xs text-slate-400">
                  Comprehensive zero-leak cryptographic protection standards.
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

          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <Shield className="size-4" />
                  <span>Storage Encryption Status:</span>
                </div>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  100% Active
                </span>
              </div>
              <p className="mt-1 text-[11px] text-emerald-200/80">
                All meeting recordings, audio snippets, diarization transcripts, and AI executive summaries are encrypted at rest and in transit.
              </p>
            </div>

            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-slate-900/50 px-4">
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-2.5">
                  <Lock className="size-4 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">At-Rest Media Encryption</p>
                    <p className="text-[11px] text-slate-400">AES-256-GCM cipher standards</p>
                  </div>
                </div>
                <CheckCircle2 className="size-4 text-emerald-400" />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-2.5">
                  <Database className="size-4 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">In-Transit Network Security</p>
                    <p className="text-[11px] text-slate-400">TLS 1.3 Strict Transport Security</p>
                  </div>
                </div>
                <CheckCircle2 className="size-4 text-emerald-400" />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-2.5">
                  <FileCheck className="size-4 text-indigo-400" />
                  <div>
                    <p className="text-xs font-bold text-white">Cryptographic Hash Auditing</p>
                    <p className="text-[11px] text-slate-400">SHA-256 tokens & Argon2id keys</p>
                  </div>
                </div>
                <CheckCircle2 className="size-4 text-emerald-400" />
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end pt-2 border-t border-white/[0.06]">
            <button
              onClick={onClose}
              className="rounded-xl bg-white/10 px-5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </ResponsiveDialogPanel>
      </div>
    </AnimatePresence>
  );
}
