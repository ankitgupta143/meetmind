import fs from "node:fs";
import cloudinary from "../config/cloudinary.js";

export const uploadBufferToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "meetmind/avatars",
        resource_type: "image",
        ...options,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      },
    );
    uploadStream.end(buffer);
  });
};

export const deleteFromCloudinary = (publicId) => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      },
    );
  });
};

export const uploadMeetingToCloudinary = (source, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "meetmind/meetings",
        resource_type: "video",
        ...options,
        type: "authenticated",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      },
    );

    if (Buffer.isBuffer(source)) {
      uploadStream.end(source);
      return;
    }

    const readStream = fs.createReadStream(source);
    readStream.on("error", (err) => {
      uploadStream.destroy(err);
      reject(err);
    });
    readStream.pipe(uploadStream);
  });
};

export async function deleteMeetingFromCloudinary(recording) {
  if (!recording?.publicId) return;

  const resourceTypes = recording.resourceType ? [recording.resourceType] : ["video", "raw"];
  // Legacy records can have been moved to authenticated delivery before their metadata was saved.
  const types = ["authenticated", "private"].includes(recording.deliveryType)
    ? [recording.deliveryType]
    : ["upload", "authenticated"];
  for (const type of types) {
    for (const resourceType of resourceTypes) {
      const response = await cloudinary.uploader.destroy(recording.publicId, {
        resource_type: resourceType,
        type,
        invalidate: true,
        timeout: 30_000,
      });
      if (!["ok", "not found"].includes(response?.result)) {
        throw new Error("Cloudinary did not confirm recording deletion.");
      }
    }
  }
}
