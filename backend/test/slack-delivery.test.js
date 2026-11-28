import assert from "node:assert/strict";
import test from "node:test";
import Integration from "../src/models/Integration.js";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import {
  getUserIntegrations,
  postMeetingToSlack,
} from "../src/services/integration.service.js";

const webhook = "https://hooks.slack.com/services/T123/B123/fakeSecret";
const request = { userId: "owner", meetingId: "meeting", channel: "#ignored" };

function stubSlack(t, webhookUrl, fetchResponse) {
  const integration = { _id: "integration", provider: "slack", config: { webhookUrl } };
  t.mock.method(Integration, "findOne", () => ({ lean: async () => integration }));
  t.mock.method(Meeting, "findOne", () => ({
    lean: async () => ({ _id: "meeting", title: "Planning", createdAt: new Date() }),
  }));
  t.mock.method(MeetingInsights, "findOne", () => ({ lean: async () => null }));
  const update = t.mock.method(Integration, "updateOne", async () => {});
  const fetchStub = t.mock.method(globalThis, "fetch", fetchResponse);
  return { update, fetchStub };
}

test("Slack acknowledgment records delivery without overriding the webhook channel", async (t) => {
  const { update, fetchStub } = stubSlack(t, webhook, async () => new Response("ok"));
  const result = await postMeetingToSlack(request);
  assert.equal(result.realDispatch, true);
  const [url, options] = fetchStub.mock.calls[0].arguments;
  assert.equal(url, webhook);
  assert.equal(options.redirect, "error");
  assert.equal(JSON.parse(options.body).channel, undefined);
  assert.equal(update.mock.callCount(), 1);
});

test("Slack rejection leaves the delivery timestamp untouched", async (t) => {
  const { update } = stubSlack(t, webhook, async () => new Response("no_service", { status: 404 }));
  await assert.rejects(postMeetingToSlack(request), { code: "SLACK_DELIVERY_REJECTED" });
  assert.equal(update.mock.callCount(), 0);
});

test("a transport failure reports unconfirmed delivery", async (t) => {
  const { update } = stubSlack(t, webhook, async () => { throw new Error("timed out"); });
  await assert.rejects(postMeetingToSlack(request), { code: "SLACK_DELIVERY_UNCONFIRMED" });
  assert.equal(update.mock.callCount(), 0);
});

test("a connection without a valid webhook cannot dispatch", async (t) => {
  const { update, fetchStub } = stubSlack(t, "", async () => new Response("ok"));
  await assert.rejects(postMeetingToSlack(request), { code: "SLACK_NOT_CONFIGURED" });
  assert.equal(fetchStub.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
});

test("a meeting awaiting cleanup cannot be posted to Slack", async (t) => {
  const { update, fetchStub } = stubSlack(t, webhook, async () => new Response("ok"));
  Meeting.findOne.mock.mockImplementation((filter) => ({
    lean: async () => {
      assert.deepEqual(filter, {
        _id: request.meetingId,
        ownerId: request.userId,
        status: { $ne: "deleted" },
      });
      return null;
    },
  }));
  await assert.rejects(postMeetingToSlack(request), { code: "MEETING_NOT_FOUND" });
  assert.equal(MeetingInsights.findOne.mock.callCount(), 0);
  assert.equal(fetchStub.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
});

test("the integration list exposes only webhook configuration status", async (t) => {
  t.mock.method(Integration, "find", () => ({
    lean: async () => [{ provider: "slack", config: { webhookUrl: webhook } }],
  }));
  const [integration] = await getUserIntegrations(request.userId);
  assert.deepEqual(integration.config, { webhookConfigured: true });
});
