import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getRecordingForOwner, openRecording } from "../services/recording.service.js";
import { createRecordingPlaybackToken, verifyRecordingPlaybackToken } from "../services/token.service.js";

export async function recordingPlaybackTicketController(req, res) {
  res.set("Cache-Control", "private, no-store");
  await getRecordingForOwner({ meetingId: req.params.id, userId: req.user.id });
  const token = createRecordingPlaybackToken(req.user.id, req.params.id);
  res.json({ token });
}

export function authenticateRecordingPlayback(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  try {
    req.user = { id: verifyRecordingPlaybackToken(req.query.token, req.params.id) };
  } catch {
    return res.status(401).json({ message: "Recording playback authorization expired or is invalid." });
  }
  next();
}

export async function streamRecordingController(req, res, next) {
  const abort = new AbortController();
  const disconnect = () => abort.abort();
  res.once("close", disconnect);
  res.set("Cache-Control", "private, no-store");
  try {
    const recording = await getRecordingForOwner({ meetingId: req.params.id, userId: req.user.id });
    const range = req.headers.range;
    if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return res.status(400).end();
    const headerTimeout = setTimeout(disconnect, 60_000);
    let upstream;
    try {
      upstream = await openRecording(recording, abort.signal, range);
    } finally {
      clearTimeout(headerTimeout);
    }
    res.status(upstream.status);
    for (const header of ["accept-ranges", "content-range"]) {
      const value = upstream.headers.get(header);
      if (value) res.set(header, value);
    }
    const encoding = upstream.headers.get("content-encoding");
    const length = upstream.headers.get("content-length");
    if ((!encoding || encoding === "identity") && /^\d+$/.test(length || "")) res.set("Content-Length", length);
    const type = [upstream.headers.get("content-type")?.split(";")[0], recording.mimeType]
      .find((value) => /^(audio|video)\/[\w.+-]+$/.test(value || ""));
    res.type(type || "application/octet-stream");
    await pipeline(Readable.fromWeb(upstream.body), res, { signal: abort.signal });
  } catch (error) {
    if (!res.destroyed && !res.headersSent) next(error);
  } finally {
    res.off("close", disconnect);
  }
}
