"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import MeetingSectionNav from "./MeetingSectionNav";
import AISummary from "./AISummary";
import Transcript from "./Transcript";
import ActionItems from "./ActionItems";
import Decisions from "./Decisions";
import Analytics from "./Analytics";
import { AIAssistant } from "../ai-assistant";
import { WORKSPACE_TABS } from "@/constants/meeting";
import { MeetingAudioProvider } from "@/context/MeetingAudioContext";
import MeetingAudioPlayer from "./player/MeetingAudioPlayer";

export default function MeetingWorkspace({
  meeting,
  insights,
  onRefresh,
}) {
  const params = useSearchParams();
  const tab = params.get("tab");
  const requested = tab === "action-items" ? "actions" : tab;
  const initialTab = Object.values(WORKSPACE_TABS).includes(requested)
    ? requested : params.has("time") ? "transcript" : "summary";
  const [activeTab, setActiveTab] = useState(initialTab);

  const workspaceViews = {
    summary: (
      <AISummary
        insights={insights}
      />
    ),

    transcript: (
      <Transcript
        meetingId={meeting?._id}
        participants={meeting?.participants}
        onSpeakerUpdated={onRefresh}
      />
    ),

    actions: (
      <ActionItems
        insights={insights}
        participants={meeting?.participants}
      />
    ),

    decisions: (
      <Decisions
        insights={insights}
        participants={meeting?.participants}
      />
    ),

    analytics: (
      <Analytics
        meetingId={meeting?._id}
        participants={meeting?.participants}
        insights={insights}
        onSpeakerUpdated={onRefresh}
      />
    ),

    assistant: (
      <AIAssistant
        meetingId={meeting?._id}
      />
    ),
  };

  return (
    <MeetingAudioProvider meeting={meeting}>
      <div className="min-w-0 space-y-4">
        <MeetingAudioPlayer />

        <MeetingSectionNav
          activeTab={activeTab}
          onChange={setActiveTab}
          insights={insights}
        />

        <section aria-label="Meeting section contents" className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.995 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {workspaceViews[activeTab] ?? (
                <AISummary
                  insights={insights}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </MeetingAudioProvider>
  );
}
