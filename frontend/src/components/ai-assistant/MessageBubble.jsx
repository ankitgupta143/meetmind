"use client";

import { Bot, Copy, RotateCcw, User, Check } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import MarkdownRenderer from "./MarkdownRenderer";
import { MOTION_EASE, SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

export default function MessageBubble({
  message,
  onRegenerate,
}) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const formattedTime = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success("Copied message to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, x: isUser ? 10 : -10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: MOTION_EASE }}
      className={`mb-6 flex gap-2 sm:gap-3.5 ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      {/* Avatar */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          isUser
            ? "bg-indigo-500/20 border border-indigo-500/30 text-indigo-500"
            : "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-600/20"
        }`}
      >
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>

      {/* Message */}
      <div
        className={`max-w-[85%] sm:max-w-[78%] ${
          isUser ? "items-end" : ""
        } flex min-w-0 flex-col wrap-anywhere`}
      >
        {/* Header */}
        <div className="mb-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">
            {isUser ? "You" : "MeetMind Copilot"}
          </span>
          <span>•</span>
          <span className="font-mono">{formattedTime}</span>
        </div>

        {/* Bubble */}
        <div
          className={`rounded-2xl px-4 py-3.5 shadow-sm ${
            isUser
              ? "rounded-tr-none bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
              : "rounded-tl-none border border-border bg-surface-raised text-foreground"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
              {message.content}
            </p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>

        {/* Actions */}
        {!isUser && (
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={copyMessage}
              className="motion-press flex items-center gap-1 rounded-lg border border-border bg-surface-raised px-2 py-1 text-[11px] font-medium text-muted-foreground transition hover:bg-surface-hover hover:text-foreground cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={SPRING_SNAPPY}
                    className="inline-flex items-center gap-1"
                  >
                    <Check size={12} className="text-emerald-500" />
                    <span className="text-emerald-500">Copied</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="inline-flex items-center gap-1"
                  >
                    <Copy size={12} />
                    <span>Copy</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {onRegenerate && (
              <button
                onClick={onRegenerate}
                className="flex items-center gap-1 rounded-lg border border-border bg-surface-raised px-2 py-1 text-[11px] font-medium text-muted-foreground transition hover:bg-surface-hover hover:text-foreground cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
