import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Meeting from "../models/Meeting.js";
import User from "../models/User.js";
import { deleteMeetingFromCloudinary, uploadMeetingToCloudinary } from "./cloudinary.service.js";
import { scrubMeetingsFromConversations } from "./globalConversation.service.js";

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getUserMeetings({
  userId,
  page = 1,
  limit = 10,
  search = "",
  status = "all",
  sortBy = "date",
  sortOrder = "desc",
}) {
  const skip = (page - 1) * limit;

  const filter = {
    ownerId: new mongoose.Types.ObjectId(userId),
    status: { $ne: "deleted" },
  };

  // Status Filter
  if (status && status !== "all") {
    const normalizedStatus = String(status).toLowerCase();
    if (normalizedStatus === "completed" || normalizedStatus === "ready") {
      filter.processingStatus = "completed";
    } else if (normalizedStatus === "processing") {
      filter.processingStatus = { $in: ["processing", "pending"] };
    } else if (normalizedStatus === "failed") {
      filter.processingStatus = "failed";
    }
  }

  // Keyword / Search Filter
  const trimmedSearch = (search || "").trim();
  if (trimmedSearch) {
    const searchRegex = new RegExp(escapeRegex(trimmedSearch), "i");
    filter.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { "participants.name": searchRegex },
    ];
  }

  // Sorting
  const order = sortOrder === "asc" ? 1 : -1;
  let sortCriteria = { meetingDate: order, createdAt: order };

  if (sortBy === "title") {
    sortCriteria = { title: order };
  } else if (sortBy === "duration") {
    sortCriteria = { durationSeconds: order };
  }

  const [meetings, total] = await Promise.all([
    Meeting.find(filter)
      .sort(sortCriteria)
      .skip(skip)
      .limit(limit)
      .lean(),

    Meeting.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    meetings,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getUserMeetingById({ meetingId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(meetingId)) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  }).lean();

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  return meeting;
}

export async function createMeeting({ userId, file }) {
  if (!file) {
    const error = new Error("Meeting recording is required.");
    error.code = "MEETING_FILE_REQUIRED";
    throw error;
  }

  const uploadToken = randomUUID();
  const uploadLeaseUntil = new Date(Date.now() + 5 * 60_000);
  const activeUserBeforeUpload = await User.findOneAndUpdate(
    {
      _id: userId,
      status: "active",
    },
    {
      $push: { activeUploads: { token: uploadToken, expiresAt: uploadLeaseUntil } },
    },
    { returnDocument: "after" }
  )
    .select("_id")
    .lean();

  if (!activeUserBeforeUpload) {
    const error = new Error("User account no longer exists.");
    error.code = "USER_DELETED";
    throw error;
  }

  let result = null;
  try {
    const mediaSource = file.path || file.buffer;
    result = await uploadMeetingToCloudinary(mediaSource, {
      folder: "meetmind/meetings",
      resource_type: "video",
    });

    const title = file.originalname.replace(/\.[^/.]+$/, "").trim();

    if (result.type !== "authenticated" || !result.public_id || !result.format || !result.resource_type) {
      const error = new Error("Private recording storage could not be confirmed.");
      error.code = "RECORDING_STORAGE_UNAVAILABLE";
      throw error;
    }

    const meetingData = {
      ownerId: new mongoose.Types.ObjectId(userId),
      title: title || "Untitled Meeting",
      meetingDate: new Date(),
      source: "upload",
      status: "draft",
      processingStatus: "pending",
      durationSeconds: result.duration || 0,
      recording: {
        deliveryType: "authenticated",
        resourceType: result.resource_type,
        format: result.format,
        publicId: result.public_id,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        durationSeconds: result.duration || null,
      }
    };

    return await User.db.transaction(async (session) => {
      // Account deletion updates this same user document before its cleanup sweep.
      const result = await User.updateOne(
        { _id: userId, status: "active", "activeUploads.token": uploadToken },
        { $pull: { activeUploads: { token: uploadToken } } },
        { session },
      );
      if (!result.matchedCount) {
        const error = new Error("User account no longer exists.");
        error.code = "USER_DELETED";
        throw error;
      }

      const [meeting] = await Meeting.create([meetingData], { session });
      return meeting;
    });
  } catch (error) {
    // If MongoDB creation fails or user was deleting after Cloudinary succeeded,
    // remove the uploaded recording so we don't leave an orphaned file in Cloudinary.
    if (result?.public_id && !error.hasErrorLabel?.("UnknownTransactionCommitResult")) {
      try {
        await deleteMeetingFromCloudinary({
          publicId: result.public_id,
          resourceType: result.resource_type,
          deliveryType: result.type,
        });
      } catch {
        console.error("Failed to clean up a recording after meeting creation failed.");
      }
    }

    throw error;
  } finally {
    await User.updateOne(
      { _id: userId },
      { $pull: { activeUploads: { token: uploadToken } } }
    ).catch(() => {});
  }
}

