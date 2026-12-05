import assert from "node:assert/strict";
import test from "node:test";

process.env.GROQ_API_KEY = "test-only";
process.env.DEEPGRAM_API_KEY = "test-only";

const originalFetch = globalThis.fetch;
let mockFetchHandler = null;
globalThis.fetch = (...args) =>
  mockFetchHandler ? mockFetchHandler(...args) : originalFetch(...args);

const { default: Meeting } = await import("../src/models/Meeting.js");
const { default: Transcript } = await import("../src/models/Transcript.js");
const { default: MeetingInsights } = await import("../src/models/MeetingInsights.js");
const { default: Notification } = await import("../src/models/Notification.js");
const { default: User } = await import("../src/models/User.js");
const { default: cloudinary } = await import("../src/config/cloudinary.js");

const { resolveAiModel } = await import("../src/utils/aiSettings.js");
const {
  selectRelevantMeetingExcerpts,
  selectGlobalCandidateSegments,
} = await import("../src/utils/transcriptRetrieval.js");
const {
  formatTranscriptForInsights,
  chunkTranscriptText,
  sanitizeInsightsPayload,
  generateMeetingInsights,
} = await import("../src/services/meetingInsights.service.js");
const { prepareGlobalAssistantContext } = await import("../src/services/globalAssistant.service.js");
const { processNextMeeting } = await import("../src/services/meetingProcessing.service.js");
const { transcribeMeetingWithDeepgram } = await import("../src/services/transcription.service.js");

globalThis.fetch = originalFetch;

test("resolveAiModel maps legacy and new model identifiers safely", () => {
  assert.equal(resolveAiModel("gemini-flash"), "openai/gpt-oss-20b");
  assert.equal(resolveAiModel("gpt-oss-20b"), "openai/gpt-oss-20b");
  assert.equal(resolveAiModel("gemini-pro"), "openai/gpt-oss-120b");
  assert.equal(resolveAiModel("gpt-oss-120b"), "openai/gpt-oss-120b");
  assert.equal(resolveAiModel("unknown"), "openai/gpt-oss-20b");
});

test("chunkTranscriptText splits long transcripts without exceeding limit or losing content", () => {
  const lines = Array.from({ length: 120 }, (_, i) => `[${i * 10}s] Speaker ${i % 2}: Segment number ${i} discussing project roadmap.`);
  const text = lines.join("\n");
  const chunks = chunkTranscriptText(text, 1000, 20);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 1000);
  }
  assert.ok(chunks.at(-1).includes("Segment number 119"));
});

test("sanitizeInsightsPayload normalizes invalid dates, scores, enums, and respects AI toggles", () => {
  const result = sanitizeInsightsPayload(
    {
      summary: { overview: "  Good sync  ", keyTakeaways: ["Shipped v1", ""] },
      actionItems: [
        { title: "Follow up", dueDate: "next Friday", priority: "urgent" },
        { title: "", priority: "low" },
      ],
      decisions: [{ title: "Use Deepgram", owner: "  Alex " }],
      risks: [{ title: "Latency", severity: "extreme" }],
      timeline: [
        { timestamp: 120, title: "Wrap up" },
        { timestamp: 10, title: "Intro" },
      ],
      analytics: { sentiment: { overall: "invalid", score: 4.5 }, topics: [{ name: "API", percentage: 140 }] },
    },
    { autoSummary: true, autoActionItems: true, autoDecisions: false, autoAnalytics: true },
  );

  assert.equal(result.summary.overview, "Good sync");
  assert.deepEqual(result.summary.keyTakeaways, ["Shipped v1"]);
  assert.equal(result.actionItems.length, 1);
  assert.equal(result.actionItems[0].dueDate, null);
  assert.equal(result.actionItems[0].priority, "medium");
  assert.deepEqual(result.decisions, []);
  assert.equal(result.risks[0].severity, "medium");
  assert.deepEqual(result.timeline.map((t) => t.timestamp), [10, 120]);
  assert.equal(result.analytics.sentiment.score, 1);
  assert.equal(result.analytics.sentiment.overall, "positive");
  assert.equal(result.analytics.topics[0].percentage, 100);
});

