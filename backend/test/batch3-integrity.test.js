import assert from "node:assert/strict";
import { Writable } from "node:stream";
import test from "node:test";
import cloudinary from "../src/config/cloudinary.js";
import {
  deleteMeetingDecisionController,
  updateMeetingDecisionController,
} from "../src/controllers/decision.controller.js";
import { deleteCurrentUserController } from "../src/controllers/user.controller.js";
import { authenticate } from "../src/middlewares/auth.middleware.js";
import GlobalConversation from "../src/models/GlobalConversation.js";
import Integration from "../src/models/Integration.js";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import Notification from "../src/models/Notification.js";
import Session from "../src/models/Session.js";
import Transcript from "../src/models/Transcript.js";
import User from "../src/models/User.js";
import {
  deleteMeetingActionItem,
  updateMeetingActionItem,
} from "../src/services/actionItem.service.js";
import {
  getConversationById,
  REDACTED_MEETING_ANSWER,
  scrubMeetingsFromConversations,
} from "../src/services/globalConversation.service.js";
import { processNextAccountDeletion } from "../src/services/meetingDeletion.service.js";
import { createMeeting } from "../src/services/meeting.service.js";
import { exchangeGitHubCode, exchangeGoogleCode, reconcileOAuthUser } from "../src/services/oauth.service.js";
import { hashPassword } from "../src/services/password.service.js";
import { generateAccessToken } from "../src/services/token.service.js";
import { deleteUserAccount } from "../src/services/user.service.js";
import {
  getWorkspaceOverview,
  toggleWorkspaceActionItem,
} from "../src/services/workspace.service.js";
import { deleteAccountSchema } from "../src/validators/user.validator.js";

const userId = "000000000000000000000001";
const meetingId = "000000000000000000000002";
const item1Id = "665000000000000000000011";
const item2Id = "665000000000000000000012";
const dec1Id = "665000000000000000000021";
const dec2Id = "665000000000000000000022";

function makeMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    clearedCookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    clearCookie(name, options) {
      this.clearedCookies.push({ name, options });
      return this;
    },
  };
  return res;
}

test("MeetingInsights enables subdocument _id on actionItems and decisions", () => {
  assert.notEqual(MeetingInsights.schema.path("actionItems").schema.options._id, false);
  assert.notEqual(MeetingInsights.schema.path("decisions").schema.options._id, false);
});

test("scrubMeetingsFromConversations redacts saved answers, pulls deleted citations, and getConversationById strips stale links", async (t) => {
  const activeMeetingId = "000000000000000000000099";
  const deletedMeetingId = "000000000000000000000098";
  const convId = "000000000000000000000055";

  const updateCalls = [];
  const updateMock = t.mock.method(GlobalConversation, "updateMany", async (filter, update, options) => {
    assert.ok(Array.isArray(filter.$or));
    assert.ok(filter.$or.some((clause) => clause["messages.sources.meetingId"]?.$in?.some((id) => String(id) === deletedMeetingId)));
    assert.ok(filter.$or.some((clause) => clause["messages.contextMeetingIds"]?.$in?.some((id) => String(id) === deletedMeetingId)));
    updateCalls.push({ update, options });
    return { modifiedCount: 2 };
  });

  const scrubResult = await scrubMeetingsFromConversations({
    ownerId: userId,
    meetingIds: [deletedMeetingId],
  });
  assert.equal(scrubResult.modifiedCount, 2);
  assert.equal(updateMock.mock.callCount(), 1);
  assert.equal(updateCalls[0].options?.updatePipeline, true);
  assert.ok(Array.isArray(updateCalls[0].update));
  assert.equal(
    updateCalls[0].update[0].$set.messages.$map.in.$let.in.$cond[1].$mergeObjects[1].content,
    REDACTED_MEETING_ANSWER
  );

  t.mock.method(GlobalConversation, "findOne", () => ({
    lean: async () => ({
      _id: convId,
      ownerId: userId,
      messages: [
        {
          role: "assistant",
          content: "Summary response containing deleted quote",
          sources: [
            { meetingId: deletedMeetingId, meetingTitle: "Deleted Call", excerpt: "secret" },
            { meetingId: activeMeetingId, meetingTitle: "Active Call", excerpt: "keep me" },
          ],
        },
        {
          role: "assistant",
          content: "Uncited response mentioning deleted meeting context",
          sources: [],
          contextMeetingIds: [deletedMeetingId, activeMeetingId],
        },
      ],
    }),
  }));

  t.mock.method(Meeting, "find", () => ({
    select: () => ({
      lean: async () => [{ _id: activeMeetingId }],
    }),
  }));

  const conv = await getConversationById({ userId, conversationId: convId });
  assert.equal(conv.messages[0].content, REDACTED_MEETING_ANSWER);
  assert.equal(conv.messages[0].sources.length, 1);
  assert.equal(conv.messages[0].sources[0].meetingTitle, "Active Call");
  assert.equal(conv.messages[1].content, REDACTED_MEETING_ANSWER);
  assert.deepEqual(conv.messages[1].contextMeetingIds, [activeMeetingId]);
});

