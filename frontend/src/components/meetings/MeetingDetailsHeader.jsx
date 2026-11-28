"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Users,
  Share2,
  Download,
  Check,
  Star,
  Pin,
  Hash,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useExportDrawer } from "@/context/ExportDrawerContext";
import api from "@/lib/api";
import PostToSlackModal from "./modals/PostToSlackModal";
import EditMeetingModal from "./modals/EditMeetingModal";
import DeleteMeetingModal from "./modals/DeleteMeetingModal";
import { Reveal, SPRING_BOUNCY, SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

export default function MeetingDetailsHeader({
  meeting,
  insights,
  onMeetingUpdated,
}) {
  const router = useRouter();
  const { setOpen, openExport } = useExportDrawer();
  const [copiedLink, setCopiedLink] = useState(false);
  const [isFavorite, setIsFavorite] = useState(Boolean(meeting?.isFavorite));
  const [isPinned, setIsPinned] = useState(Boolean(meeting?.isPinned));
  const [slackModalOpen, setSlackModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    return new Intl.DateTimeFormat(
      "en-US",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    ).format(new Date(date));
  };

  const formatDuration = (seconds) => {
    if (!seconds) return "0 Minutes";

    const minutes = Math.round(
      seconds / 60
    );

    if (minutes < 60) {
      return `${minutes} ${
        minutes === 1 ? "Min" : "Mins"
      }`;
    }

    const hours = Math.floor(
      minutes / 60
    );

    const remainingMinutes =
      minutes % 60;

    if (!remainingMinutes) {
      return `${hours} ${
        hours === 1 ? "Hour" : "Hours"
      }`;
    }

    return `${hours}h ${remainingMinutes}m`;
  };

  const participantCount =
    meeting?.participants?.length ||
    insights?.analytics?.speakerStats?.length ||
    0;

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Meeting workspace URL copied to clipboard!");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleToggleFavorite = async () => {
    const meetingId = meeting?._id || meeting?.id;
    if (!meetingId) return;

    const nextState = !isFavorite;
    setIsFavorite(nextState);

    if (nextState) {
      toast.success(`"${meeting.title || "Meeting"}" added to favorites! ⭐`);
    } else {
      toast.info(`"${meeting.title || "Meeting"}" removed from favorites`);
    }

    try {
      await api.patch(`/workspace/meetings/${meetingId}/favorite`);
    } catch (err) {
      setIsFavorite(!nextState);
      toast.error("Failed to update favorite status");
      console.error("Failed to toggle favorite:", err);
    }
  };

  const handleTogglePin = async () => {
    const meetingId = meeting?._id || meeting?.id;
    if (!meetingId) return;

    const nextState = !isPinned;
    setIsPinned(nextState);

    if (nextState) {
      toast.success(`"${meeting.title || "Meeting"}" pinned to workspace! 📌`);
    } else {
      toast.info(`"${meeting.title || "Meeting"}" unpinned from workspace`);
    }

    try {
      await api.patch(`/workspace/meetings/${meetingId}/pin`);
    } catch (err) {
      setIsPinned(!nextState);
      toast.error("Failed to update pin status");
      console.error("Failed to toggle pin:", err);
    }
  };

  const processingStatus = meeting?.processingStatus;
  const statusBadge = {
    completed: {
      label: "AI Processed & Ready",
      wrapper: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300 shadow-emerald-500/10",
      dot: "bg-emerald-500",
      ping: "bg-emerald-400",
    },
    processing: {
      label: "Processing Recording",
      wrapper: "border-amber-500/30 bg-amber-500/15 text-amber-300 shadow-amber-500/10",
      dot: "bg-amber-500",
      ping: "bg-amber-400",
    },
    pending: {
      label: "Queued for Processing",
      wrapper: "border-sky-500/30 bg-sky-500/15 text-sky-300 shadow-sky-500/10",
      dot: "bg-sky-500",
      ping: null,
    },
    failed: {
      label: "Processing Failed",
      wrapper: "border-rose-500/30 bg-rose-500/15 text-rose-300 shadow-rose-500/10",
      dot: "bg-rose-500",
      ping: null,
    },
  }[processingStatus] || {
    label: "Processing",
    wrapper: "border-amber-500/30 bg-amber-500/15 text-amber-300 shadow-amber-500/10",
    dot: "bg-amber-500",
    ping: null,
  };

  return (
    <Reveal mode="mount" className="relative rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <button
            onClick={() => router.push("/meetings")}
            className="group mb-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-indigo-400 cursor-pointer"
          >
            <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
            <span>Back to Meetings</span>
          </button>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {meeting?.title || "Meeting Workspace"}
          </h1>

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm ${statusBadge.wrapper}`}>
              <span className="relative flex h-2 w-2">
                {statusBadge.ping && (
                  <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${statusBadge.ping}`}></span>
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${statusBadge.dot}`}></span>
              </span>
              <span>{statusBadge.label}</span>
            </div>

            {meeting?.source && (
              <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300">
                {meeting.source}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-4 sm:gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-1.5">
              <CalendarDays size={15} className="text-indigo-400" />
              {formatDate(meeting?.meetingDate)}
            </span>

            <span className="flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-1.5">
              <Clock3 size={15} className="text-amber-400" />
              {formatDuration(meeting?.durationSeconds)}
            </span>

            <span className="flex items-center gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-1.5">
              <Users size={15} className="text-cyan-400" />
              {participantCount}{" "}
              {participantCount === 1
                ? "Participant"
                : "Participants"}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 w-full flex-wrap items-center gap-2.5 sm:gap-3 lg:w-auto lg:max-w-[min(24rem,40%)] lg:shrink-0">
          {/* Favorite Toggle Button */}
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={handleToggleFavorite}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isFavorite
                ? "border-amber-500/30 bg-amber-500/15 text-amber-300 shadow-sm shadow-amber-500/20"
                : "border-white/[0.08] bg-white/[0.04] text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
            title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
          >
            <motion.span
              key={isFavorite ? "fav" : "unfav"}
              initial={isFavorite ? { scale: 0.6, rotate: -35 } : false}
              animate={{ scale: 1, rotate: 0 }}
              transition={SPRING_BOUNCY}
              className="inline-flex"
            >
              <Star
                size={15}
                className={isFavorite ? "fill-amber-400 text-amber-400" : ""}
              />
            </motion.span>
            <span>{isFavorite ? "Favorited" : "Favorite"}</span>
          </motion.button>

          {/* Pin Toggle Button */}
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={handleTogglePin}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isPinned
                ? "border-indigo-500/30 bg-indigo-500/15 text-indigo-300 shadow-sm shadow-indigo-500/20"
                : "border-white/[0.08] bg-white/[0.04] text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
            title={isPinned ? "Unpin from Workspace" : "Pin to Workspace"}
          >
            <motion.span
              animate={{ rotate: isPinned ? 45 : 0, scale: isPinned ? 1.1 : 1 }}
              transition={SPRING_BOUNCY}
              className="inline-flex"
            >
              <Pin
                size={15}
                className={isPinned ? "fill-indigo-400 text-indigo-400" : ""}
              />
            </motion.span>
            <span>{isPinned ? "Pinned" : "Pin"}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={handleShare}
            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white cursor-pointer"
            title="Share Link"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copiedLink ? (
                <motion.span
                  key="copied"
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={SPRING_SNAPPY}
                  className="inline-flex items-center gap-2"
                >
                  <Check size={16} className="text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </motion.span>
              ) : (
                <motion.span
                  key="share"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="inline-flex items-center gap-2"
                >
                  <Share2 size={16} />
                  <span>Share</span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <button
            onClick={() => (openExport ? openExport(meeting) : setOpen(true))}
            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
            title="Export Summary & Notes"
          >
            <Download size={16} />
            <span>Export</span>
          </button>

          <button
            onClick={() => setSlackModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 hover:border-amber-500/40 hover:text-white active:scale-95 cursor-pointer"
            title="Post Summary to Slack"
          >
            <Hash size={15} className="text-amber-400" />
            <span>Post to Slack</span>
          </button>

          {/* Edit Details Button */}
          <button
            onClick={() => setEditModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3.5 py-2.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 hover:border-indigo-500/40 hover:text-white active:scale-95 cursor-pointer"
            title="Edit Meeting Details"
          >
            <Pencil size={15} className="text-indigo-400" />
            <span>Edit</span>
          </button>

          {/* Delete Meeting Button */}
          <button
            onClick={() => setDeleteModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-100 active:scale-95 cursor-pointer"
            title="Delete Meeting"
          >
            <Trash2 size={15} className="text-rose-400" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <PostToSlackModal
        isOpen={slackModalOpen}
        onClose={() => setSlackModalOpen(false)}
        meeting={meeting}
      />

      <EditMeetingModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        meeting={meeting}
        onUpdated={(updated) => {
          if (onMeetingUpdated) {
            onMeetingUpdated(updated);
          }
        }}
      />

      <DeleteMeetingModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        meeting={meeting}
        onDeleted={() => {
          router.push("/meetings");
        }}
      />
    </Reveal>
  );
}
