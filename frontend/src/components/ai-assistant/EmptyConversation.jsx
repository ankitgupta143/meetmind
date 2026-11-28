"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { FloatingElement, Reveal, SPRING_BOUNCY } from "@/components/motion/MotionPrimitives";

export default function EmptyConversation() {
  return (
    <Reveal mode="mount" className="mx-auto max-w-xl text-center py-2 sm:py-3">
      <FloatingElement amplitude={4} duration={4}>
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING_BOUNCY}
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/25 bg-indigo-500/15 text-primary shadow-md shadow-indigo-500/15"
        >
          <Sparkles size={22} />
        </motion.div>
      </FloatingElement>

      <h2 className="mt-3 text-lg font-bold tracking-tight text-foreground sm:text-xl">
        Ask anything about this meeting
      </h2>

      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-lg mx-auto">
        MeetMind Copilot can summarize key points, analyze controversial topics, draft follow-up emails, and explain decisions with exact timestamp references.
      </p>
    </Reveal>
  );
}