test("action items support stable subdocument _id lookup as well as legacy index fallback", async (t) => {
  t.mock.method(Meeting, "findOne", () => ({
    select: () => ({
      lean: async () => ({ _id: meetingId }),
    }),
  }));

  const mockInsights = {
    actionItems: [
      { _id: item1Id, title: "First task", status: "pending" },
      { _id: item2Id, title: "Second task", status: "pending" },
    ],
    save: async () => {},
  };

  t.mock.method(MeetingInsights, "findOne", async () => mockInsights);

  // Update second item by stable _id
  const updated = await updateMeetingActionItem({
    meetingId,
    userId,
    itemId: item2Id,
    updates: { status: "completed" },
  });
  assert.equal(updated.title, "Second task");
  assert.equal(updated.status, "completed");

  // Unknown 24-hex ObjectId must throw ACTION_ITEM_NOT_FOUND, not touch index 0
  await assert.rejects(
    updateMeetingActionItem({
      meetingId,
      userId,
      itemId: "665000000000000000000099",
      updates: { status: "completed" },
    }),
    { code: "ACTION_ITEM_NOT_FOUND" }
  );

  // Non-integer non-ObjectId must reject
  await assert.rejects(
    updateMeetingActionItem({
      meetingId,
      userId,
      itemId: "not-an-id",
      updates: { status: "completed" },
    }),
    { code: "INVALID_ACTION_ITEM_INDEX" }
  );

  // Delete first item by stable _id
  const deleted = await deleteMeetingActionItem({
    meetingId,
    userId,
    itemId: item1Id,
  });
  assert.equal(deleted.removed.title, "First task");
  assert.equal(mockInsights.actionItems.length, 1);
  assert.equal(mockInsights.actionItems[0].title, "Second task");

  // Legacy doc without _id works with numeric index
  mockInsights.actionItems = [{ title: "Legacy task", status: "pending" }];
  const legacyUpdated = await updateMeetingActionItem({
    meetingId,
    userId,
    itemId: "0",
    updates: { status: "in-progress" },
  });
  assert.equal(legacyUpdated.status, "in-progress");
});

