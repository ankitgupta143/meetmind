import crypto from "node:crypto";
import os from "node:os";
import path from "path";
import multer from "multer";

export function getMaxMeetingUploadBytes() {
  return process.env.DEEPGRAM_API_KEY
    ? 100 * 1024 * 1024 // 100 MB (Cloudinary single-upload ceiling + Deepgram URL streaming)
    : 25 * 1024 * 1024; // 25 MB (Groq Whisper fallback ceiling)
}

const ALLOWED_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "video/mp4",
  "video/quicktime",
];

const ALLOWED_EXTENSIONS = [
  ".mp3",
  ".wav",
  ".m4a",
  ".mp4",
  ".mov",
];

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, os.tmpdir());
  },
  filename: (_req, file, callback) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.includes(ext) ? ext : ".bin";
    callback(null, `meetmind-upload-${crypto.randomUUID()}${safeExt}`);
  },
});

const fileFilter = (_req, file, callback) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const isValidMime = ALLOWED_MIME_TYPES.includes(file.mimetype);
  const isValidExt = ALLOWED_EXTENSIONS.includes(ext);

  if (isValidMime || (isValidExt && file.mimetype === "application/octet-stream")) {
    return callback(null, true);
  }

  const error = new Error("Only MP3, WAV, M4A, MP4, and MOV files are allowed.");
  error.code = "INVALID_MEETING_FILE_TYPE";
  error.receivedMimeType = file.mimetype;

  return callback(error);
};

export default {
  single(fieldName) {
    const middleware = multer({
      storage,
      limits: {
        fileSize: getMaxMeetingUploadBytes(),
      },
      fileFilter,
    }).single(fieldName);

    return (req, res, next) => middleware(req, res, next);
  },
};