test("generateMeetingInsights runs map-reduce across long transcripts and preserves late decisions", async (t) => {
  const earlySegments = Array.from({ length: 180 }, (_, i) => ({
    speaker: `Speaker ${i % 2}`,
    startTime: i * 10,
    endTime: i * 10 + 9,
    text: `Routine status update number ${i} about frontend styling and deployment checks.`,
  }));
  const lateSegment = {
    speaker: "Speaker 1",
    startTime: 2400,
    endTime: 2415,
    text: "Final decision: We will launch the Slack pilot on December 15 and assign Priya to verify billing.",
  };

  const segments = [...earlySegments, lateSegment];
  const formatted = formatTranscriptForInsights({ segments });
  assert.ok(formatted.length > 11_000, "Fixture must exceed single-chunk limit");

  t.mock.method(Meeting, "findOne", async () => ({
    _id: "m1",
    ownerId: "u1",
    title: "Long Launch Sync",
    durationSeconds: 2415,
  }));
  t.mock.method(Transcript, "findOne", async () => ({
    _id: "t1",
    meetingId: "m1",
    status: "completed",
    segments,
    rawText: segments.map((s) => s.text).join(" "),
  }));
  t.mock.method(User, "findById", () => ({
    select: () => ({
      lean: async () => ({
        settings: { ai: { model: "gpt-oss-120b", summaryStyle: "detailed" } },
      }),
    }),
  }));
  t.mock.method(MeetingInsights, "findOne", async () => null);
  t.mock.method(MeetingInsights, "create", async (doc) => doc);

  let savedUpdate = null;
  t.mock.method(MeetingInsights, "findOneAndUpdate", async (_filter, update) => {
    savedUpdate = update;
    return update;
  });

  const groqPrompts = [];
  mockFetchHandler = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    assert.match(url, /^https:\/\/api\.groq\.com\/openai\/v1\/chat\/completions$/);
    const body = JSON.parse(init?.body || (input instanceof Request ? await input.text() : "{}"));
    assert.equal(body.model, "openai/gpt-oss-120b");
    const userPrompt = body.messages[1].content;
    groqPrompts.push(userPrompt);

    if (userPrompt.includes("Synthesize a cohesive final meeting intelligence report")) {
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: { overview: "Launch plan finalized.", keyTakeaways: ["Slack pilot on Dec 15"] },
                actionItems: [{ title: "Verify billing", assignee: "Priya", priority: "high" }],
                decisions: [{ title: "Launch Slack pilot on Dec 15", owner: "Speaker 1" }],
                risks: [],
                timeline: [{ timestamp: 2400, title: "Launch decision", description: "Pilot date set" }],
                analytics: { sentiment: { overall: "positive", score: 0.7 }, topics: [{ name: "Launch", percentage: 100 }] },
              }),
            },
          },
        ],
      });
    }

    const hasLateDecision = userPrompt.includes("December 15");
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              sectionSummary: hasLateDecision ? "Agreed on Dec 15 launch." : "Routine status.",
              keyPoints: hasLateDecision ? ["Pilot launches Dec 15"] : ["Status check"],
              actionItems: hasLateDecision ? [{ title: "Verify billing", assignee: "Priya", priority: "high" }] : [],
              decisions: hasLateDecision ? [{ title: "Launch Slack pilot on Dec 15", owner: "Speaker 1" }] : [],
              risks: [],
              timeline: hasLateDecision ? [{ timestamp: 2400, title: "Launch decision", description: "Dec 15" }] : [],
              sentimentScore: 0.5,
              topics: [{ name: "Launch", weight: 1 }],
            }),
          },
        },
      ],
    });
  };
  t.after(() => { mockFetchHandler = null; });

  const result = await generateMeetingInsights({ meetingId: "m1", userId: "u1" });
  assert.ok(groqPrompts.length >= 3, "Should run map calls + 1 reduce call");
  assert.ok(groqPrompts.some((p) => p.includes("December 15")));
  assert.equal(savedUpdate.model, "openai/gpt-oss-120b");
  assert.equal(result.decisions[0].title, "Launch Slack pilot on Dec 15");
  assert.equal(result.actionItems[0].assignee, "Priya");
});

