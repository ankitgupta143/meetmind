import assert from "node:assert/strict";
import { once } from "node:events";
import { PassThrough } from "node:stream";
import test from "node:test";
import cloudinary from "../src/config/cloudinary.js";
import {
  authenticateRecordingPlayback,
  recordingPlaybackTicketController,
  streamRecordingController,
} from "../src/controllers/recording.controller.js";
import { authenticate } from "../src/middlewares/auth.middleware.js";
import { errorHandler } from "../src/middlewares/error.middleware.js";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import Notification from "../src/models/Notification.js";
import Transcript from "../src/models/Transcript.js";
import GlobalConversation from "../src/models/GlobalConversation.js";
import User from "../src/models/User.js";
import { processNextMeetingDeletion } from "../src/services/meetingDeletion.service.js";
import { deleteMeeting } from "../src/services/meeting.service.js";
import { protectRecording } from "../src/services/recording.service.js";
import { generateAccessToken } from "../src/services/token.service.js";

const ownerId = "000000000000000000000001";
const otherId = "000000000000000000000002";
const meetingId = "000000000000000000000003";
const recording = {
  publicId: "meetmind/meetings/fixture",
  deliveryType: "authenticated",
  resourceType: "video",
  format: "mp4",
};
const mockSignedUrl = "https://api.cloudinary.com/v1_1/test/video/download?signature=fixture";

async function endpointRequest(userId, { ticket, range, issueTicket = false, id = meetingId } = {}) {
  const req = {
    headers: {
      ...(userId ? { authorization: `Bearer ${generateAccessToken({ userId, role: "user" })}` } : {}),
      ...(range ? { range } : {}),
    },
    params: { id },
    query: { token: ticket },
  };
  const res = new PassThrough();
  const headers = new Map();
  const body = [];
  res.on("data", (chunk) => body.push(chunk));
  res.statusCode = 200;
  res.set = (key, value) => { headers.set(key.toLowerCase(), value); return res; };
  res.type = (value) => res.set("Content-Type", value);
  res.status = (value) => { res.statusCode = value; return res; };
  res.json = (value) => res.end(JSON.stringify(value));

  const finished = once(res, "finish");
  const auth = ticket !== undefined ? authenticateRecordingPlayback : authenticate;
  const controller = issueTicket ? recordingPlaybackTicketController : streamRecordingController;
  auth(req, res, () => controller(req, res, (error) => errorHandler(error, req, res))
    .catch((error) => errorHandler(error, req, res)));
  await finished;
  return {
    status: res.statusCode,
    headers,
    body: Buffer.concat(body).toString(),
  };
}

test("only account A can retrieve its recording; account B and anonymous callers cannot", async (t) => {
  const secret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "unit-test-only-key";
  t.after(() => {
    if (secret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = secret;
  });

  t.mock.method(User, "findById", (id) => ({
    select: () => ({
      lean: async () => ({ _id: id, status: "active", role: "user", authProvider: "local", emailVerifiedAt: new Date(), identityVerificationVersion: 1 }),
    }),
  }));
  let deleted = false;
  const lookup = t.mock.method(Meeting, "findOne", (filter) => ({
    select: () => ({
      lean: async () => {
        assert.equal(filter.status.$ne, "deleted");
        return !deleted && filter.ownerId === ownerId ? { _id: meetingId, recording } : null;
      },
    }),
  }));
  const sign = t.mock.method(cloudinary.utils, "private_download_url", (publicId, format, options) => {
    assert.equal(publicId, recording.publicId);
    assert.equal(format, "mp4");
    assert.equal(options.type, "authenticated");
    assert.ok(options.expires_at > Date.now() / 1000);
    return mockSignedUrl;
  });
  const fetchRecording = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, mockSignedUrl);
    return new Response("private-audio", { headers: { "Content-Type": "video/mp4" } });
  });

  const owner = await endpointRequest(ownerId);
  assert.equal(owner.status, 200);
  assert.equal(owner.body, "private-audio");
  assert.equal(owner.headers.get("cache-control"), "private, no-store");
  assert.equal(owner.headers.has("location"), false);
  assert.equal((await endpointRequest(otherId)).status, 404);
  assert.equal((await endpointRequest()).status, 401);
  deleted = true;
  assert.equal((await endpointRequest(ownerId)).status, 404);
  assert.equal(lookup.mock.callCount(), 3);
  assert.equal(sign.mock.callCount(), 1);
  assert.equal(fetchRecording.mock.callCount(), 1);

  deleted = false;
  const playback = await endpointRequest(ownerId, { issueTicket: true });
  assert.equal(playback.status, 200);
  const { token } = JSON.parse(playback.body);
  assert.equal((await endpointRequest(otherId, { issueTicket: true })).status, 404);
  assert.equal((await endpointRequest(null, { issueTicket: true })).status, 401);
  assert.equal((await endpointRequest(null, { ticket: token, id: "000000000000000000000004" })).status, 401);
  assert.equal((await endpointRequest(null, { ticket: token + "invalid" })).status, 401);
  fetchRecording.mock.mockImplementation(async (url, options) => {
    assert.equal(url, mockSignedUrl);
    assert.equal(options.headers.Range, "bytes=2-5");
    return new Response("ivat", {
      status: 206,
      headers: {
        "Content-Type": "video/mp4",
        "Content-Range": "bytes 2-5/13",
        "Content-Length": "4",
      },
    });
  });
  const partial = await endpointRequest(null, { ticket: token, range: "bytes=2-5" });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("content-range"), "bytes 2-5/13");
  assert.equal(partial.headers.get("content-length"), "4");
  assert.equal(partial.body, "ivat");
  deleted = true;
  assert.equal((await endpointRequest(null, { ticket: token })).status, 404);
});

