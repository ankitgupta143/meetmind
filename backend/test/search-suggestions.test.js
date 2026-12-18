import test from "node:test";
import assert from "node:assert/strict";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import Transcript from "../src/models/Transcript.js";
import { getSearchSuggestions } from "../src/services/searchSuggestions.service.js";

function query(rows) {
  return {
    sort() { return this; }, limit() { return this; }, select() { return this; },
    slice() { return this; }, lean: async () => rows,
  };
}

test("suggestions only use the owner's active meetings and completed sources", async t => {
  t.mock.method(Meeting, "find", filter => {
    assert.deepEqual(filter, { ownerId: "owner", status: { $ne: "deleted" } });
    return query([{ _id: "m", title: "Launch", participants: [{ name: "Jordan" }, { name: "jordan" }] }]);
  });
  const scope = { meetingId: { $in: ["m"] }, status: "completed" };
  t.mock.method(MeetingInsights, "find", filter => {
    assert.deepEqual(filter, scope);
    return query([{ meetingId: "m", decisions: [{ title: "Private beta" }], actionItems: [
      { title: "Closed", status: "completed" }, { title: "Invite customers", status: "pending" },
    ] }]);
  });
  t.mock.method(Transcript, "find", filter => {
    assert.deepEqual(filter, scope);
    return query([{ meetingId: "m", segments: [{ text: "We launch on Friday." }] }]);
  });
  const { suggestions } = await getSearchSuggestions("owner");
  assert.deepEqual(suggestions.map(s => s.text), ["Launch", "Invite customers", "Private beta", "We launch on Friday.", "Jordan"]);
});

test("accounts without recordings receive no fabricated suggestions", async t => {
  t.mock.method(Meeting, "find", () => query([]));
  assert.deepEqual(await getSearchSuggestions("owner"), { meetings: [], suggestions: [] });
  await assert.rejects(getSearchSuggestions(null), /User ID/);
});