test("selectRelevantMeetingExcerpts finds late-meeting answers in long transcripts", () => {
  const segments = Array.from({ length: 300 }, (_, i) => ({
    speaker: `Speaker ${i % 2}`,
    startTime: i * 10,
    endTime: i * 10 + 9,
    text:
      i === 285
        ? "We unanimously approved the $49 team pricing tier for Q1."
        : `General engineering sync topic ${i} covering build times and linting.`,
  }));

  const excerpts = selectRelevantMeetingExcerpts({
    segments,
    query: "What was decided about team pricing tier?",
    maxChars: 3500,
  });

  assert.ok(excerpts.includes("$49 team pricing tier"));
  assert.ok(excerpts.includes("[2850s]"));
});

test("prepareGlobalAssistantContext ranks matching older meetings and applies date scope", async (t) => {
  const now = Date.now();
  const meetings = Array.from({ length: 8 }, (_, i) => ({
    _id: `00000000000000000000000${i + 1}`,
    title: i === 7 ? "Vendor Security Review" : `Daily Standup ${i + 1}`,
    description: "",
    meetingDate: new Date(now - i * 24 * 60 * 60 * 1000),
    durationSeconds: 600,
    participants: [],
    status: "ready",
    processingStatus: "completed",
  }));

  let capturedFilter = null;
  t.mock.method(Meeting, "find", (filter) => {
    capturedFilter = filter;
    return {
      sort: () => ({
        limit: () => ({
          select: () => ({
            lean: async () => meetings,
          }),
        }),
      }),
    };
  });

  t.mock.method(Transcript, "find", () => ({
    select: () => ({
      lean: async () => [
        {
          meetingId: meetings[7]._id,
          rawText: "SOC2 compliance audit starts next Monday.",
          segments: [
            { speaker: "Speaker 0", startTime: 0, endTime: 5, text: "Hello everyone." },
            { speaker: "Speaker 1", startTime: 600, endTime: 610, text: "SOC2 compliance audit starts next Monday." },
          ],
        },
      ],
    }),
  }));

  t.mock.method(MeetingInsights, "find", () => ({
    select: () => ({ lean: async () => [] }),
  }));
  t.mock.method(User, "findById", () => ({
    select: () => ({ lean: async () => ({ settings: { ai: { responseTone: "concise" } } }) }),
  }));

  const ctx = await prepareGlobalAssistantContext({
    userId: "u1",
    message: "When does the SOC2 compliance audit start?",
    scope: "7days",
  });

  assert.ok(capturedFilter.$or, "7days scope should add date filter");
  assert.equal(ctx.meetings[0].title, "Vendor Security Review");
  assert.ok(ctx.systemPrompt.includes("ultra-concise"));
  const candidateSegs = selectGlobalCandidateSegments(
    [
      ...Array.from({ length: 10 }, (_, i) => ({ speaker: "A", startTime: i, endTime: i + 1, text: "Filler" })),
      { speaker: "B", startTime: 500, endTime: 505, text: "SOC2 compliance audit starts next Monday." },
    ],
    "SOC2 compliance audit",
    3,
  );
  assert.ok(candidateSegs.some((s) => s.text.includes("SOC2 compliance")));
});