export async function updateMeeting({ meetingId, userId, updates = {} }) {
  if (!mongoose.Types.ObjectId.isValid(meetingId)) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const setOperations = {};

  if (updates.title !== undefined) {
    const cleanTitle = updates.title.trim();
    if (!cleanTitle) {
      const error = new Error("Meeting title cannot be empty.");
      error.code = "INVALID_MEETING_TITLE";
      throw error;
    }
    setOperations.title = cleanTitle;
  }

  if (updates.description !== undefined) {
    setOperations.description = updates.description.trim();
  }

  if (updates.meetingDate !== undefined) {
    const parsedDate = new Date(updates.meetingDate);
    if (isNaN(parsedDate.getTime())) {
      const error = new Error("Invalid meeting date.");
      error.code = "INVALID_MEETING_DATE";
      throw error;
    }
    setOperations.meetingDate = parsedDate;
  }

  if (updates.durationSeconds !== undefined) {
    setOperations.durationSeconds = Math.max(0, Number(updates.durationSeconds) || 0);
  }

  if (updates.participants !== undefined) {
    setOperations.participants = Array.isArray(updates.participants)
      ? updates.participants
          .map((p) => {
            if (typeof p === "string") {
              const name = p.trim();
              return name ? { name, email: "" } : null;
            }
            if (p && typeof p === "object") {
              const name = p.name ? p.name.trim() : "";
              const email = p.email ? p.email.trim().toLowerCase() : "";
              if (name || email) {
                return { name, email };
              }
            }
            return null;
          })
          .filter(Boolean)
      : [];
  }

  if (updates.isFavorite !== undefined) {
    setOperations.isFavorite = Boolean(updates.isFavorite);
  }

  if (updates.isPinned !== undefined) {
    setOperations.isPinned = Boolean(updates.isPinned);
  }

  if (updates.status === "deleted") {
    const error = new Error("Use the meeting deletion endpoint to delete a meeting.");
    error.code = "MEETING_DELETE_REQUIRED";
    throw error;
  }
  if (updates.status !== undefined) setOperations.status = updates.status;

  if (Object.keys(setOperations).length === 0) {
    const error = new Error("No fields provided to update.");
    error.code = "NO_UPDATES_PROVIDED";
    throw error;
  }

  const meeting = await Meeting.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(meetingId),
      ownerId: new mongoose.Types.ObjectId(userId),
      status: { $ne: "deleted" },
    },
    {
      $set: setOperations,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();

  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  return meeting;
}

export async function deleteMeeting({ meetingId, userId }) {
  if (!mongoose.Types.ObjectId.isValid(meetingId)) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const meetingObjectId = new mongoose.Types.ObjectId(meetingId);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const ownerFilter = { _id: meetingObjectId, ownerId: userObjectId };
  const meeting = await Meeting.findOneAndUpdate({
    ...ownerFilter,
    status: { $ne: "deleted" },
  }, {
    $set: { status: "deleted", deletionRetryAt: new Date(), deletionAttempts: 0 },
  }, { returnDocument: "after" }).select("_id").lean();

  if (meeting || await Meeting.exists({ ...ownerFilter, status: "deleted", deletionRetryAt: { $exists: true } })) {
    try {
      await scrubMeetingsFromConversations({
        ownerId: userObjectId,
        meetingIds: [meetingObjectId],
      });
    } catch {
      // Non-blocking: deletion worker repeats the scrub before finalizing removal.
    }
    return { id: meetingObjectId, deleted: true, cleanupPending: true };
  }
  const error = new Error("Meeting not found.");
  error.code = "MEETING_NOT_FOUND";
  throw error;
}
