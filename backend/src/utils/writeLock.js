import { randomUUID } from "node:crypto";
import Meeting from "../models/Meeting.js";

/**
 * Write the parent and its derived records in one transaction. Deletion also
 * writes the parent, so MongoDB orders the two operations or retries a conflict.
 * Provider requests must finish before entering this transaction.
 */
export async function withActiveMeetingWrite({ meetingId, userId }, fn) {
  const writeToken = randomUUID();

  return Meeting.db.transaction(async (session) => {
    const meeting = await Meeting.findOneAndUpdate(
      { _id: meetingId, ownerId: userId, status: { $ne: "deleted" } },
      { $push: { activeWrites: { token: writeToken } } },
      { returnDocument: "after", session },
    );
    if (!meeting) {
      const err = new Error("Meeting not found.");
      err.code = "MEETING_NOT_FOUND";
      throw err;
    }

    const result = await fn(meeting, session);
    await Meeting.updateOne(
      { _id: meetingId },
      { $pull: { activeWrites: { token: writeToken } } },
      { session },
    );
    return result;
  });
}