test("transcribeMeetingWithDeepgram stores single-pass transcript, duration, speakers, and stats", async (t) => {
  const meetingId = "000000000000000000000010";
  const recordingUrl = "https://api.cloudinary.com/v1_1/test/video/download?signature=dg";
  let savedMeeting = false;
  const meeting = {
    _id: meetingId,
    participants: [],
    durationSeconds: 0,
    recording: {
      publicId: "meetmind/meetings/big-video",
      deliveryType: "authenticated",
      resourceType: "video",
      format: "mp4",
    },
    async save() {
      savedMeeting = true;
    },
  };

  t.mock.method(Meeting, "findOne", (filter) => {
    if (filter["recording.publicId"]) return { select: () => ({ lean: async () => meeting }) };
    return Promise.resolve(meeting);
  });
  t.mock.method(cloudinary.utils, "private_download_url", () => recordingUrl);

  let savedTranscript = null;
  t.mock.method(Transcript, "findOneAndUpdate", async (_filter, doc) => {
    savedTranscript = doc;
    return { _id: "t-dg", ...doc };
  });

  let updatedStats = null;
  t.mock.method(MeetingInsights, "findOneAndUpdate", async (_filter, update) => {
    updatedStats = update.$set["analytics.speakerStats"];
    return {};
  });

  t.mock.method(globalThis, "fetch", async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    assert.match(url, /^https:\/\/api\.deepgram\.com\/v1\/listen/);
    return Response.json({
      metadata: { duration: 95.4 },
      results: {
        channels: [{ detected_language: "en", alternatives: [{ transcript: "Hi team. Let's ship." }] }],
        utterances: [
          { speaker: 0, start: 0, end: 2.5, transcript: "Hi team." },
          { speaker: 1, start: 3, end: 6, transcript: "Let's ship." },
        ],
      },
    });
  });

  const res = await transcribeMeetingWithDeepgram({ meetingId, userId: "owner" });
  assert.equal(res.diarized, true);
  assert.equal(savedTranscript.provider, "deepgram");
  assert.equal(savedTranscript.segments.length, 2);
  assert.equal(savedTranscript.segments[1].speaker, "Speaker 1");
  assert.equal(meeting.durationSeconds, 95.4);
  assert.equal(meeting.participants.length, 2);
  assert.equal(savedMeeting, true);
  assert.equal(updatedStats.length, 2);
});

test("formatTranscriptForInsights coalesces consecutive turns from the same speaker", () => {
  const formatted = formatTranscriptForInsights({
    segments: [
      { speaker: "Speaker 0", startTime: 5, endTime: 8, text: "First sentence." },
      { speaker: "Speaker 0", startTime: 8, endTime: 12, text: "Second sentence." },
      { speaker: "Speaker 1", startTime: 14, endTime: 18, text: "Reply here." },
    ],
  });
  assert.equal(formatted, "[5s] Speaker 0: First sentence. Second sentence.\n[14s] Speaker 1: Reply here.");
});

test("generateMeetingInsights recovers from transient 429 rate limits inside chunk processing", async (t) => {
  t.mock.method(Meeting, "findOne", async () => ({
    _id: "m-429",
    ownerId: "u1",
    title: "Rate limit recovery",
    durationSeconds: 120,
  }));
  t.mock.method(Transcript, "findOne", async () => ({
    _id: "t-429",
    meetingId: "m-429",
    status: "completed",
    segments: [{ speaker: "Speaker 0", startTime: 0, endTime: 20, text: "Short meeting text." }],
    rawText: "Short meeting text.",
  }));
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => null }) }));
  t.mock.method(MeetingInsights, "findOne", async () => null);
  t.mock.method(MeetingInsights, "create", async (doc) => doc);
  t.mock.method(MeetingInsights, "findOneAndUpdate", async (_f, update) => update);

  let attempts = 0;
  mockFetchHandler = async () => {
    attempts++;
    if (attempts === 1) {
      return new Response(JSON.stringify({ error: { message: "Rate limit" } }), {
        status: 429,
        headers: { "content-type": "application/json", "retry-after": "1" },
      });
    }
    return Response.json({
      choices: [
        {
          message: {
            content:
              "```json\n" +
              JSON.stringify({
                summary: { overview: "Recovered cleanly.", keyTakeaways: ["Worked"] },
                actionItems: [],
                decisions: [],
                risks: [],
                timeline: [],
                analytics: { sentiment: { overall: "neutral", score: 0 }, topics: [] },
              }) +
              "\n```",
          },
        },
      ],
    });
  };
  t.after(() => { mockFetchHandler = null; });

  const insights = await generateMeetingInsights({ meetingId: "m-429", userId: "u1" });
  assert.equal(attempts, 2);
  assert.equal(insights.summary.overview, "Recovered cleanly.");
});

