import { randomUUID } from "node:crypto";
import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";
import { generateMeetingInsights } from "./meetingInsights.service.js";
import { transcribeMeeting } from "./transcription.service.js";
import { applyTranscriptDiarization } from "./transcriptDiarization.service.js";
import { createNotification } from "./notification.service.js";

const LEASE_MS = 120_000;
const MAX_ATTEMPTS = 3;
const STAGES = ["transcription", "speakers", "insights"];

async function notify(meeting, completed) {
  try {
    await createNotification({
      recipient: meeting.ownerId,
      type: completed ? "ai" : "processing",
      title: completed ? "AI Summary Ready" : "Processing Failed",
      description: meeting.title,
      meetingId: meeting._id,
      link: `/meetings/${meeting._id}`,
    });
  } catch {
    console.warn(`Could not notify the owner of meeting ${meeting._id}.`);
  }
}

export async function processNextMeeting() {
  const now = new Date();
  const leaseId = randomUUID();
  const meeting = await Meeting.findOneAndUpdate(
    {
      source: "upload",
      status: { $ne: "deleted" },
      "recording.publicId": { $type: "string", $ne: "" },
      $or: [
        { processingStatus: "pending", processingRetryAt: null },
        { processingStatus: "pending", processingRetryAt: { $lte: now } },
        { processingStatus: "processing", processingLeaseUntil: null },
        { processingStatus: "processing", processingLeaseUntil: { $lte: now } },
      ],
    },
    {
      $set: { processingStatus: "processing", processingLeaseId: leaseId, processingLeaseUntil: new Date(Date.now() + LEASE_MS) },
      $inc: { processingAttempts: 1 },
    },
    { new: true, sort: { createdAt: 1 } },
  ).select("+processingAttempts").lean();
  if (!meeting) return false;

  const owned = { _id: meeting._id, processingStatus: "processing", processingLeaseId: leaseId };
  const args = { meetingId: meeting._id, userId: meeting.ownerId };
  let leaseLost = false;
  const heartbeat = setInterval(async () => {
    try {
      const result = await Meeting.updateOne(owned, { $set: { processingLeaseUntil: new Date(Date.now() + LEASE_MS) } });
      if (!result.matchedCount) leaseLost = true;
    } catch {
      // A brief database outage can recover before the lease expires.
      console.warn(`Could not renew processing lease for meeting ${meeting._id}.`);
    }
  }, 30_000);

  async function checkpoint(stage) {
    if (leaseLost) return false;
    const result = await Meeting.updateOne(owned, { $set: { processingStage: stage } });
    return result.matchedCount > 0;
  }

  try {
    if (meeting.processingAttempts > MAX_ATTEMPTS) {
      throw new Error("Processing was interrupted too many times.");
    }
    const start = Math.max(0, STAGES.indexOf(meeting.processingStage));
    if (start === 0) {
      if (!(await checkpoint("transcription"))) return true;
      await transcribeMeeting(args);
    }
    if (start <= 1) {
      if (!(await checkpoint("speakers"))) return true;
      await applyTranscriptDiarization(args);
    }
    if (!(await checkpoint("insights"))) return true;
    const hasInsights = await MeetingInsights.exists({ meetingId: meeting._id, status: "completed" });
    if (!hasInsights) await generateMeetingInsights(args);

    const result = await Meeting.updateOne(owned, {
      $set: { processingStatus: "completed", processingStage: null, processingError: null },
      $unset: { processingLeaseId: "", processingLeaseUntil: "", processingRetryAt: "" },
    });
    if (result.matchedCount) await notify(meeting, true);
  } catch (error) {
    console.error(`Meeting processing failed for ${meeting._id} (attempt ${meeting.processingAttempts}, ${error.name}).`);
    const status = error.status ?? error.statusCode;
    const transient = status === 429 || status >= 500 ||
      ["APIConnectionError", "APIConnectionTimeoutError", "TimeoutError"].includes(error.name);
    const retry = meeting.processingAttempts < MAX_ATTEMPTS && transient;
    const result = await Meeting.updateOne(owned, {
      $set: {
        processingStatus: retry ? "pending" : "failed",
        processingRetryAt: retry ? new Date(Date.now() + 30_000 * meeting.processingAttempts) : null,
        processingError: retry ? null : "MeetMind could not finish processing this recording. Try processing it again.",
      },
      $unset: { processingLeaseId: "", processingLeaseUntil: "" },
    });
    if (result.matchedCount && !retry) await notify(meeting, false);
  } finally {
    clearInterval(heartbeat);
  }
  return true;
}

export function startMeetingWorker() {
  async function tick() {
    try {
      await processNextMeeting();
    } catch {
      console.error("Meeting worker could not access the processing queue.");
    } finally {
      setTimeout(tick, 2000);
    }
  }
  void tick();
}
