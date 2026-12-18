import assert from "node:assert/strict";
import test from "node:test";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import Notification from "../src/models/Notification.js";
import Transcript from "../src/models/Transcript.js";
import User from "../src/models/User.js";
import cloudinary from "../src/config/cloudinary.js";

process.env.GROQ_API_KEY = "test-only";
process.env.DEEPGRAM_API_KEY = "test-only";
const originalFetch = globalThis.fetch;
let providerFetch = async () => { throw new Error("Unexpected outbound request in a unit test."); };
globalThis.fetch = (...args) => providerFetch(...args);
const { processNextMeeting } = await import("../src/services/meetingProcessing.service.js");
const { retryMeetingProcessingController } = await import("../src/controllers/meeting.controller.js");
const { transcribeMeeting } = await import("../src/services/transcription.service.js");
globalThis.fetch = originalFetch;

function setup(t, processingAttempts = 1, { checkpointMatches = true, ownerStatus = "active" } = {}) {
  const job = {
    _id: "meeting",
    ownerId: "owner",
    title: "Weekly planning",
    processingStage: "insights",
    processingAttempts,
  };
  let leaseId;
  const writes = [];
  const updates = [];
  t.mock.method(Meeting, "findOneAndUpdate", (filter, update) => {
    assert.equal(filter.source, "upload");
    assert.ok(filter.$or.some((candidate) => candidate.processingLeaseUntil?.$lte instanceof Date));
    assert.equal(update.$inc.processingAttempts, 1);
    leaseId = update.$set.processingLeaseId;
    return { select: () => ({ lean: async () => job }) };
  });
  t.mock.method(Meeting, "updateOne", async (filter, update) => {
    assert.equal(filter.processingLeaseId, leaseId);
    writes.push(update.$set);
    updates.push(update);
    return { matchedCount: checkpointMatches ? 1 : 0 };
  });
  t.mock.method(User, "findById", () => ({
    select: () => ({ lean: async () => ownerStatus ? { status: ownerStatus } : null }),
  }));
  t.mock.method(User, "updateOne", async () => ({ matchedCount: 1 }));
  const notification = t.mock.method(Notification, "create", async () => {});
  return { writes, updates, notification };
}

test("an unavailable owner stops the job and releases its lease", async (t) => {
  for (const ownerStatus of ["suspended", null]) {
    await t.test(ownerStatus ?? "missing", async (t) => {
      const { writes, updates, notification } = setup(t, 1, { ownerStatus });
      const readInsights = t.mock.method(MeetingInsights, "exists", async () => null);
      assert.equal(await processNextMeeting(), true);
      assert.equal(writes.length, 1);
      assert.equal(writes[0].processingStatus, "failed");
      assert.equal(writes[0].processingRetryAt, null);
      assert.deepEqual(updates[0].$unset, { processingLeaseId: "", processingLeaseUntil: "" });
      assert.equal(readInsights.mock.callCount(), 0);
      assert.equal(notification.mock.callCount(), 0);
    });
  }
});

test("an expired job resumes at insights and does not recreate an existing recap", async (t) => {
  const { writes, notification } = setup(t, 2);
  const loadMeeting = t.mock.method(Meeting, "findOne", async () => {
    throw new Error("A completed stage should not be repeated.");
  });
  t.mock.method(MeetingInsights, "exists", async () => ({ _id: "recap" }));
  assert.equal(await processNextMeeting(), true);
  assert.deepEqual(writes.map((write) => write.processingStage), ["insights", null]);
  assert.equal(writes.at(-1).processingStatus, "completed");
  assert.equal(loadMeeting.mock.callCount(), 0);
  assert.equal(notification.mock.callCount(), 1);
});

test("a temporary provider error queues another attempt without publishing failure", async (t) => {
  const { writes, notification } = setup(t);
  t.mock.method(MeetingInsights, "exists", async () => null);
  t.mock.method(Meeting, "findOne", async () => ({ _id: "meeting" }));
  t.mock.method(Transcript, "findOne", async () => {
    throw Object.assign(new Error("temporary error"), { status: 429 });
  });
  assert.equal(await processNextMeeting(), true);
  const update = writes.at(-1);
  assert.equal(update.processingStatus, "pending");
  assert.ok(update.processingRetryAt > new Date());
  assert.equal(notification.mock.callCount(), 0);
});

test("an exhausted job fails instead of restarting the provider pipeline", async (t) => {
  const { writes, notification } = setup(t, 4);
  const exists = t.mock.method(MeetingInsights, "exists", async () => null);
  assert.equal(await processNextMeeting(), true);
  assert.equal(writes.at(-1).processingStatus, "failed");
  assert.equal(exists.mock.callCount(), 0);
  assert.equal(notification.mock.callCount(), 1);
});

test("an empty queue does not update jobs or notify anyone", async (t) => {
  t.mock.method(Meeting, "findOneAndUpdate", () => ({
    select: () => ({ lean: async () => null }),
  }));
  const update = t.mock.method(Meeting, "updateOne", async () => {});
  assert.equal(await processNextMeeting(), false);
  assert.equal(update.mock.callCount(), 0);
});

test("a worker that lost the lease at its checkpoint stops before reading or writing the recap", async (t) => {
  const { writes, notification } = setup(t, 2, { checkpointMatches: false });
  const readInsights = t.mock.method(MeetingInsights, "exists", async () => null);
  assert.equal(await processNextMeeting(), true);
  assert.deepEqual(writes, [{ processingStage: "insights" }]);
  assert.equal(readInsights.mock.callCount(), 0);
  assert.equal(notification.mock.callCount(), 0);
});

