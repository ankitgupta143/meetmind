"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Users,
  Clock3,
  Sparkles,
  Upload,
} from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  SPRING_SNAPPY,
} from "@/components/motion/MotionPrimitives";

const statusStyles = {
  Completed:
    "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
  Queued:
    "bg-sky-500/15 border-sky-500/30 text-sky-300",
  Processing:
    "bg-amber-500/15 border-amber-500/30 text-amber-300",
  "Summary Ready":
    "bg-indigo-500/15 border-indigo-500/30 text-indigo-300",
  Failed:
    "bg-rose-500/15 border-rose-500/30 text-rose-300",
};

const RecentMeetings = ({ meetings = [] }) => {
  const router = useRouter();
  const { setOpen } = useUploadModal();

  return (
    <Reveal
      as="section"
      delay={0.05}
      className="dashboard-panel mt-6 min-w-0 rounded-xl border border-white/[0.08] bg-slate-950/60 p-4 sm:p-7 shadow-xl backdrop-blur-2xl"
    >
      <div className="mb-6 flex items-start justify-between gap-3 sm:items-center">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Recent Meetings
            <Sparkles size={16} className="shrink-0 text-indigo-400" />
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pick up where you left off or review AI synthesis reports.
          </p>
        </div>

        <button
          onClick={() => router.push("/meetings")}
          className="motion-press min-h-11 shrink-0 whitespace-nowrap text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
        >
          View all
        </button>
      </div>

      {meetings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-slate-900/30 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 mb-3 animate-float">
            <CalendarDays size={22} />
          </div>
          <h3 className="text-sm font-bold text-white">No meetings recorded yet</h3>
          <p className="mt-1 text-xs text-slate-400 max-w-sm">
            Upload your audio or video file to start generating automated summaries, action items, and transcripts.
          </p>
          <button
            onClick={() => setOpen(true)}
            className="motion-shimmer motion-press mt-4 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/30 transition hover:bg-indigo-500"
          >
            <Upload size={14} />
            <span>Upload Your First Meeting</span>
          </button>
        </div>
      ) : (
        <StaggerGroup stagger={0.05} className="space-y-3">
          {meetings.map((meeting) => (
            <StaggerItem key={meeting.id || meeting._id}>
              <motion.div whileHover={{ x: 4, y: -1 }} transition={SPRING_SNAPPY}>
                <Link
                  href={`/meetings/${meeting.id || meeting._id}`}
                  className="dashboard-row group flex flex-col gap-4 rounded-xl border border-white/[0.06] bg-slate-900/40 p-4 text-left transition-colors duration-200 hover:border-indigo-500/35 hover:bg-slate-900/80 cursor-pointer sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <h3 title={meeting.title} className="min-w-0 wrap-anywhere text-sm font-bold text-white group-hover:text-indigo-300 transition-colors max-sm:line-clamp-3">
                        {meeting.title}
                      </h3>

                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                          statusStyles[meeting.status] || "bg-white/10 text-white"
                        }`}
                      >
                        {meeting.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Users size={13} className="text-cyan-400" />
                        {meeting.participants} Participant{meeting.participants === 1 ? "" : "s"}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Clock3 size={13} className="text-amber-400" />
                        {meeting.duration}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={13} className="text-indigo-400" />
                        {meeting.date}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center text-xs font-semibold text-slate-400 group-hover:text-indigo-300">
                    <span className="hidden sm:inline">Workspace</span>
                    <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </Reveal>
  );
};

export default RecentMeetings;
