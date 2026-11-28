"use client";

import { motion } from "framer-motion";
import {
  BrainCircuit,
  CheckCircle2,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  SpotlightCard,
  AnimatedNumber,
  SPRING_BOUNCY,
} from "@/components/motion/MotionPrimitives";

const icons = [
  BrainCircuit,
  CheckCircle2,
  TrendingUp,
];

const defaultFallbackInsights = [
  {
    id: 1,
    title: "Synthesis & Accuracy",
    value: "Ready to Analyze",
    description: "Upload a meeting recording to unlock automatic AI transcripts, action items, and insights.",
  },
  {
    id: 2,
    title: "Action Items Velocity",
    value: "0",
    description: "Tasks and follow-ups will be extracted automatically from your discussions.",
  },
  {
    id: 3,
    title: "Key Strategic Focus",
    value: "0 Decisions",
    description: "Important decisions and commitments will be tracked across your meetings.",
  },
];

const AIInsights = ({ insights }) => {
  const items = Array.isArray(insights) && insights.length > 0 ? insights : defaultFallbackInsights;

  return (
    <Reveal
      as="section"
      className="dashboard-panel relative mt-6 overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-b from-slate-900/70 via-slate-900/40 to-slate-950/80 p-6 sm:p-7 shadow-xl backdrop-blur-2xl"
    >
      {/* Top highlight line */}
      <div className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent" />

      <div className="mb-6">
        <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          Global AI Discoveries
          <Sparkles size={16} className="text-cyan-400 animate-pulse" />
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Cross-meeting intelligence, recurring discussion themes, and execution velocity.
        </p>
      </div>

      <StaggerGroup stagger={0.07} className="grid gap-4 lg:grid-cols-3">
        {items.map((item, index) => {
          const Icon = icons[index % icons.length];

          return (
            <StaggerItem key={item.id || index}>
              <SpotlightCard
                spotlightColor="rgba(56, 189, 248, 0.14)"
                className="dashboard-insight h-full rounded-xl border border-white/[0.06] bg-slate-900/40 p-5 transition-colors duration-200 hover:border-indigo-500/35 hover:bg-slate-900/80"
              >
                {/* Subtle card top highlight */}
                <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent transition-opacity group-hover:via-indigo-400/40" />

                <motion.div
                  whileHover={{ scale: 1.1, rotate: 4 }}
                  transition={SPRING_BOUNCY}
                  className="relative z-10 mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-indigo-400 shadow-md transition-colors duration-300 group-hover:text-cyan-300"
                >
                  <Icon size={18} />
                </motion.div>

                <h3 className="relative z-10 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {item.title}
                </h3>

                <h2 className="relative z-10 mt-1 text-xl font-bold text-white">
                  <AnimatedNumber value={item.value} />
                </h2>

                <p className="relative z-10 mt-2 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </SpotlightCard>
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </Reveal>
  );
};

export default AIInsights;