test("a permanent failure is reported without scheduling another attempt", async (t) => {
  const { writes, notification } = setup(t);
  t.mock.method(MeetingInsights, "exists", async () => null);
  t.mock.method(Meeting, "findOne", async () => ({ _id: "meeting" }));
  t.mock.method(Transcript, "findOne", async () => {
    throw Object.assign(new Error("provider detail should stay private"), { status: 400 });
  });
  assert.equal(await processNextMeeting(), true);
  assert.equal(writes.at(-1).processingStatus, "failed");
  assert.equal(writes.at(-1).processingRetryAt, null);
  assert.doesNotMatch(writes.at(-1).processingError, /provider detail/);
  assert.equal(notification.mock.callCount(), 1);
});

const meetingId = "000000000000000000000001";

function requestRetry(id = meetingId) {
  const response = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  return retryMeetingProcessingController(
    { params: { id }, user: { id: "owner" } },
    response,
    (error) => { throw error; },
  ).then(() => response);
}

test("manual retry atomically queues only the owner's failed upload and keeps its saved stage", async (t) => {
  const meeting = { _id: meetingId, processingStatus: "pending", processingStage: "speakers" };
  t.mock.method(Meeting, "findOneAndUpdate", async (filter, update, options) => {
    assert.equal(filter._id, meetingId);
    assert.equal(filter.ownerId, "owner");
    assert.equal(filter.source, "upload");
    assert.equal(filter.processingStatus, "failed");
    assert.equal(filter.status.$ne, "deleted");
    assert.equal(update.$set.processingStatus, "pending");
    assert.equal(update.$set.processingAttempts, 0);
    assert.equal(update.$set.processingError, null);
    assert.equal(Object.hasOwn(update.$set, "processingStage"), false);
    assert.equal(options.returnDocument, "after");
    return meeting;
  });
  const response = await requestRetry();
  assert.equal(response.statusCode, 202);
  assert.deepEqual(response.body.data.meeting, meeting);
});

test("retry rejects invalid IDs and meetings outside the owner's eligible uploads", async (t) => {
  const find = t.mock.method(Meeting, "findOneAndUpdate", async () => null);
  assert.equal((await requestRetry("bad-id")).statusCode, 404);
  assert.equal(find.mock.callCount(), 0);
  const response = await requestRetry();
  assert.equal(response.statusCode, 409);
  assert.equal(response.body.success, false);
  assert.equal(find.mock.callCount(), 1);
});

test("transcription saves the transcript and duration without completing the meeting", async (t) => {
  const writeSession = {};
  t.mock.method(Meeting.db, "transaction", async (fn) => fn(writeSession));
  const recordingUrl = "https://api.cloudinary.com/v1_1/test/video/download?signature=mock";
  const meeting = {
    _id: meetingId,
    recording: {
      fileName: "meeting.mp4", publicId: "meetmind/meetings/test",
      deliveryType: "authenticated", resourceType: "video", format: "mp4",
    },
    processingStatus: "processing",
    processingStage: "transcription",
    async save() {
      assert.equal(this.processingStatus, "processing");
      assert.equal(this.processingStage, "transcription");
      assert.equal(this.durationSeconds, 12);
    },
  };
  t.mock.method(Meeting, "findOne", (filter) => {
    assert.equal(filter.ownerId, "owner");
    if (filter["recording.publicId"]) return { select: () => ({ lean: async () => meeting }) };
    return Promise.resolve(meeting);
  });
  t.mock.method(Meeting, "findOneAndUpdate", async (filter, _update, options) => {
    assert.equal(filter.ownerId, "owner");
    assert.equal(filter.status.$ne, "deleted");
    assert.equal(options.session, writeSession);
    return meeting;
  });
  t.mock.method(Meeting, "updateOne", async () => ({ matchedCount: 1 }));
  t.mock.method(cloudinary.utils, "private_download_url", () => recordingUrl);
  const transcript = t.mock.method(Transcript, "findOneAndUpdate", async (filter, data, options) => {
    assert.equal(filter.meetingId, meetingId);
    assert.equal(data.rawText, "The transcript");
    assert.equal(data.status, "completed");
    assert.equal(options.upsert, true);
    assert.equal(options.session, writeSession);
    return { _id: "transcript" };
  });
  const requestedUrls = [];
  const mockFetch = async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === "data:,") return new Response("");
    requestedUrls.push(url);
    if (url === recordingUrl) return new Response(new Uint8Array([1, 2, 3]));
    assert.match(url, /^https:\/\/api\.groq\.com\/openai\/v1\/audio\/transcriptions$/);
    return Response.json({ text: "The transcript", language: "English", duration: 12, segments: [] });
  };
  t.mock.method(globalThis, "fetch", mockFetch);
  const previousProviderFetch = providerFetch;
  providerFetch = mockFetch;
  t.after(() => { providerFetch = previousProviderFetch; });
  assert.equal((await transcribeMeeting({ meetingId, userId: "owner" })).text, "The transcript");
  assert.equal(transcript.mock.callCount(), 1);
  assert.deepEqual(requestedUrls, [
    recordingUrl,
    "https://api.groq.com/openai/v1/audio/transcriptions",
  ]);
});
