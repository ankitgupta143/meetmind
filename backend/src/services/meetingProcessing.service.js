import { randomUUID } from "node:crypto";
import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";
import User from "../models/User.js";
import { generateMeetingInsights } from "./meetingInsights.service.js";
import { transcribeMeeting, transcribeMeetingWithDeepgram } from "./transcription.service.js";
import { applyTranscriptDiarization } from "./transcriptDiarization.service.js";
import { createNotification } from "./notification.service.js";
import { startPollingWorker } from "../utils/pollWorker.js";
import { reserveDailyUsage } from "./usageQuota.service.js";

const LEASE_MS = 120_000;
const MAX_ATTEMPTS = 3;
const STAGES = ["transcription", "speakers", "insights"];
const SAFE_USER_ERROR_CODES = new Set([
  "FILE_TOO_LARGE_FOR_TRANSCRIPTION",
  "TRANSCRIPT_EMPTY",
  "TRANSCRIPT_TOO_LARGE",
]);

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
    { returnDocument: "after", sort: { createdAt: 1 } },
  ).select("+processingAttempts").lean();
  if (!meeting) return false;

  const owned = {
    _id: meeting._id,
    status: { $ne: "deleted" },
    processingStatus: "processing",
    processingLeaseId: leaseId,
  };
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

  let deletedMidJob = false;
  try {
    const owner = await User.findById(meeting.ownerId).select("status").lean();
    if (!owner || owner.status !== "active") {
      await Meeting.updateOne(owned, {
        $set: {
          processingStatus: "failed",
          processingRetryAt: null,
          processingError: "Processing stopped because the account is unavailable.",
        },
        $unset: { processingLeaseId: "", processingLeaseUntil: "" },
      });
      return true;
    }
    if (meeting.processingAttempts > MAX_ATTEMPTS) {
      throw new Error("Processing was interrupted too many times.");
    }
    const quota = await reserveDailyUsage(meeting.ownerId, "processing");
    if (!quota.reserved) {
      await Meeting.updateOne(owned, {
        $set: { processingStatus: "pending", processingRetryAt: quota.resetAt },
        $inc: { processingAttempts: -1 },
        $unset: { processingLeaseId: "", processingLeaseUntil: "" },
      });
      return true;
    }
    const start = Math.max(0, STAGES.indexOf(meeting.processingStage));
    if (start === 0) {
      if (!(await checkpoint("transcription"))) return true;
      if (process.env.DEEPGRAM_API_KEY) {
        await transcribeMeetingWithDeepgram(args);
      } else {
        await transcribeMeeting(args);
      }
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
    if (error?.code === "MEETING_NOT_FOUND") {
      deletedMidJob = true;
    }
    const status = error.status ?? error.statusCode;
    const requestId =
      error?.headers?.get?.("x-request-id") || error?.request_id || "n/a";
    console.error(
      `Meeting processing failed for ${meeting._id} (attempt=${meeting.processingAttempts}, stage=${meeting.processingStage || "n/a"}, status=${status || "n/a"}, code=${error.code || "n/a"}, name=${error.name || "Error"}, requestId=${requestId}).`,
    );
    const transient =
      status === 429 ||
      status >= 500 ||
      (error.name === "DeepgramError" && status == null) ||
      [
        "APIConnectionError",
        "APIConnectionTimeoutError",
        "DeepgramTimeoutError",
        "TimeoutError",
        "AbortError",
      ].includes(error.name);
    const retry = meeting.processingAttempts < MAX_ATTEMPTS && transient;
    let safeErrorMessage =
      "MeetMind could not finish processing this recording. Try processing it again.";
    if (!retry) {
      if (SAFE_USER_ERROR_CODES.has(error.code) && error.message) {
        safeErrorMessage = error.message;
      } else if (status === 429) {
        safeErrorMessage =
          "AI provider is temporarily rate-limited. Wait 1 minute and click Retry processing.";
      } else if (
        ["DeepgramTimeoutError", "TimeoutError", "APIConnectionTimeoutError"].includes(
          error.name,
        )
      ) {
        safeErrorMessage =
          "Audio processing timed out for this recording. Please try processing it again.";
      }
    }
    const result = await Meeting.updateOne(owned, {
      $set: {
        processingStatus: retry ? "pending" : "failed",
        processingRetryAt: retry ? new Date(Date.now() + 30_000 * meeting.processingAttempts) : null,
        processingError: retry ? null : safeErrorMessage,
      },
      $unset: { processingLeaseId: "", processingLeaseUntil: "" },
    });
    if (result.matchedCount && !retry) await notify(meeting, false);
  } finally {
    clearInterval(heartbeat);
    if (deletedMidJob) {
      await Meeting.updateOne(
        { _id: meeting._id, status: "deleted", processingLeaseId: leaseId },
        { $unset: { processingLeaseId: "", processingLeaseUntil: "" } },
      ).catch(() => {});
    }
  }
  return true;
}

export function startMeetingWorker() {
  return startPollingWorker(processNextMeeting, 2000, "Meeting worker could not access the processing queue.");
}