test("a non-owner cannot queue deletion, and the owner gets an immediate cleanup receipt", async (t) => {
  let marked = false;
  t.mock.method(Meeting, "findOneAndUpdate", (filter, update) => ({
    select: () => ({
      lean: async () => {
        if (filter.ownerId.toString() !== ownerId || marked) return null;
        assert.equal(filter.status.$ne, "deleted");
        assert.equal(update.$set.status, "deleted");
        assert.equal(update.$set.deletionAttempts, 0);
        assert.ok(update.$set.deletionRetryAt instanceof Date);
        marked = true;
        return { _id: meetingId };
      },
    }),
  }));
  t.mock.method(Meeting, "exists", async (filter) => marked && filter.status === "deleted" && filter.ownerId.toString() === ownerId);
  const scrub = t.mock.method(GlobalConversation, "updateMany", async () => ({ modifiedCount: 0 }));
  const storage = t.mock.method(cloudinary.uploader, "destroy", async () => {});
  await assert.rejects(deleteMeeting({ meetingId, userId: otherId }), { code: "MEETING_NOT_FOUND" });
  assert.equal((await deleteMeeting({ meetingId, userId: ownerId })).cleanupPending, true);
  assert.equal((await deleteMeeting({ meetingId, userId: ownerId })).cleanupPending, true);
  assert.equal(scrub.mock.callCount(), 2);
  assert.equal(storage.mock.callCount(), 0);
});

test("failed Cloudinary cleanup retains the deletion job and an idempotent retry clears it", async (t) => {
  let claimLease;
  let attempts = 0;
  t.mock.method(Meeting, "findOneAndUpdate", (filter, update) => {
    assert.equal(filter.status, "deleted");
    assert.ok(filter.deletionRetryAt.$lte instanceof Date);
    claimLease = update.$set.deletionLease;
    return { select: () => ({ lean: async () => ({ _id: meetingId, recording, deletionAttempts: ++attempts }) }) };
  });
  const requeue = t.mock.method(Meeting, "updateOne", async (filter, update) => {
    assert.equal(filter.deletionLease, claimLease);
    assert.ok(update.$set.deletionRetryAt > new Date());
  });
  const destroy = t.mock.method(cloudinary.uploader, "destroy", async (id, options) => {
    assert.equal(id, recording.publicId);
    assert.equal(options.type, "authenticated");
    assert.equal(options.invalidate, true);
    if (attempts === 1) throw new Error("Simulated storage failure.");
    return { result: "not found" };
  });
  const cleanup = [Transcript, MeetingInsights, Notification].map((model) => t.mock.method(model, "deleteMany", async (filter) => {
    assert.equal(filter.meetingId, meetingId);
  }));
  const scrubConversations = t.mock.method(GlobalConversation, "updateMany", async () => ({ modifiedCount: 1 }));
  const finalize = t.mock.method(Meeting, "deleteOne", async (filter) => {
    assert.equal(filter.deletionLease, claimLease);
  });
  await processNextMeetingDeletion();
  assert.equal(requeue.mock.callCount(), 1);
  assert.equal(finalize.mock.callCount(), 0);
  await processNextMeetingDeletion();
  assert.equal(destroy.mock.callCount(), 2);
  assert.ok(cleanup.every((operation) => operation.mock.callCount() === 1));
  assert.equal(scrubConversations.mock.callCount(), 1);
  assert.equal(finalize.mock.callCount(), 1);
});

test("legacy playback moves the asset to authenticated delivery and removes its stored public URL", async (t) => {
  const rename = t.mock.method(cloudinary.uploader, "rename", async (from, to, options) => {
    assert.equal(from, recording.publicId);
    assert.equal(to, from);
    assert.equal(options.type, "upload");
    assert.equal(options.to_type, "authenticated");
    assert.equal(options.invalidate, true);
    return { type: "authenticated", format: "mp4" };
  });
  const update = t.mock.method(Meeting, "updateOne", async (filter, update) => {
    assert.equal(filter.status.$ne, "deleted");
    assert.equal(update.$set["recording.deliveryType"], "authenticated");
    assert.equal(update.$unset["recording.url"], "");
    return { matchedCount: 1 };
  });
  const asset = await protectRecording({
    _id: meetingId,
    recording: { publicId: recording.publicId, url: "https://res.cloudinary.com/test/video/upload/fixture.mp4" },
  });
  assert.equal(asset.deliveryType, "authenticated");
  assert.equal(rename.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 1);
});
