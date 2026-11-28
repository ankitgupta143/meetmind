"use client";

import { motion } from "framer-motion";
import { features } from "./data/features";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  SpotlightCard,
  SPRING_BOUNCY,
} from "@/components/motion/MotionPrimitives";

export default function FeaturesSection() {
  return (
    <section id="features" className="relative mx-auto max-w-7xl px-6 py-24 sm:py-32">
      {/* Background radial glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-full max-w-3xl bg-indigo-600/10 blur-[130px]" />

      <Reveal className="relative mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-primary bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full inline-block">
          Everything you need
        </p>
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Make every meeting{" "}
          <span className="text-primary">
            count
          </span>
          .
        </h2>
        <p className="mt-4 text-base sm:text-lg text-muted-foreground">
          From multi-speaker conversations to instant executive clarity, MeetMind handles the heavy lifting automatically.
        </p>
      </Reveal>

      <StaggerGroup stagger={0.07} className="relative mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map(({ title, description, icon: Icon }) => (
          <StaggerItem key={title}>
            <SpotlightCard
              as="article"
              className="h-full rounded-[2rem] border border-white/[0.08] bg-card p-7 shadow-xl backdrop-blur-2xl transition-colors duration-300 hover:border-indigo-500/35 hover:shadow-[0_20px_40px_-15px_rgba(99,102,241,0.25)]"
            >
              {/* Top specular highlight line */}
              <div className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent transition-opacity duration-300 group-hover:via-indigo-400/60" />

              <motion.div
                whileHover={{ scale: 1.1, rotate: -4 }}
                transition={SPRING_BOUNCY}
                className="relative z-10 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600/20 via-indigo-500/15 to-violet-500/20 border border-indigo-500/30 text-primary shadow-md transition-colors duration-300 group-hover:text-cyan-300 group-hover:border-cyan-500/40"
              >
                <Icon className="size-6" />
              </motion.div>

              <h3 className="relative z-10 mt-6 text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                {title}
              </h3>
              <p className="relative z-10 mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </SpotlightCard>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  );
}
