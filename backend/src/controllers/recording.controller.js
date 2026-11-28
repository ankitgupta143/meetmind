import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getRecordingForOwner, openRecording } from "../services/recording.service.js";

export async function streamRecordingController(req, res, next) {
  const abort = new AbortController();
  const disconnect = () => abort.abort();
  res.once("close", disconnect);
  res.set("Cache-Control", "private, no-store");
  try {
    const recording = await getRecordingForOwner({ meetingId: req.params.id, userId: req.user.id });
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(60_000)]);
    const upstream = await openRecording(recording, signal);
    const type = [upstream.headers.get("content-type")?.split(";")[0], recording.mimeType]
      .find((value) => /^(audio|video)\/[\w.+-]+$/.test(value || ""));
    res.type(type || "application/octet-stream");
    await pipeline(Readable.fromWeb(upstream.body), res, { signal });
  } catch (error) {
    if (!abort.signal.aborted && !res.headersSent) next(error);
  } finally {
    res.off("close", disconnect);
  }
}
