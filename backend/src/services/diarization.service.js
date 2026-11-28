import { DeepgramClient } from "@deepgram/sdk";
import { getRecordingForOwner, signedRecordingUrl } from "./recording.service.js";

const deepgram = new DeepgramClient({
  apiKey: process.env.DEEPGRAM_API_KEY,
});

export async function diarizeMeeting(meetingIdOrOptions, maybeUserId) {
  const meetingId =
    typeof meetingIdOrOptions === "object" && meetingIdOrOptions !== null
      ? meetingIdOrOptions.meetingId
      : meetingIdOrOptions;

  const userId =
    typeof meetingIdOrOptions === "object" && meetingIdOrOptions !== null
      ? meetingIdOrOptions.userId
      : maybeUserId;

  const recording = await getRecordingForOwner({ meetingId, userId });
  const response = await deepgram.listen.v1.media.transcribeUrl({
    url: signedRecordingUrl(recording),
    model: "nova-3",
    diarize_model: "latest",
    utterances: true,
    smart_format: true,
  });

  const utterances = response.results?.utterances || [];

  return utterances.map((utterance) => ({
    speaker: `Speaker ${utterance.speaker}`,
    startTime: utterance.start,
    endTime: utterance.end,
    text: utterance.transcript,
  }));
}
