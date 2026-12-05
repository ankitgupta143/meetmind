import assert from "node:assert/strict";
import test from "node:test";
import GlobalConversation from "../src/models/GlobalConversation.js";
import Integration from "../src/models/Integration.js";
import Meeting from "../src/models/Meeting.js";
import MeetingInsights from "../src/models/MeetingInsights.js";
import Transcript from "../src/models/Transcript.js";
import User from "../src/models/User.js";
import { getDashboardOverview } from "../src/services/dashboard.service.js";
import { exportMeetingDossier } from "../src/services/meetingExport.service.js";
import { getMeetingTranscript } from "../src/services/transcript.service.js";
import { getUserProfileOverview } from "../src/services/user.service.js";
import { toggleWorkspaceActionItem } from "../src/services/workspace.service.js";

test("getMeetingTranscript escapes regex metacharacters in search queries", async (t) => {
  t.mock.method(Meeting, "findOne", () => ({
    select: () => ({
      lean: async () => ({ _id: "m1" }),
    }),
  }));
  t.mock.method(Transcript, "findOne", () => ({
    lean: async () => ({
      meetingId: "m1",
      segments: [
        { speaker: "Alice", text: "Reviewing build (v1) [final]", startTime: 0, endTime: 5 },
        { speaker: "Bob", text: "Unrelated follow-up note", startTime: 6, endTime: 10 },
      ],
    }),
  }));

  const result = await getMeetingTranscript({
    userId: "u1",
    meetingId: "m1",
    search: "(v1) [final]",
  });

  assert.equal(result.transcript.segments.length, 1);
  assert.equal(result.transcript.segments[0].speaker, "Alice");
});

test("toggleWorkspaceActionItem accepts hyphenated in-progress status", async (t) => {
  let saved = false;
  const mockInsights = {
    actionItems: [{ title: "Prepare rollout", status: "pending" }],
    save: async () => {
      saved = true;
    },
  };

  t.mock.method(Meeting, "findOne", async () => ({ _id: "m1" }));
  t.mock.method(MeetingInsights, "findOne", async () => mockInsights);

  const result = await toggleWorkspaceActionItem({
    meetingId: "m1",
    itemIndex: 0,
    userId: "u1",
    targetStatus: "in-progress",
  });

  assert.equal(saved, true);
  assert.equal(mockInsights.actionItems[0].status, "in-progress");
  assert.equal(result.status, "in-progress");
});

test("exportMeetingDossier generates valid PDF, DOCX, and properly formatted Markdown", async (t) => {
  const manySegments = Array.from({ length: 65 }, (_, index) => ({
    speaker: index % 2 === 0 ? "Alice" : "Bob",
    text: `Discussion segment number ${index + 1} covering project milestones and action item follow-ups across Q3.`,
    startTime: index * 10,
    endTime: index * 10 + 9,
  }));

  t.mock.method(Meeting, "findOne", () => ({
    lean: async () => ({
      _id: "m1",
      title: "Architecture Sync",
      createdAt: "2026-06-01T10:00:00.000Z",
      durationSeconds: 1800,
      participants: [{ name: "Alice" }, { name: "Bob" }],
    }),
  }));

  t.mock.method(MeetingInsights, "findOne", () => ({
    lean: async () => ({
      summary: {
        executiveSummary: "Team aligned on shipping Batch 2 fixes.",
        keyPoints: ["Escaped transcript search regex", "Upgraded export formats"],
      },
      actionItems: [
        { title: "Run release check", assignee: "Alice", priority: "high", status: "in-progress" },
      ],
      decisions: [
        { title: "Adopt pdfkit", description: "Use pdfkit for multi-page PDF exports.", owner: "Bob" },
      ],
      topics: ["Exports", "Search"],
      analytics: {
        sentiment: { overall: "positive", score: 0.85 },
        speakerStats: [{ speaker: "Alice", talkTimeSeconds: 900 }],
      },
    }),
  }));

  t.mock.method(Transcript, "findOne", () => ({
    lean: async () => ({
      rawText: "Fallback raw text",
      segments: manySegments,
    }),
  }));

  const pdfResult = await exportMeetingDossier({ meetingId: "m1", userId: "u1", format: "pdf" });
  assert.equal(pdfResult.contentType, "application/pdf");
  assert.equal(Buffer.isBuffer(pdfResult.content), true);
  assert.equal(pdfResult.content.subarray(0, 5).toString("utf8"), "%PDF-");

  const docxResult = await exportMeetingDossier({ meetingId: "m1", userId: "u1", format: "docx" });
  assert.equal(
    docxResult.contentType,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  );
  assert.equal(Buffer.isBuffer(docxResult.content), true);
  assert.equal(docxResult.content.subarray(0, 2).toString("utf8"), "PK");

  const mdResult = await exportMeetingDossier({ meetingId: "m1", userId: "u1", format: "markdown" });
  assert.match(mdResult.content, /Positive \(0\.85\)/);
  assert.match(mdResult.content, /Use pdfkit for multi-page PDF exports\./);
  assert.match(mdResult.content, /\*\*Owner:\*\* Bob/);
  assert.match(mdResult.content, /\| In Progress \|/);
});

