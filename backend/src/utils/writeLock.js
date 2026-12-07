import { randomUUID } from "node:crypto";
import Meeting from "../models/Meeting.js";

const WRITE_LEASE_MS = 60_000;

/**
 * Execute `fn` while holding an atomic short-lived write reservation on an active
 * (non-deleted) Meeting document so concurrent deletion cleanup waits until this
 * write settles and never races with recreating Transcript/MeetingInsights rows.
 */
export async function withActiveMeetingWrite({ meetingId, userId }, fn) {
  const writeToken = randomUUID();
  const expiresAt = new Date(Date.now() + WRITE_LEASE_MS);

  const reserved = await Meeting.findOneAndUpdate(
    { _id: meetingId, ownerId: userId, status: { $ne: "deleted" } },
    { $push: { activeWrites: { token: writeToken, expiresAt } } },
    { returnDocument: "after" }
  );

  if (!reserved) {
    const err = new Error("Meeting not found.");
    err.code = "MEETING_NOT_FOUND";
    throw err;
  }

  try {
    return await fn(reserved);
  } finally {
    await Meeting.updateOne(
      { _id: meetingId },
      { $pull: { activeWrites: { token: writeToken } } }
    ).catch(() => {});
  }
}
