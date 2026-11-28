"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, FileText, ListChecks, MessageSquare } from "lucide-react";
import {
  SpotlightCard,
  LiveEqualizer,
  MOTION_EASE,
  SPRING_SNAPPY,
} from "@/components/motion/MotionPrimitives";

const views = [
  { name: "Recap", icon: FileText },
  { name: "Transcript", icon: MessageSquare },
  { name: "Action items", icon: ListChecks },
];

export default function ProductPreview() {
  const [view, setView] = useState("Recap");

  return (
    <SpotlightCard
      hoverLift={false}
      spotlightColor="rgba(129, 140, 248, 0.18)"
      as="figure"
      className="min-w-0 rounded-3xl border border-border bg-gradient-to-br from-primary/20 via-card to-primary/10 p-3 shadow-2xl shadow-indigo-950/20 sm:p-5"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg">
        <header className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-5">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Example meeting</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">Product launch sync</h2>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">
            <LiveEqualizer active bars={3} barClassName="bg-emerald-400" className="h-3" />
            <span>AI Ready</span>
          </div>
        </header>
        <div role="group" aria-label="Meeting preview view" className="flex flex-wrap gap-1 border-b border-border px-2 py-2 sm:px-4">
          {views.map(({ name, icon: Icon }) => {
            const active = view === name;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onClick={() => setView(name)}
                className={`motion-press relative inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm ${
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="productPreviewTabPill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-primary shadow-sm"
                  />
                )}
                <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
                <span className="relative z-10">{name}</span>
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="min-h-52 p-4 text-sm leading-relaxed sm:p-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: MOTION_EASE }}
              className="space-y-4"
            >
              {view === "Recap" && (
                <>
                  <div>
                    <h3 className="font-semibold">Executive summary</h3>
                    <p className="mt-1 text-muted-foreground">The team agreed to run a small beta before opening the launch to all customers.</p>
                  </div>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.08, duration: 0.28, ease: MOTION_EASE }}
                    className="rounded-xl border border-border bg-muted p-3"
                  >
                    <h3 className="flex items-center gap-2 font-semibold">
                      <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
                      Key decision
                    </h3>
                    <p className="mt-1 text-muted-foreground">Invite 20 existing customers to the first beta.</p>
                  </motion.div>
                </>
              )}
              {view === "Transcript" && (
                <ol className="space-y-3">
                  <motion.li
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <p className="font-semibold">Maya Chen <span className="ml-1 font-mono text-xs text-primary">04:12</span></p>
                    <p className="text-muted-foreground">Let’s invite 20 existing customers for the first beta.</p>
                  </motion.li>
                  <motion.li
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: 0.07 }}
                    className="border-t border-border pt-3"
                  >
                    <p className="font-semibold">Jordan Lee <span className="ml-1 font-mono text-xs text-primary">04:28</span></p>
                    <p className="text-muted-foreground">I’ll send the revised launch plan by Friday.</p>
                  </motion.li>
                </ol>
              )}
              {view === "Action items" && (
                <ul className="space-y-3">
                  <motion.li
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24 }}
                    className="rounded-xl border border-border bg-muted p-3"
                  >
                    <p className="font-semibold">Send the revised launch plan</p>
                    <p className="text-muted-foreground">Jordan Lee · Due Friday</p>
                  </motion.li>
                  <motion.li
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: 0.07 }}
                    className="rounded-xl border border-border bg-muted p-3"
                  >
                    <p className="font-semibold">Draft the beta invite list</p>
                    <p className="text-muted-foreground">Maya Chen</p>
                  </motion.li>
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </SpotlightCard>
  );
}
