export function errorHandler(err, req, res, next) {
  if (err.code !== "REFRESH_TOKEN_REQUIRED") {
    if (process.env.NODE_ENV === "production") {
      console.error("Request failed.", { name: err.name, code: err.code, status: err.status });
    } else {
      console.error(err);
    }
  }

  if (["EMAIL_NOT_VERIFIED", "LINKED_PROVIDER_REQUIRED", "VERIFICATION_PASSWORD_REQUIRED",
    "EXPIRED_OR_INVALID_TOKEN", "INVALID_RESET_TOKEN", "INVALID_VERIFICATION_TOKEN",
    "INVALID_2FA_CODE", "INVALID_2FA_TOKEN", "INVALID_USER", "2FA_ALREADY_ENABLED"].includes(err.code)) {
    return res.status(err.status || 400).json({ success: false, message: err.message });
  }

  const slackErrorStatus = {
    SLACK_NOT_CONNECTED: 409,
    SLACK_NOT_CONFIGURED: 409,
    SLACK_DELIVERY_REJECTED: 502,
    SLACK_DELIVERY_UNCONFIRMED: 502,
  }[err.code];

  if (slackErrorStatus) {
    return res.status(slackErrorStatus).json({
      success: false,
      message: err.message,
    });
  }

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      const maxMb = process.env.DEEPGRAM_API_KEY ? 100 : 25;
      return res.status(400).json({
        success: false,
        message: `Recording must be ${maxMb} MB or smaller. For very large video files, extract or compress to MP3/M4A first.`,
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "FILE_TOO_LARGE_FOR_TRANSCRIPTION") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Groq API returned 413 — file was too large for Whisper
  if (err.status === 413 || err.error?.error?.code === "request_too_large") {
    return res.status(400).json({
      success: false,
      message: "Recording is too large for transcription (Groq limit: 25 MB). Please re-upload as MP3 or M4A.",
    });
  }

  if (err.code === "AI_SERVICE_ERROR") {
    return res.status(503).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "INVALID_FILE_TYPE" || err.code === "INVALID_FILE_SIGNATURE") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "AVATAR_REQUIRES") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "EMAIL_ALREADY_EXISTS") {
    return res.status(409).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
    });
  }

  if (err.code === "INVALID_CREDENTIALS" || err.code === "INVALID_PASSWORD") {
    return res.status(401).json({
      success: false,
      message: err.code === "INVALID_PASSWORD" ? err.message : "Invalid email or password.",
    });
  }

  if (err.code === "PASSWORD_REQUIRED" || err.code === "CONFIRMATION_REQUIRED") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "WRONG_AUTH_PROVIDER") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "ACCOUNT_SUSPENDED") {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "ACCOUNT_DELETED") {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  if (
    err.code === "REFRESH_TOKEN_REQUIRED" ||
    err.code === "INVALID_REFRESH_TOKEN" ||
    err.code === "ACCOUNT_NOT_ACTIVE" ||
    err.code === "SESSION_REVOKED" ||
    err.code === "SESSION_EXPIRED"
  ) {
    return res.status(401).json({
      success: false,
      message: "Authentication session is invalid.",
    });
  }

  if (err.code === "USER_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: "User not found.",
    });
  }

  if (err.code === "USER_DELETED") {
    return res.status(404).json({
      success: false,
      message: "User account no longer exists.",
    });
  }

  if (err.code === "RECORDING_STORAGE_UNAVAILABLE" || err.code === "MEETING_DELETE_REQUIRED") {
    return res.status(err.code === "RECORDING_STORAGE_UNAVAILABLE" ? 502 : 400).json({
      success: false, message: err.message,
    });
  }

  if (err.code === "MEETING_PROCESSING") {
    return res.status(409).json({ success: false, message: err.message });
  }

  if (err.code === "MEETING_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: err.message || "Meeting not found.",
    });
  }

  if (
    err.code === "INSIGHTS_NOT_FOUND" ||
    err.code === "ACTION_ITEM_NOT_FOUND" ||
    err.code === "DECISION_NOT_FOUND"
  ) {
    return res.status(404).json({
      success: false,
      message: err.message,
    });
  }

  if (
    err.code === "INVALID_ACTION_ITEM_INDEX" ||
    err.code === "INVALID_ACTION_ITEM_ID" ||
    err.code === "INVALID_DECISION_ID" ||
    err.code === "INVALID_ACTION_ITEM_TITLE" ||
    err.code === "INVALID_ACTION_ITEM_DESCRIPTION" ||
    err.code === "INVALID_ACTION_ITEM_ASSIGNEE" ||
    err.code === "INVALID_ACTION_ITEM_DUE_DATE" ||
    err.code === "INVALID_ACTION_ITEM_PRIORITY" ||
    err.code === "INVALID_ACTION_ITEM_STATUS"
  ) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "TRANSCRIPT_NOT_FOUND") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === "CONVERSATION_NOT_FOUND") {
    return res.status(404).json({
      success: false,
      message: err.message || "Conversation not found.",
    });
  }

  if (
    err.code === "INVALID_CONVERSATION_ID" ||
    err.code === "INVALID_WEBHOOK_URL" ||
    err.code === "MESSAGE_REQUIRED" ||
    err.code === "Message_REQUIRED" ||
    err.code === "MESSAGE_TOO_LONG" ||
    err.code === "TITLE_TOO_LONG" ||
    err.code === "TITLE_REQUIRED"
  ) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal Server Error.",
  });
}
