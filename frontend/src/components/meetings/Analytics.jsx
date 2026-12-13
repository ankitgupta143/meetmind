"use client";

import AIBreakdown from "./analytics/AIBreakdown";
import MeetingTimeline from "./analytics/MeetingTimeline";
import OverviewCards from "./analytics/OverviewCards";
import SentimentTrend from "./analytics/SentimentTrend";
import SpeakerParticipation from "./analytics/SpeakerParticipation";
import TopicsDiscussed from "./analytics/TopicsDiscussed";
import "./analytics/analytics.css";

export default function Analytics({ insights, meetingId, participants, onSpeakerUpdated }) {
  const analytics = insights?.analytics;
  return (
    <div className="meeting-report">
      <h2>Meeting analytics</h2>
      <OverviewCards analytics={analytics} />
      <SpeakerParticipation
        analytics={analytics}
        meetingId={meetingId}
        participants={participants}
        onSpeakerUpdated={onSpeakerUpdated}
      />
      <div className="report-columns">
        <MeetingTimeline insights={insights} />
        <div className="report-stack">
          <TopicsDiscussed analytics={analytics} />
          <SentimentTrend analytics={analytics} />
        </div>
      </div>
      <AIBreakdown insights={insights} />
    </div>
  );
}
