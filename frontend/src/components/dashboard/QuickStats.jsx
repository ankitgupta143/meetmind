"use client";

import {
  CalendarDays,
  CheckCircle2,
  BrainCircuit,
  Clock3,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  SpotlightCard,
  AnimatedNumber,
  StaggerGroup,
  StaggerItem,
  SPRING_BOUNCY,
} from "@/components/motion/MotionPrimitives";

const defaultCardsConfig = [
  {
    key: "meetings",
    title: "Meetings processed",
    defaultVal: "0",
    defaultSub: "0 in the last 7 days",
    icon: CalendarDays,
    bgClass: "bg-indigo-300/10 border-indigo-300/20 text-indigo-200",
    topLine: "group-hover:via-blue-400/60",
    hoverGlow: "hover:border-indigo-300/30",
  },
  {
    key: "actionItems",
    title: "Action Items",
    defaultVal: "0",
    defaultSub: "0 Completed (0%)",
    icon: CheckCircle2,
    bgClass: "bg-emerald-400/10 border-emerald-400/20 text-emerald-300",
    topLine: "group-hover:via-emerald-400/60",
    hoverGlow: "hover:border-emerald-400/30",
  },
  {
    key: "aiSummaries",
    title: "Key Decisions",
    defaultVal: "0",
    defaultSub: "0% meetings processed",
    icon: BrainCircuit,
    bgClass: "bg-violet-400/10 border-violet-400/20 text-violet-300",
    topLine: "group-hover:via-violet-400/60",
    hoverGlow: "hover:border-violet-400/30",
  },
  {
    key: "recordingDuration",
    title: "Recording time",
    defaultVal: "0 min",
    defaultSub: "0 min added in the last 30 days",
    icon: Clock3,
    bgClass: "bg-amber-400/10 border-amber-400/20 text-amber-300",
    topLine: "group-hover:via-amber-400/60",
    hoverGlow: "hover:border-amber-400/30",
  },
];

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds > 0 && seconds < 60) return "< 1 min";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + " min";
  const extra = minutes % 60;
  return Math.floor(minutes / 60) + " hr" + (extra ? " " + extra + " min" : "");
}

const QuickStats = ({ stats, quickStats }) => {
  const cards = defaultCardsConfig.map((config, index) => {
    let value = config.defaultVal;
    let subtitle = config.defaultSub;

    if (config.key === "recordingDuration") {
      value = formatDuration(stats?.totalDurationSeconds);
      subtitle = stats?.recentDurationSeconds == null
        ? "All recordings"
        : formatDuration(stats.recentDurationSeconds) + " added in the last 30 days";
    } else if (Array.isArray(quickStats) && quickStats[index]) {
      value = quickStats[index].value ?? value;
      subtitle = quickStats[index].subtitle ?? subtitle;
    } else if (stats) {
      if (config.key === "meetings") {
        value = String(stats.completedMeetings ?? 0);
        subtitle = `+${stats.newMeetingsThisWeek ?? 0} in the last 7 days`;
      } else if (config.key === "actionItems") {
        value = String(stats.totalActionItems ?? 0);
        subtitle = `${stats.completedActionItems ?? 0} Completed (${stats.actionItemsCompletionRate ?? 0}%)`;
      } else if (config.key === "aiSummaries") {
        const total = stats.totalMeetings ?? 0;
        const completed = stats.completedMeetings ?? 0;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
        value = String(stats.totalDecisions ?? 0);
        subtitle = total > 0 ? `${rate}% meetings processed` : "No meetings yet";
      }
    }

    return {
      ...config,
      value,
      subtitle,
    };
  });

  return (
    <StaggerGroup
      as="section"
      mode="mount"
      delay={0.12}
      stagger={0.06}
      className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((stat) => {
        const Icon = stat.icon;

        return (
          <StaggerItem key={stat.title}>
            <SpotlightCard
              className={`dashboard-stat-card h-full rounded-xl border border-border bg-card p-5 transition-colors duration-200 ${stat.hoverGlow}`}
            >
              <div className="relative z-10 flex items-center justify-between">
                <motion.div
                  whileHover={{ scale: 1.12, rotate: -6 }}
                  transition={SPRING_BOUNCY}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${stat.bgClass}`}
                >
                  <Icon size={20} />
                </motion.div>

              </div>

              <div className="relative z-10 mt-6">
                <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                  {stat.key === "recordingDuration" ? stat.value : <AnimatedNumber value={stat.value} />}
                </h2>

                <p className="mt-1 text-xs font-medium text-muted-foreground">
                  {stat.title}
                </p>
              </div>

              <div className="relative z-10 mt-4 pt-3 border-t border-white/[0.06] text-xs text-slate-400">
                <span>{stat.subtitle}</span>
              </div>
            </SpotlightCard>
          </StaggerItem>
        );
      })}
    </StaggerGroup>
  );
};

export default QuickStats;
