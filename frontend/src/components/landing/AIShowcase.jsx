"use client";

import { Bot, Quote } from "lucide-react";
import { motion } from "framer-motion";
import {
  Reveal,
  SpotlightCard,
  MOTION_EASE,
} from "@/components/motion/MotionPrimitives";

export default function AIShowcase() {
  return (
    <section className="border-y border-border bg-card py-14 sm:py-20 overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 sm:gap-10 sm:px-6 lg:grid-cols-2 lg:gap-12">
        <Reveal x={-20} y={0} className="min-w-0">
          <h2 className="max-w-lg text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            Find the answer in the meeting
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
            Ask what was decided or who took an action item. When the assistant cites a transcript excerpt, open the
            source to check what was said before sharing the follow-up.
          </p>
        </Reveal>

        <Reveal x={20} y={0} delay={0.1}>
          <SpotlightCard
            as="figure"
            hoverLift={false}
            spotlightColor="rgba(99, 102, 241, 0.16)"
            className="min-w-0 rounded-3xl border border-border bg-gradient-to-br from-primary/15 to-muted p-3 shadow-xl sm:p-5"
          >
            <div className="relative z-10 space-y-4 rounded-2xl border border-border bg-card p-4 text-sm text-card-foreground shadow-lg sm:p-5">
              <figcaption className="flex items-center gap-2 font-semibold">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Bot aria-hidden="true" className="size-4" />
                </span>
                Meeting assistant example
              </figcaption>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15, duration: 0.4, ease: MOTION_EASE }}
                className="rounded-xl bg-muted p-3 font-medium"
              >
                Who agreed to send the revised launch plan?
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.28, duration: 0.4, ease: MOTION_EASE }}
                className="leading-relaxed"
              >
                Jordan Lee agreed to send it by Friday.
              </motion.p>
              <motion.blockquote
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.38, duration: 0.4, ease: MOTION_EASE }}
                className="flex items-start gap-2 rounded-xl border border-border p-3 text-muted-foreground transition-colors hover:border-indigo-400/40"
              >
                <Quote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-primary">Product launch sync · 04:28</p>
                  <p className="mt-1">“I’ll send the revised launch plan by Friday.”</p>
                </div>
              </motion.blockquote>
            </div>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}