test("decision controllers and services resolve by subdocument _id without ObjectId parseInt truncation", async (t) => {
  t.mock.method(Meeting, "findOne", () => ({
    select: () => ({
      lean: async () => ({ _id: meetingId }),
    }),
  }));

  const mockInsights = {
    decisions: [
      { _id: dec1Id, title: "Decision A", description: "", owner: null },
      { _id: dec2Id, title: "Decision B", description: "", owner: null },
    ],
    save: async () => {},
  };

  t.mock.method(MeetingInsights, "findOne", async () => mockInsights);

  // Update Decision B via controller using ObjectId starting with digits (665...)
  const updateReq = {
    params: { meetingId, decisionId: dec2Id },
    user: { id: userId },
    body: { title: "Decision B Updated", owner: "Alice" },
  };
  const updateRes = makeMockRes();
  await updateMeetingDecisionController(updateReq, updateRes, (err) => {
    throw err;
  });
  assert.equal(updateRes.statusCode, 200);
  assert.equal(updateRes.body.data.decision.title, "Decision B Updated");
  assert.equal(mockInsights.decisions[0].title, "Decision A");

  // Delete Decision A via controller by _id
  const deleteReq = {
    params: { meetingId, decisionId: dec1Id },
    user: { id: userId },
  };
  const deleteRes = makeMockRes();
  await deleteMeetingDecisionController(deleteReq, deleteRes, (err) => {
    throw err;
  });
  assert.equal(deleteRes.statusCode, 200);
  assert.equal(deleteRes.body.data.decision.title, "Decision A");
  assert.equal(mockInsights.decisions.length, 1);
});

test("workspace action items expose itemId and toggle cleanly by _id or index", async (t) => {
  t.mock.method(Meeting, "find", () => ({
    sort: () => ({
      lean: async () => [{ _id: meetingId, title: "Roadmap", durationSeconds: 600, createdAt: new Date() }],
    }),
  }));
  t.mock.method(GlobalConversation, "find", () => ({
    sort: () => ({
      lean: async () => [],
    }),
  }));
  t.mock.method(MeetingInsights, "find", () => ({
    lean: async () => [
      {
        meetingId,
        actionItems: [{ _id: item1Id, title: "Ship feature", status: "pending" }],
      },
    ],
  }));

  const overview = await getWorkspaceOverview({ userId });
  assert.equal(overview.collections.actionItems[0].itemId, item1Id);
  assert.equal(overview.collections.actionItems[0].itemIndex, 0);

  const mockInsightsDoc = {
    actionItems: [
      { _id: item1Id, title: "Ship feature", status: "pending" },
      { _id: item2Id, title: "Write docs", status: "pending" },
    ],
    save: async () => {},
  };
  t.mock.method(Meeting, "findOne", async () => ({ _id: meetingId }));
  t.mock.method(MeetingInsights, "findOne", async () => mockInsightsDoc);

  const toggled = await toggleWorkspaceActionItem({
    meetingId,
    itemId: item2Id,
    userId,
    targetStatus: "completed",
  });
  assert.equal(toggled.itemId, item2Id);
  assert.equal(toggled.itemIndex, 1);
  assert.equal(toggled.status, "completed");
});

