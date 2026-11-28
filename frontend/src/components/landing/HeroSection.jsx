"use client";

import ProductPreview from "./ProductPreview";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { MOTION_EASE, WordReveal, LiveEqualizer } from "@/components/motion/MotionPrimitives";

export default function HeroSection() {
  return (
    <section className="relative border-b border-white/10 py-12 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: MOTION_EASE }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm backdrop-blur-md"
          >
            <Sparkles className="size-3.5 text-cyan-400 animate-pulse" />
            <span>AI Meeting Intelligence</span>
            <LiveEqualizer active className="ml-1 h-3" barClassName="bg-primary" bars={3} />
          </motion.div>

          <h1 className="text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.05em] text-foreground sm:text-6xl xl:text-7xl">
            <WordReveal text="Turn meetings into" delay={0.05} />{" "}
            <span className="text-primary">
              <WordReveal text="clear next steps." delay={0.22} />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.36, ease: MOTION_EASE }}
            className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg"
          >
            Upload a recording. Get a searchable transcript, a recap, and action items you can share.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.46, ease: MOTION_EASE }}
            className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3"
          >
            <Link
              href="/register"
              className="motion-shimmer motion-press group inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-indigo-600/25 transition-all hover:bg-primary/90 hover:-translate-y-0.5 hover:shadow-indigo-600/40"
            >
              Get started free
              <ArrowRight className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="#how-it-works"
              className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              See how it works
              <motion.span
                animate={{ y: [0, 3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex"
              >
                <ArrowDown className="size-4 shrink-0 text-primary" />
              </motion.span>
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.2, ease: MOTION_EASE }}
          className="min-w-0"
        >
          <ProductPreview />
        </motion.div>
      </div>
    </section>
  );
}
