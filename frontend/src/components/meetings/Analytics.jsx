"use client";

import { Sparkles } from "lucide-react";
import AIBreakdown from "./analytics/AIBreakdown";
import MeetingTimeline from "./analytics/MeetingTimeline";
import OverviewCards from "./analytics/OverviewCards";
import SentimentTrend from "./analytics/SentimentTrend";
import SpeakerParticipation from "./analytics/SpeakerParticipation";
import TopicsDiscussed from "./analytics/TopicsDiscussed";
import { Reveal } from "@/components/motion/MotionPrimitives";

export default function Analytics({ insights, meetingId, participants, onSpeakerUpdated }) {
  const analytics = insights?.analytics ?? null;

  return (
    <div className="space-y-8">
      <Reveal mode="mount">
        <h1 className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2.5 sm:text-3xl">
          Meeting Analytics
          <Sparkles size={20} className="text-cyan-400 animate-pulse" />
        </h1>

        <p className="mt-1 text-xs text-slate-400 sm:text-sm">
          AI-generated insights, acoustic metrics and visual breakdown from your meeting.
        </p>
      </Reveal>

      <OverviewCards analytics={analytics} />

      <Reveal>
        <SpeakerParticipation
          analytics={analytics}
          meetingId={meetingId}
          participants={participants}
          onSpeakerUpdated={onSpeakerUpdated}
        />
      </Reveal>

      <Reveal>
        <MeetingTimeline insights={insights} />
      </Reveal>

      <Reveal>
        <SentimentTrend analytics={analytics} insights={insights} />
      </Reveal>

      <Reveal>
        <TopicsDiscussed analytics={analytics} insights={insights} />
      </Reveal>

      <Reveal>
        <AIBreakdown insights={insights} />
      </Reveal>
    </div>
  );
}
