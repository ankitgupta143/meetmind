"use client";

import { CalendarDays, CheckCircle2, MessageSquare, Star } from "lucide-react";
import { motion } from "framer-motion";
import {
  StaggerGroup,
  StaggerItem,
  SpotlightCard,
  AnimatedNumber,
  SPRING_BOUNCY,
} from "@/components/motion/MotionPrimitives";

export default function WorkspaceStats({ stats }) {
  const statItems = [
    {
      label: "Saved Meetings",
      value: stats?.totalMeetings ?? 0,
      sublabel: `${stats?.totalHoursRecorded ?? "0 hr"} recorded`,
      icon: CalendarDays,
      color: "bg-indigo-500/15 border-indigo-500/30 text-indigo-400",
      spotlight: "rgba(129, 140, 248, 0.16)",
    },
    {
      label: "Favorite Meetings",
      value: stats?.favoriteMeetings ?? 0,
      sublabel: "Starred discussions",
      icon: Star,
      color: "bg-amber-500/15 border-amber-500/30 text-amber-400",
      spotlight: "rgba(251, 191, 36, 0.14)",
    },
    {
      label: "AI Conversations",
      value: stats?.savedConversations ?? 0,
      sublabel: "Saved research sessions",
      icon: MessageSquare,
      color: "bg-violet-500/15 border-violet-500/30 text-violet-400",
      spotlight: "rgba(167, 139, 250, 0.16)",
    },
    {
      label: "Pending Deliverables",
      value: stats?.pendingActionItems ?? 0,
      sublabel: "Action items to complete",
      icon: CheckCircle2,
      color: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
      spotlight: "rgba(52, 211, 153, 0.14)",
    },
  ];

  return (
    <StaggerGroup
      as="section"
      mode="mount"
      stagger={0.06}
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {statItems.map((stat) => {
        const Icon = stat.icon;
        return (
          <StaggerItem key={stat.label}>
            <SpotlightCard
              spotlightColor={stat.spotlight}
              className="h-full rounded-2xl border border-white/[0.08] bg-slate-950/60 p-5 shadow-xl backdrop-blur-2xl transition-colors duration-200 hover:border-indigo-500/35"
            >
              <div className="relative z-10 flex items-center justify-between">
                <motion.div
                  whileHover={{ scale: 1.12, rotate: -5 }}
                  transition={SPRING_BOUNCY}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.color}`}
                >
                  <Icon size={18} />
                </motion.div>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                  Live Data
                </span>
              </div>
              <p className="relative z-10 mt-4 text-2xl sm:text-3xl font-extrabold text-white">
                <AnimatedNumber value={stat.value} />
              </p>
              <p className="relative z-10 mt-0.5 text-xs font-semibold text-slate-300">
                {stat.label}
              </p>
              <p className="relative z-10 mt-1 text-[11px] text-slate-500">
                {stat.sublabel}
              </p>
            </SpotlightCard>
          </StaggerItem>
        );
      })}
    </StaggerGroup>
  );
}
