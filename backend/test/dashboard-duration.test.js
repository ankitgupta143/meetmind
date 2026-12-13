import test from "node:test";
import assert from "node:assert/strict";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import { getDashboardOverview } from "../src/services/dashboard.service.js";

function dashboard(t, durations) {
  const records = durations.map(([seconds, days], index) => ({
    _id: String(index),
    durationSeconds: seconds,
    createdAt: new Date(Date.now() - days * 86400000),
    processingStatus: "completed",
  }));
  t.mock.method(Meeting, "find", () => ({
    sort() { return this; },
    select() { return this; },
    lean: async () => records,
  }));
  t.mock.method(MeetingInsights, "find", () => ({
    select() { return this; },
    lean: async () => [],
  }));
  return getDashboardOverview({ userId: "0123456789abcdef01234567" });
}

test("recording time has no minimum for short or empty meetings", async t => {
  const { stats, quickStats } = await dashboard(t, [[25, 1], [null, 5], [0, 1]]);
  assert.equal(stats.totalDurationSeconds, 25);
  assert.equal(stats.recentDurationSeconds, 25);
  assert.equal(quickStats[3].title, "Recording time");
  assert.equal(quickStats[3].value, "< 1 min");
  assert.equal("timeSavedHours" in stats, false);
});

test("recording time separates the last 30 days and ignores invalid durations", async t => {
  const { stats, quickStats } = await dashboard(t, [[3600, 31], [120, 29], [-15, 1], [NaN, 1]]);
  assert.equal(stats.totalDurationSeconds, 3720);
  assert.equal(stats.recentDurationSeconds, 120);
  assert.equal(quickStats[3].value, "1 hr 2 min");
});

test("an empty dashboard has zero recorded minutes", async t => {
  const { stats, quickStats } = await dashboard(t, []);
  assert.equal(stats.totalDurationSeconds, 0);
  assert.equal(stats.recentDurationSeconds, 0);
  assert.equal(quickStats[3].value, "0 min");
});
