"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { MOTION_EASE, SPRING_BOUNCY } from "@/components/motion/MotionPrimitives";

export default function UploadSuccess({ meeting, onClose }) {
  const router = useRouter();
  const meetingId = meeting?._id || meeting?.id;

  function openMeeting() {
    onClose();
    router.push(`/meetings/${meetingId}`);
  }

  return (
    <div className="p-6 sm:p-10">
      <div className="text-center">
        <div className="relative mx-auto flex size-16 items-center justify-center">
          <motion.span
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.9, ease: MOTION_EASE }}
            className="absolute inset-0 rounded-full border-2 border-emerald-400/60"
          />
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING_BOUNCY}
            className="flex size-16 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30"
          >
            <CheckCircle2 size={36} className="text-emerald-400" />
          </motion.div>
        </div>
        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: MOTION_EASE }}
          className="mt-5 text-2xl font-semibold text-white"
        >
          Meeting recap ready
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16, ease: MOTION_EASE }}
          className="mt-2 text-sm text-slate-400"
        >
          Review the transcript, decisions, and action items before sharing.
        </motion.p>
      </div>
      <div className="mt-8 flex justify-end">
        <button
          type="button"
          onClick={openMeeting}
          disabled={!meetingId}
          className="motion-shimmer motion-press group inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
        >
          Open meeting <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
