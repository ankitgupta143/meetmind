import { randomUUID } from "node:crypto";
import Meeting from "../models/Meeting.js";
import Transcript from "../models/Transcript.js";
import MeetingInsights from "../models/MeetingInsights.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { deleteMeetingFromCloudinary } from "./cloudinary.service.js";
import { scrubMeetingsFromConversations } from "./globalConversation.service.js";
import { cleanupDeletingUserAccount } from "./user.service.js";

export async function processNextMeetingDeletion() {
  const lease = randomUUID();
  const now = new Date();
  const meeting = await Meeting.findOneAndUpdate(
    {
      status: "deleted",
      deletionRetryAt: { $lte: now },
      activeWrites: { $not: { $elemMatch: { expiresAt: { $gt: now } } } },
      $or: [
        { processingStatus: { $ne: "processing" } },
        { processingLeaseUntil: null },
        { processingLeaseUntil: { $lte: now } },
      ],
    },
    {
      $set: { deletionRetryAt: new Date(now.getTime() + 5 * 60_000), deletionLease: lease },
      $inc: { deletionAttempts: 1 },
    },
    { new: true, sort: { deletionRetryAt: 1 } },
  ).select("recording +deletionAttempts").lean();
  if (!meeting) return false;

  const owned = { _id: meeting._id, status: "deleted", deletionLease: lease };
  try {
    await deleteMeetingFromCloudinary(meeting.recording);
    await Promise.all([
      Transcript.deleteMany({ meetingId: meeting._id }),
      MeetingInsights.deleteMany({ meetingId: meeting._id }),
      Notification.deleteMany({ meetingId: meeting._id }),
      scrubMeetingsFromConversations({ meetingIds: [meeting._id] }),
    ]);
    await Meeting.deleteOne(owned);
  } catch {
    const delay = Math.min(60 * 60_000, 30_000 * 2 ** Math.min(meeting.deletionAttempts - 1, 7));
    console.warn(`Meeting cleanup will retry for ${meeting._id}.`);
    await Meeting.updateOne(owned, {
      $set: { deletionRetryAt: new Date(Date.now() + delay) },
      $unset: { deletionLease: "" },
    });
  }
  return true;
}

export async function processNextAccountDeletion() {
  const cutoff = new Date(Date.now() - 30_000);
  const stalledUser = await User.findOne({
    status: "deleting",
    deletedAt: { $lte: cutoff },
  })
    .select("_id avatar")
    .lean();

  if (!stalledUser) return false;
  await cleanupDeletingUserAccount(stalledUser);
  return true;
}

export function startMeetingDeletionWorker() {
  async function tick() {
    try {
      await processNextMeetingDeletion();
      await processNextAccountDeletion();
    } catch {
      console.error("Meeting deletion worker could not access the cleanup queue.");
    } finally {
      setTimeout(tick, 5000);
    }
  }
  void tick();
}