test("deleteAccountSchema and deleteUserAccount enforce confirmation/password and cascade workspace cleanup", async (t) => {
  const badConfirm = deleteAccountSchema.safeParse({ confirmation: "delete" });
  assert.equal(badConfirm.success, false);

  const hashed = await hashPassword("Secret123!");
  let currentUserDoc = {
    _id: userId,
    status: "active",
    authProvider: "local",
    passwordHash: hashed,
    avatar: { publicId: "meetmind/avatars/u1" },
  };

  t.mock.method(User, "findById", () => ({
    select: () => ({
      lean: async () => currentUserDoc,
    }),
  }));

  let lockedStatus = null;
  t.mock.method(User, "findOneAndUpdate", (_filter, update) => {
    lockedStatus = update.$set.status;
    return {
      select: () => ({
        lean: async () => ({ _id: currentUserDoc._id, avatar: currentUserDoc.avatar }),
      }),
    };
  });

  await assert.rejects(
    deleteUserAccount(userId, { confirmation: "WRONG", password: "Secret123!" }),
    { code: "CONFIRMATION_REQUIRED" }
  );

  await assert.rejects(
    deleteUserAccount(userId, { confirmation: "DELETE" }),
    { code: "PASSWORD_REQUIRED" }
  );

  await assert.rejects(
    deleteUserAccount(userId, { confirmation: "DELETE", password: "WrongPassword" }),
    { code: "INVALID_PASSWORD" }
  );

  const destroyAvatar = t.mock.method(cloudinary.uploader, "destroy", (_publicId, _options, cb) => {
    const res = { result: "ok" };
    if (typeof cb === "function") cb(null, res);
    return Promise.resolve(res);
  });
  t.mock.method(Meeting, "find", (filter) => ({
    select: () => ({
      lean: async () => (filter?.status ? [] : [{ _id: meetingId }]),
    }),
  }));

  const deletedModels = [];
  for (const [name, model] of [
    ["Session", Session],
    ["Integration", Integration],
    ["Notification", Notification],
    ["GlobalConversation", GlobalConversation],
    ["Transcript", Transcript],
    ["MeetingInsights", MeetingInsights],
  ]) {
    t.mock.method(model, "deleteMany", async () => {
      deletedModels.push(name);
      return { deletedCount: 1 };
    });
  }
  const queuedMeetings = t.mock.method(Meeting, "updateMany", async (_filter, update) => {
    assert.equal(update.$set.status, "deleted");
    return { modifiedCount: 1 };
  });
  const deletedUser = t.mock.method(User, "deleteOne", async () => ({ deletedCount: 1 }));
  t.mock.method(User, "exists", async () => null);

  const req = {
    user: { id: userId },
    body: { confirmation: "DELETE", password: "Secret123!" },
  };
  const res = makeMockRes();
  await deleteCurrentUserController(req, res, (err) => {
    throw err;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(lockedStatus, "deleting");
  assert.equal(res.body.data.deleted, true);
  assert.equal(res.body.data.meetingsQueuedForCleanup, 1);
  assert.equal(res.clearedCookies.length, 1);
  assert.equal(res.clearedCookies[0].name, "refreshToken");
  assert.equal(destroyAvatar.mock.callCount(), 1);
  assert.equal(queuedMeetings.mock.callCount(), 1);
  assert.equal(deletedUser.mock.callCount(), 1);
  assert.ok(deletedModels.includes("Session"));
  assert.ok(deletedModels.includes("GlobalConversation"));
  assert.ok(deletedModels.includes("Transcript"));
  assert.ok(deletedModels.includes("MeetingInsights"));

  // OAuth user without passwordHash succeeds with DELETE confirmation only
  currentUserDoc = {
    _id: userId,
    status: "active",
    authProvider: "google",
    passwordHash: null,
    avatar: null,
  };
  const oauthResult = await deleteUserAccount(userId, { confirmation: "DELETE" });
  assert.equal(oauthResult.deleted, true);
});

test("authenticate immediately rejects access tokens for deleting or deleted accounts", async (t) => {
  const prevSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "batch3-auth-test-key";
  t.after(() => {
    if (prevSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = prevSecret;
  });

  const token = generateAccessToken({ userId, role: "user" });
  let accountStatus = "active";
  t.mock.method(User, "findById", () => ({
    select: () => ({
      lean: async () => (accountStatus ? { _id: userId, status: accountStatus, role: "user" } : null),
    }),
  }));

  let passedNext = false;
  const activeRes = makeMockRes();
  await authenticate(
    { headers: { authorization: `Bearer ${token}` } },
    activeRes,
    () => { passedNext = true; }
  );
  assert.equal(passedNext, true);

  accountStatus = "deleting";
  let deletingNext = false;
  const deletingRes = makeMockRes();
  await authenticate(
    { headers: { authorization: `Bearer ${token}` } },
    deletingRes,
    () => { deletingNext = true; }
  );
  assert.equal(deletingNext, false);
  assert.equal(deletingRes.statusCode, 401);
});

test("processNextAccountDeletion resumes interrupted deleting accounts", async (t) => {
  t.mock.method(User, "findOne", () => ({
    select: () => ({
      lean: async () => ({ _id: userId, avatar: null }),
    }),
  }));
  t.mock.method(Meeting, "find", () => ({
    select: () => ({
      lean: async () => [],
    }),
  }));
  for (const model of [Session, Integration, Notification, GlobalConversation]) {
    t.mock.method(model, "deleteMany", async () => ({ deletedCount: 0 }));
  }
  const deletedUser = t.mock.method(User, "deleteOne", async () => ({ deletedCount: 1 }));
  t.mock.method(User, "exists", async () => null);

  assert.equal(await processNextAccountDeletion(), true);
  assert.equal(deletedUser.mock.callCount(), 1);
});

test("reconcileOAuthUser blocks accounts marked deleting without creating a session", async (t) => {
  let userLookupCalls = 0;
  t.mock.method(User, "findOne", async () => {
    userLookupCalls += 1;
    if (userLookupCalls === 1) {
      return { _id: userId, status: "deleting" };
    }
    return { _id: userId, status: "deleting" };
  });
  const sessionCreate = t.mock.method(Session, "create", async () => {
    throw new Error("Should not create session for deleting account");
  });

  await assert.rejects(
    reconcileOAuthUser({
      provider: "google",
      providerId: "g-123",
      email: "user@example.com",
      firstName: "Test",
      lastName: "User",
    }),
    { code: "ACCOUNT_DELETED" }
  );

  // Also test email-linking path
  t.mock.method(User, "findOne", async (filter) =>
    filter.googleId ? null : { _id: userId, status: "deleting" }
  );
  await assert.rejects(
    reconcileOAuthUser({
      provider: "google",
      providerId: "g-123",
      email: "user@example.com",
      emailVerified: true,
      firstName: "Test",
      lastName: "User",
    }),
    { code: "ACCOUNT_DELETED" }
  );
  assert.equal(sessionCreate.mock.callCount(), 0);
});

test("OAuth providers require explicit verification and GitHub never uses the public profile email", async (t) => {
  const responses = [
    { access_token: "dummy" },
    { sub: "google-1", email: "USER@example.com", email_verified: false },
    { access_token: "dummy" },
    { id: 42, login: "test", email: "unverified@example.com" },
    [{ email: "unverified@example.com", primary: true, verified: false }],
    { access_token: "dummy" },
    { id: 43, login: "verified" },
    [{ email: " VERIFIED@example.com ", primary: true, verified: true }],
  ];
  t.mock.method(globalThis, "fetch", async () => {
    assert.ok(responses.length);
    return Response.json(responses.shift());
  });
  assert.equal((await exchangeGoogleCode("dummy")).emailVerified, false);
  const unverified = await exchangeGitHubCode("dummy");
  assert.equal(unverified.providerId, "42");
  assert.equal(unverified.email, null);
  assert.equal(unverified.emailVerified, false);
  const verified = await exchangeGitHubCode("dummy");
  assert.equal(verified.email, "verified@example.com");
  assert.equal(verified.emailVerified, true);
});

test("OAuth preserves provider-ID sign-in and only links eligible verified emails", async (t) => {
  const previous = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-only-oauth-signing-key";
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = previous;
  });
  const user = { _id: userId, status: "active", role: "user", save: async () => {} };
  const base = { providerId: "linked-id", firstName: "Test", lastName: "User" };
  const lookup = t.mock.method(User, "findOne", async (filter) =>
    Object.hasOwn(filter, "email") || Object.values(filter).includes("linked-id") ? user : null
  );
  const link = t.mock.method(User, "findOneAndUpdate", async (filter, update) => {
    const key = Object.hasOwn(filter, "googleId") ? "googleId" : "githubId";
    assert.equal(filter.status, "active");
    assert.deepEqual(filter[key], { $in: [null, "new-id"] });
    assert.equal(update.$set[key], "new-id");
    return user;
  });
  const sessions = t.mock.method(Session, "create", async () => [{}]);

  for (const provider of ["google", "github"]) {
    assert.equal((await reconcileOAuthUser({ ...base, provider })).user, user);
    const before = lookup.mock.callCount();
    await assert.rejects(
      reconcileOAuthUser({ ...base, provider, providerId: "new-id", email: "user@gmail.com" }),
      /verify your email/i
    );
    assert.equal(lookup.mock.callCount(), before + 1);
    if (provider === "google") {
      await assert.rejects(
        reconcileOAuthUser({ ...base, provider, providerId: "new-id", email: "user@example.com", emailVerified: true }),
        /current ownership/i
      );
    }
    assert.equal((await reconcileOAuthUser({
      ...base, provider, providerId: "new-id", email: "USER@gmail.com", emailVerified: true,
    })).user, user);
  }
  assert.equal(sessions.mock.callCount(), 4);
  assert.equal(link.mock.callCount(), 2);
});

test("createMeeting aborts and cleans up Cloudinary if account begins deleting mid-upload", async (t) => {
  const writeSession = {};
  t.mock.method(User.db, "transaction", async (fn) => fn(writeSession));
  let releasedToken = null;
  t.mock.method(User, "findOneAndUpdate", (_filter, update) => ({
    select: () => ({
      lean: async () => {
        releasedToken = update.$push.activeUploads.token;
        return { _id: userId };
      },
    }),
  }));
  const pullUploadMock = t.mock.method(User, "updateOne", async (filter, update, options) => {
    assert.equal(update.$pull.activeUploads.token, releasedToken);
    if (options?.session) {
      assert.equal(options.session, writeSession);
      assert.equal(filter.status, "active");
      assert.equal(filter["activeUploads.token"], releasedToken);
      return { matchedCount: 0 };
    }
    return { modifiedCount: 1 };
  });

  t.mock.method(cloudinary.uploader, "upload_stream", (_opts, cb) => {
    return new Writable({
      write(_c, _e, next) { next(); },
      final(done) {
        cb(null, {
          type: "authenticated",
          public_id: "meetmind/meetings/orphan-check",
          format: "mp4",
          resource_type: "video",
          duration: 12,
        });
        done();
      },
    });
  });

  const destroyCalls = [];
  t.mock.method(cloudinary.uploader, "destroy", async (publicId) => {
    destroyCalls.push(publicId);
    return { result: "ok" };
  });
  const meetingCreate = t.mock.method(Meeting, "create", async () => {
    throw new Error("Should not create meeting for deleting user");
  });

  await assert.rejects(
    createMeeting({
      userId,
      file: {
        originalname: "sync.mp4",
        mimetype: "video/mp4",
        size: 1024,
        buffer: Buffer.from([1, 2, 3]),
      },
    }),
    { code: "USER_DELETED" }
  );
  assert.equal(meetingCreate.mock.callCount(), 0);
  assert.equal(pullUploadMock.mock.callCount(), 2);
  assert.ok(destroyCalls.includes("meetmind/meetings/orphan-check"));
});

test("processNextMeetingDeletion waits for active writes and cleanupDeletingUserAccount defers while upload is live", async (t) => {
  const { processNextMeetingDeletion } = await import("../src/services/meetingDeletion.service.js");
  const { cleanupDeletingUserAccount } = await import("../src/services/user.service.js");

  let claimFilter = null;
  t.mock.method(Meeting, "findOneAndUpdate", (filter) => {
    claimFilter = filter;
    return { select: () => ({ lean: async () => null }) };
  });
  assert.equal(await processNextMeetingDeletion(), false);
  assert.ok(claimFilter.activeWrites.$not.$elemMatch.expiresAt.$gt instanceof Date);
  assert.ok(Array.isArray(claimFilter.$or));

  t.mock.method(Meeting, "find", () => ({
    select: () => ({
      lean: async () => [],
    }),
  }));
  for (const model of [Session, Integration, Notification, GlobalConversation]) {
    t.mock.method(model, "deleteMany", async () => ({ deletedCount: 0 }));
  }
  t.mock.method(User, "exists", async () => ({ _id: userId }));
  const deletedUser = t.mock.method(User, "deleteOne", async () => {
    throw new Error("Should not remove user while an active upload reservation exists");
  });

  const result = await cleanupDeletingUserAccount({ _id: userId, avatar: null });
  assert.equal(result.deleted, true);
  assert.equal(result.cleanupPending, true);
  assert.equal(deletedUser.mock.callCount(), 0);
});
