"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, Search, Sparkles, Bot } from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";
import { useAuth } from "@/context/AuthContext";
import {
  SpotlightCard,
  LiveEqualizer,
  MOTION_EASE,
  SPRING_SNAPPY,
} from "@/components/motion/MotionPrimitives";

const HeroSection = ({ description, stats }) => {
  const router = useRouter();
  const { setOpen } = useUploadModal();
  const { user } = useAuth();

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  const userName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : user?.name || "there";

  const heroText =
    description ||
    (stats?.totalMeetings > 0
      ? `Your AI assistant has analyzed ${stats.completedMeetings || 0} meetings, extracted ${stats.totalActionItems || 0} action items, and prepared decision summaries for your review.`
      : "Ready to transform today's conversations into clear decisions, action items, and AI-powered insights.");

  return (
    <SpotlightCard
      as="section"
      hoverLift={false}
      spotlightColor="rgba(129, 140, 248, 0.14)"
      className="dashboard-hero relative overflow-hidden rounded-xl border border-border bg-card p-6 sm:p-8"
    >
      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: MOTION_EASE }}
            className="dashboard-date inline-flex items-center gap-2 rounded-md border border-border bg-surface-raised px-2.5 py-1 text-xs font-medium text-muted-foreground"
          >
            <Sparkles size={13} className="text-indigo-300 animate-pulse" />
            <span>{today}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: MOTION_EASE }}
            className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            {greeting},{" "}
            <span className="text-indigo-200">
              {userName}
            </span>{" "}
            <span className="animate-wave-hand" aria-hidden="true">👋</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.12, ease: MOTION_EASE }}
            className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base"
          >
            {heroText}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.18, ease: MOTION_EASE }}
            className="mt-6 flex flex-wrap gap-3"
          >
            <button
              onClick={() => setOpen(true)}
              className="motion-shimmer motion-press group flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-200 hover:-translate-y-0.5"
            >
              <Upload size={16} className="transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-0.5" />
              <span>Upload Meeting</span>
            </button>

            <button
              onClick={() => router.push("/meetings")}
              className="motion-press group flex items-center gap-2 rounded-lg border border-border bg-surface-raised px-5 py-3 text-sm font-medium text-foreground transition hover:bg-surface-hover hover:border-indigo-400/30"
            >
              <Search size={16} className="transition-transform duration-200 group-hover:scale-110" />
              <span>Browse Meetings</span>
            </button>
          </motion.div>
        </div>

        {/* AI Pulse Badge Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ ...SPRING_SNAPPY, delay: 0.16 }}
          className="dashboard-engine relative rounded-xl border border-border bg-surface-raised p-5 lg:w-72"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">AI Engine</span>
            <div className="flex items-center gap-2">
              <LiveEqualizer active bars={3} barClassName="bg-emerald-400" className="h-3" />
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 text-cyan-400">
              <Bot size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-white">Groq & Whisper</p>
              <p className="text-[11px] text-slate-400">Audio Diarization Ready</p>
            </div>
          </div>
        </motion.div>
      </div>
    </SpotlightCard>
  );
};

export default HeroSection;
