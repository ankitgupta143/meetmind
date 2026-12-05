import mongoose from "mongoose";

import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";
import { resolveSubdocumentTarget } from "../utils/subdocLookup.js";

async function verifyMeetingOwnership({ meetingId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(meetingId)) {
    return null;
  }

  return Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  })
    .select("_id")
    .lean();
}

export async function getMeetingDecisions({ meetingId, userId }) {
  const meeting = await verifyMeetingOwnership({
    meetingId,
    userId,
  });

  if (!meeting) {
    return null;
  }

  const insights = await MeetingInsights.findOne({
    meetingId: meeting._id,
  }).lean();

  if (!insights) {
    return null;
  }

  return {
    decisions: insights.decisions || [],
  };
}

export async function updateMeetingDecision({
  meetingId,
  userId,
  decisionId,
  index,
  updates,
}) {
  const rawIdentifier = decisionId !== undefined ? decisionId : index;

  const meeting = await verifyMeetingOwnership({
    meetingId,
    userId,
  });

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const insights = await MeetingInsights.findOne({
    meetingId: meeting._id,
  });

  if (!insights) {
    const error = new Error("Meeting insights not found.");
    error.code = "INSIGHTS_NOT_FOUND";
    throw error;
  }

  const target = resolveSubdocumentTarget(
    insights.decisions || [],
    rawIdentifier,
    "INVALID_DECISION_ID"
  );

  if (target.notFound) {
    const error = new Error("Decision not found.");
    error.code = "DECISION_NOT_FOUND";
    throw error;
  }

  const decision = insights.decisions[target.index];

  if (updates.title !== undefined) {
    decision.title = updates.title.trim();
  }

  if (updates.description !== undefined) {
    decision.description = updates.description.trim();
  }

  if (updates.owner !== undefined) {
    decision.owner = updates.owner?.trim() || null;
  }

  await insights.save();

  return decision;
}

export async function deleteMeetingDecision({ meetingId, userId, decisionId, index }) {
  const rawIdentifier = decisionId !== undefined ? decisionId : index;

  const meeting = await verifyMeetingOwnership({
    meetingId,
    userId,
  });

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const insights = await MeetingInsights.findOne({
    meetingId: meeting._id,
  });

  if (!insights) {
    const error = new Error("Meeting insights not found.");
    error.code = "INSIGHTS_NOT_FOUND";
    throw error;
  }

  const target = resolveSubdocumentTarget(
    insights.decisions || [],
    rawIdentifier,
    "INVALID_DECISION_ID"
  );

  if (target.notFound) {
    const error = new Error("Decision not found.");
    error.code = "DECISION_NOT_FOUND";
    throw error;
  }

  const deletedDecision = insights.decisions[target.index];

  insights.decisions.splice(target.index, 1);

  await insights.save();

  return deletedDecision;
}


/**
 * Create a new decision in meeting insights
 */
export async function createMeetingDecision({
  meetingId,
  userId,
  decisionData = {},
}) {
  const meeting = await verifyMeetingOwnership({
    meetingId,
    userId,
  });

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  let insights = await MeetingInsights.findOne({
    meetingId: meeting._id,
  });

  if (!insights) {
    insights = await MeetingInsights.create({
      meetingId: meeting._id,
      decisions: [],
    });
  }

  const title = (decisionData.title || "").trim();
  if (!title) {
    const error = new Error("Decision title cannot be empty.");
    error.code = "INVALID_DECISION_TITLE";
    throw error;
  }

  const newDecision = {
    title,
    description: (decisionData.description || "").trim(),
    owner: decisionData.owner ? decisionData.owner.trim() : null,
  };

  insights.decisions.push(newDecision);
  await insights.save();

  const savedDecision = insights.decisions[insights.decisions.length - 1] || newDecision;

  return {
    decision: savedDecision,
    decisions: insights.decisions,
  };
}