test("getDashboardOverview computes real completion metrics without hardcoded accuracy claims", async (t) => {
  const now = new Date().toISOString();
  t.mock.method(Meeting, "find", () => ({
    sort: () => ({
      select: () => ({
        lean: async () => [
          {
            _id: "m1",
            title: "Completed Meeting",
            durationSeconds: 3600,
            processingStatus: "completed",
            createdAt: now,
          },
          {
            _id: "m2",
            title: "Pending Meeting",
            durationSeconds: 600,
            processingStatus: "pending",
            createdAt: now,
          },
        ],
      }),
    }),
  }));

  t.mock.method(MeetingInsights, "find", () => ({
    select: () => ({
      lean: async () => [
        {
          meetingId: "m1",
          actionItems: [{ status: "completed" }, { status: "pending" }],
          decisions: [{ title: "Ship release" }],
        },
      ],
    }),
  }));

  const overview = await getDashboardOverview({ userId: "000000000000000000000001" });
  const serialized = JSON.stringify(overview);
  assert.equal(serialized.includes("98% Accuracy"), false);
  assert.equal(overview.aiInsights[0].title, "Processing Completion");
  assert.equal(overview.aiInsights[0].value, "50% Ready");
  assert.equal(overview.quickStats[2].title, "Key Decisions");
  assert.equal(overview.quickStats[2].value, "1");
});

test("getUserProfileOverview returns real user stats and sorted activity", async (t) => {
  t.mock.method(User, "findById", () => ({
    select: () => ({
      lean: async () => ({ _id: "u1", createdAt: "2026-01-01T00:00:00.000Z" }),
    }),
  }));

  t.mock.method(Meeting, "find", () => ({
    sort: () => ({
      select: () => ({
        lean: async () => [
          { _id: "m1", title: "Weekly Sync", isFavorite: true, isPinned: false, createdAt: "2026-06-02T12:00:00.000Z" },
          { _id: "m2", title: "Design Review", isFavorite: false, isPinned: false, createdAt: "2026-06-01T12:00:00.000Z" },
        ],
      }),
    }),
  }));

  t.mock.method(GlobalConversation, "countDocuments", async () => 3);
  t.mock.method(GlobalConversation, "find", () => ({
    sort: () => ({
      limit: () => ({
        select: () => ({
          lean: async () => [
            { _id: "c1", title: "Q2 Priorities", updatedAt: "2026-06-03T12:00:00.000Z" },
          ],
        }),
      }),
    }),
  }));

  t.mock.method(Integration, "find", () => ({
    select: () => ({
      lean: async () => [
        { provider: "slack", name: "Slack", connectedAt: "2026-06-01T08:00:00.000Z" },
      ],
    }),
  }));

  t.mock.method(MeetingInsights, "countDocuments", async () => 1);

  const overview = await getUserProfileOverview("u1");
  assert.deepEqual(overview.stats, {
    meetings: 2,
    aiChats: 3,
    summaries: 1,
    workspaceItems: 1,
  });
  assert.equal(overview.recentActivity[0].title, 'AI chat: "Q2 Priorities"');
});
