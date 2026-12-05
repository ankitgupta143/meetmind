"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";

import AppLayout from "@/components/layout/AppLayout";
import MeetingDetailsHeader from "@/components/meetings/MeetingDetailsHeader";
import MeetingWorkspace from "@/components/meetings/MeetingWorkspace";

import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function MeetingDetailsPage() {
  const params = useParams();
  const meetingId = params?.id;

  const { loading: authLoading, isAuthenticated } = useAuth();

  const [meeting, setMeeting] = useState(null);
  const [insights, setInsights] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryError, setRetryError] = useState("");
  const [retrying, setRetrying] = useState(false);

  const refreshMeetingData = useCallback(async () => {
    if (!meetingId) return;
    try {
      const [mRes, iRes] = await Promise.allSettled([
        api.get(`/meetings/${meetingId}`),
        api.get(`/meetings/${meetingId}/insights`),
      ]);
      if (mRes.status === "fulfilled" && mRes.value.data?.data?.meeting) {
        setMeeting(mRes.value.data.data.meeting);
      }
      if (iRes.status === "fulfilled" && iRes.value.data?.data?.insights) {
        setInsights(iRes.value.data.data.insights);
      }
    } catch (err) {
      console.error("Failed to refresh meeting data:", err);
    }
  }, [meetingId]);

  useEffect(() => {
    if (
      authLoading ||
      !isAuthenticated ||
      !meetingId
    ) {
      return;
    }

    let isMounted = true;

    const fetchMeetingData = async () => {
      try {
        setLoading(true);
        setError("");

        const meetingResponse = await api.get(`/meetings/${meetingId}`);
        const meetingData = meetingResponse.data?.data?.meeting;

        if (!meetingData) {
          throw new Error("Meeting not found.");
        }

        if (isMounted) {
          setMeeting(meetingData);
        }

        try {
          const insightsResponse = await api.get(`/meetings/${meetingId}/insights`);
          const insightsData = insightsResponse.data?.data?.insights;
          if (isMounted) {
            setInsights(insightsData);
          }
        } catch {
          if (isMounted) setInsights(null);
        }
      } catch (error) {
        console.error(
          "Failed to load meeting workspace:",
          error
        );

        if (isMounted) {
          setError(
            error.response?.data?.message ||
            "Failed to load meeting."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMeetingData();

    return () => {
      isMounted = false;
    };
  }, [
    authLoading,
    isAuthenticated,
    meetingId,
  ]);

  const processing = ["pending", "processing"].includes(meeting?.processingStatus) &&
    meeting?.source === "upload";
  useEffect(() => {
    if (!processing) return;
    let active = true;
    let timer;
    async function poll() {
      await refreshMeetingData();
      if (active) timer = setTimeout(poll, 4000);
    }
    timer = setTimeout(poll, 4000);
    return () => { active = false; clearTimeout(timer); };
  }, [processing, refreshMeetingData]);

  async function retryProcessing() {
    setRetrying(true);
    setRetryError("");
    try {
      const response = await api.post(`/meetings/${meetingId}/retry-processing`);
      setMeeting(response.data.data.meeting);
    } catch (requestError) {
      setRetryError(requestError.response?.data?.message || "Could not retry processing.");
    } finally {
      setRetrying(false);
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div role="status" className="space-y-6">
          <span className="sr-only">Loading meeting…</span>
          <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
            <div className="h-7 w-1/2 rounded bg-muted" />
            <div className="h-4 w-1/3 rounded bg-muted" />
            <div className="min-h-72 rounded-xl border border-border bg-card" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !meeting) {
    return (
      <AppLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-600">
            {error || "Meeting not found."}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        <MeetingDetailsHeader
          meeting={meeting}
          insights={insights}
          onMeetingUpdated={(updated) => setMeeting(updated)}
        />

        {processing && <p role="status" className="text-sm text-muted-foreground">
          {meeting.processingStatus === "pending" ? "Recording queued." : "Processing recording. This page updates automatically."}
        </p>}
        {meeting.processingStatus === "failed" && meeting.source === "upload" && (
          <div className="rounded-xl border border-rose-500/30 p-4 text-sm">
            <p>{retryError || "MeetMind could not finish processing this recording."}</p>
            <button type="button" onClick={retryProcessing} disabled={retrying} className="mt-2 font-semibold underline">
              {retrying ? "Queueing..." : "Retry processing"}
            </button>
          </div>
        )}

        <MeetingWorkspace
          meeting={meeting}
          insights={insights}
          onRefresh={refreshMeetingData}
        />
      </div>
    </AppLayout>
  );
}
