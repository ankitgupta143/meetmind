import { DeepgramClient } from "@deepgram/sdk";
import { getRecordingForOwner, signedRecordingUrl } from "./recording.service.js";

const deepgram = new DeepgramClient({
  apiKey: process.env.DEEPGRAM_API_KEY,
});

export async function transcribeAndDiarizeRecording(meetingIdOrOptions, maybeUserId) {
  const meetingId =
    typeof meetingIdOrOptions === "object" && meetingIdOrOptions !== null
      ? meetingIdOrOptions.meetingId
      : meetingIdOrOptions;

  const userId =
    typeof meetingIdOrOptions === "object" && meetingIdOrOptions !== null
      ? meetingIdOrOptions.userId
      : maybeUserId;

  if (!process.env.DEEPGRAM_API_KEY) {
    const error = new Error("Deepgram API key is not configured.");
    error.code = "DEEPGRAM_NOT_CONFIGURED";
    throw error;
  }

  const parsedTimeout = Number(process.env.DEEPGRAM_TIMEOUT_SECONDS);
  const timeoutInSeconds =
    Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 180;

  const recording = await getRecordingForOwner({ meetingId, userId });
  const response = await deepgram.listen.v1.media.transcribeUrl(
    {
      url: signedRecordingUrl(recording),
      model: "nova-3",
      diarize_model: "latest",
      utterances: true,
      smart_format: true,
      detect_language: true,
    },
    {
      timeoutInSeconds,
    },
  );

  const channel = response.results?.channels?.[0];
  const alternative = channel?.alternatives?.[0];
  const utterances = response.results?.utterances || [];
  const durationSeconds = Number(response.metadata?.duration) || 0;
  const language = channel?.detected_language?.toLowerCase() || "en";

  const segments = utterances
    .map((utterance) => ({
      speaker: `Speaker ${utterance.speaker ?? 0}`,
      startTime: Number(utterance.start) || 0,
      endTime: Number(utterance.end) || 0,
      text: utterance.transcript?.trim() || "",
    }))
    .filter((seg) => seg.text.length > 0);

  const rawText =
    alternative?.transcript?.trim() ||
    segments.map((seg) => seg.text).join(" ").trim();

  if (segments.length === 0 && rawText) {
    segments.push({
      speaker: "Speaker 0",
      startTime: 0,
      endTime: durationSeconds,
      text: rawText,
    });
  }

  return {
    segments,
    rawText,
    language,
    durationSeconds,
  };
}

export async function diarizeMeeting(meetingIdOrOptions, maybeUserId) {
  const { segments } = await transcribeAndDiarizeRecording(
    meetingIdOrOptions,
    maybeUserId,
  );
  return segments;
}
