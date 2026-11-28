"use client";

import { motion } from "framer-motion";
import { Bot } from "lucide-react";
import { MOTION_EASE } from "@/components/motion/MotionPrimitives";

export default function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: MOTION_EASE }}
      className="mb-6 flex gap-4"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-600/25">
        <Bot size={18} className="animate-pulse" />
      </div>

      <div className="rounded-2xl rounded-tl-none border border-border bg-surface-raised px-5 py-4 shadow-xs">
        <p className="mb-3 text-sm font-medium text-foreground">
          MeetMind is analyzing your meeting...
        </p>

        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
              transition={{
                duration: 0.85,
                repeat: Infinity,
                delay: i * 0.14,
                ease: "easeInOut",
              }}
              className="h-2 w-2 rounded-full bg-primary"
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
