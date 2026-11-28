import mongoose from "mongoose";
import Meeting from "../models/Meeting.js";
import cloudinary from "../config/cloudinary.js";

function missingRecording() {
  return Object.assign(new Error("Recording not found."), { code: "MEETING_NOT_FOUND" });
}

export async function protectRecording(meeting) {
  const recording = meeting.recording;
  if (!recording?.publicId) throw missingRecording();
  if (recording.deliveryType === "authenticated" && recording.format && recording.resourceType) return recording;

  const resourceType = recording.resourceType ||
    (recording.url?.includes("/raw/upload/") ? "raw" : "video");
  let asset;
  try {
    asset = await cloudinary.uploader.rename(recording.publicId, recording.publicId, {
      resource_type: resourceType,
      type: "upload",
      to_type: "authenticated",
      invalidate: true,
      timeout: 30_000,
    });
  } catch {
    // Recover if another request moved the asset, or the provider response was lost.
    asset = await cloudinary.api.resource(recording.publicId, {
      resource_type: resourceType,
      type: "authenticated",
      timeout: 30_000,
    });
  }

  const format = asset.format || (resourceType === "raw" ? recording.publicId.split(".").at(-1) : null);
  if (asset.type !== "authenticated" || !format) throw new Error("Recording protection could not be confirmed.");

  const result = await Meeting.updateOne(
    { _id: meeting._id, status: { $ne: "deleted" }, "recording.publicId": recording.publicId },
    {
      $set: {
        "recording.deliveryType": "authenticated",
        "recording.resourceType": resourceType,
        "recording.format": format,
      },
      $unset: { "recording.url": "" },
    },
  );
  if (!result.matchedCount) throw missingRecording();
  return { ...recording, deliveryType: "authenticated", resourceType, format };
}

export async function getRecordingForOwner({ meetingId, userId }) {
  if (!mongoose.isObjectIdOrHexString(meetingId)) throw missingRecording();
  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
    "recording.publicId": { $type: "string", $ne: "" },
  }).select("+recording.url").lean();
  if (!meeting) throw missingRecording();
  try {
    return await protectRecording(meeting);
  } catch (error) {
    if (error.code === "MEETING_NOT_FOUND") throw error;
    throw storageUnavailable();
  }
}

export function signedRecordingUrl(recording) {
  if (recording.deliveryType !== "authenticated" || !recording.publicId || !recording.format) {
    throw new Error("Cannot sign an unprotected recording.");
  }
  return cloudinary.utils.private_download_url(recording.publicId, recording.format, {
    resource_type: recording.resourceType,
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 600,
  });
}

function storageUnavailable() {
  return Object.assign(new Error("Recording storage temporarily unavailable."), {
    code: "RECORDING_STORAGE_UNAVAILABLE",
    status: 502,
  });
}

export async function openRecording(recording, signal, range) {
  try {
    const response = await fetch(signedRecordingUrl(recording), {
      signal,
      redirect: "error",
      headers: range ? { Range: range } : undefined,
    });
    if ((response.ok || response.status === 416) && response.body) return response;
    throw new Error("Cloudinary did not return recording bytes.");
  } catch {
    throw storageUnavailable();
  }
}