test("generateMeetingInsights recovers from Groq 400 json_validate_failed by falling back cleanly", async (t) => {
  t.mock.method(Meeting, "findOne", async () => ({
    _id: "m-jvf",
    ownerId: "u1",
    title: "JSON validate fallback",
    durationSeconds: 120,
  }));
  t.mock.method(Transcript, "findOne", async () => ({
    _id: "t-jvf",
    meetingId: "m-jvf",
    status: "completed",
    segments: [{ speaker: "Speaker 0", startTime: 0, endTime: 20, text: "Short meeting text." }],
    rawText: "Short meeting text.",
  }));
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => null }) }));
  t.mock.method(MeetingInsights, "findOne", async () => null);
  t.mock.method(MeetingInsights, "create", async (doc) => doc);
  t.mock.method(MeetingInsights, "findOneAndUpdate", async (_f, update) => update);

  const bodies = [];
  mockFetchHandler = async (_input, init) => {
    const body = JSON.parse(init?.body || "{}");
    bodies.push(body);
    if (bodies.length === 1) {
      return new Response(
        JSON.stringify({
          error: {
            message: "Failed to validate JSON.",
            type: "invalid_request_error",
            code: "json_validate_failed",
          },
        }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    }
    return Response.json({
      choices: [
        {
          message: {
            content:
              "Here is the JSON:\n" +
              JSON.stringify({
                summary: { overview: "Fallback succeeded.", keyTakeaways: [] },
                actionItems: [],
                decisions: [],
                risks: [],
                timeline: [],
                analytics: { sentiment: { overall: "neutral", score: 0 }, topics: [] },
              }),
          },
        },
      ],
    });
  };
  t.after(() => { mockFetchHandler = null; });

  const insights = await generateMeetingInsights({ meetingId: "m-jvf", userId: "u1" });
  assert.equal(bodies.length, 2);
  assert.equal(Boolean(bodies[0].response_format), true);
  assert.equal(bodies[1].response_format, undefined);
  assert.equal(insights.summary.overview, "Fallback succeeded.");
});

test("processNextMeeting surfaces safe FILE_TOO_LARGE_FOR_TRANSCRIPTION message while masking raw provider errors", async (t) => {
  const prevDeepgramKey = process.env.DEEPGRAM_API_KEY;
  delete process.env.DEEPGRAM_API_KEY;
  t.after(() => {
    process.env.DEEPGRAM_API_KEY = prevDeepgramKey;
  });

  const job = {
    _id: "000000000000000000000020",
    ownerId: "owner",
    title: "Huge WAV upload",
    processingStage: null,
    processingAttempts: 1,
  };
  let leaseId;
  const writes = [];
  t.mock.method(Meeting, "findOneAndUpdate", (_filter, update) => {
    leaseId = update.$set.processingLeaseId;
    return { select: () => ({ lean: async () => job }) };
  });
  t.mock.method(Meeting, "updateOne", async (filter, update) => {
    assert.equal(filter.processingLeaseId, leaseId);
    writes.push(update.$set);
    return { matchedCount: 1 };
  });
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => null }) }));
  t.mock.method(Notification, "create", async () => {});

  const meetingDoc = {
    _id: job._id,
    recording: {
      publicId: "meetmind/meetings/huge",
      deliveryType: "authenticated",
      resourceType: "video",
      format: "wav",
    },
  };
  t.mock.method(Meeting, "findOne", (filter) => {
    if (filter["recording.publicId"]) return { select: () => ({ lean: async () => meetingDoc }) };
    return Promise.resolve(meetingDoc);
  });
  t.mock.method(cloudinary.utils, "private_download_url", () => "https://api.cloudinary.com/v1_1/test/video/download?signature=big");
  mockFetchHandler = async () => new Response(new Uint8Array(26 * 1024 * 1024));
  t.after(() => { mockFetchHandler = null; });
  t.mock.method(globalThis, "fetch", async (...args) => mockFetchHandler(...args));

  assert.equal(await processNextMeeting(), true);
  const finalWrite = writes.at(-1);
  assert.equal(finalWrite.processingStatus, "failed");
  assert.match(finalWrite.processingError, /25 MB/);
});
