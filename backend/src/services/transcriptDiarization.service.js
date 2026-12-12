import Meeting from "../models/Meeting.js";
import Transcript from "../models/Transcript.js";
import { matchTranscriptSpeakers } from "../utils/matchTranscriptSpeakers.js";
import { diarizeMeeting } from "./diarization.service.js";
import MeetingInsights from "../models/MeetingInsights.js";
import { calculateSpeakerStats } from "../utils/calculateSpeakerStats.js";
import { withActiveMeetingWrite } from "../utils/writeLock.js";

export async function previewTranscriptDiarization({ meetingId, userId }) {
  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  })
    .select("_id")
    .lean();

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const transcript = await Transcript.findOne({
    meetingId: meeting._id,
    status: "completed",
  }).lean();

  if (!transcript) {
    const error = new Error("Transcript not found or not completed.");
    error.code = "TRANSCRIPT_NOT_FOUND";
    throw error;
  }

  const diarizationSegments = await diarizeMeeting({ meetingId, userId });

  const transcriptSegments = transcript.segments ?? [];

  const mergedSegments = matchTranscriptSpeakers(
    transcriptSegments,
    diarizationSegments,
  );

  return {
    transcriptId: transcript._id,
    segments: mergedSegments,
  };
}

export async function applyTranscriptDiarization({ meetingId, userId, force = false }) {
  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  })
    .select("_id")
    .lean();

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const transcript = await Transcript.findOne({
    meetingId: meeting._id,
    status: "completed",
  });

  if (!transcript) {
    const error = new Error("Transcript not found or not completed.");
    error.code = "TRANSCRIPT_NOT_FOUND";
    throw error;
  }

  const alreadyDiarizedByDeepgram =
    !force &&
    transcript.provider === "deepgram" &&
    Array.isArray(transcript.segments) &&
    transcript.segments.length > 0;

  const skipUnavailableDiarization = !force && !process.env.DEEPGRAM_API_KEY;

  let mergedSegments = transcript.segments ?? [];
  if (!alreadyDiarizedByDeepgram && !skipUnavailableDiarization) {
    const diarizationSegments = await diarizeMeeting({
      meetingId,
      userId,
    });

    const transcriptSegments = transcript.segments ?? [];

    mergedSegments = matchTranscriptSpeakers(
      transcriptSegments,
      diarizationSegments,
    );

    await withActiveMeetingWrite({ meetingId: meeting._id, userId }, async (_meeting, session) => {
      await Transcript.updateOne(
        { _id: transcript._id },
        { $set: { segments: mergedSegments } },
        { session },
      );
    });
  }

  const speakerStats = calculateSpeakerStats(mergedSegments);

  const uniqueSpeakers = Array.from(
    new Set(mergedSegments.map((s) => s.speaker).filter(Boolean)),
  );

  await withActiveMeetingWrite({ meetingId: meeting._id, userId }, async (_meeting, session) => {
    if (uniqueSpeakers.length > 0) {
      await Meeting.updateOne(
        {
          _id: meeting._id,
          status: { $ne: "deleted" },
          $or: [
            { participants: { $exists: false } },
            { participants: { $size: 0 } },
          ],
        },
        {
          $set: {
            participants: uniqueSpeakers.map((name) => ({ name })),
          },
        },
        { session },
      );
    }

    await MeetingInsights.findOneAndUpdate(
      {
        meetingId: meeting._id,
      },
      {
        $set: {
          "analytics.speakerStats": speakerStats,
        },
      },
      { session },
    );
  });

  return {
    transcriptId: transcript._id,
    segments: mergedSegments,
    speakerStats,
  };
}
