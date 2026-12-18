import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";
import Transcript from "../models/Transcript.js";

export async function getSearchSuggestions(userId) {
  if (!userId) throw new Error("User ID is required.");
  const meetings = await Meeting.find({ ownerId: userId, status: { $ne: "deleted" } })
    .sort({ meetingDate: -1, createdAt: -1 })
    .limit(8)
    .select("title meetingDate createdAt participants.name")
    .lean();
  if (!meetings.length) return { meetings: [], suggestions: [] };

  const scope = { meetingId: { $in: meetings.map(m => m._id) }, status: "completed" };
  const [reports, transcripts] = await Promise.all([
    MeetingInsights.find(scope).select("meetingId actionItems.title actionItems.status decisions.title").lean(),
    Transcript.find(scope).select("meetingId segments").slice("segments", 4).lean(),
  ]);

  const suggestions = [];
  const seen = new Set();
  function add(type, value, meeting) {
    const text = value?.trim();
    if (!text || text.length < 2) return;
    const key = type + ":" + text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push({ type, text, meetingTitle: meeting.title });
  }

  for (const meeting of meetings) {
    const report = reports.find(r => String(r.meetingId) === String(meeting._id));
    const transcript = transcripts.find(t => String(t.meetingId) === String(meeting._id));
    add("meeting", meeting.title, meeting);
    const task = report?.actionItems?.find(item => item.status !== "completed");
    add("action", task?.title || report?.actionItems?.[0]?.title, meeting);
    add("decision", report?.decisions?.[0]?.title, meeting);
    const segment = transcript?.segments?.find(s => s.text?.trim().length > 12);
    add("transcript", segment?.text.trim().slice(0, 64), meeting);
    for (const person of meeting.participants?.slice(0, 4) ?? []) {
      add("speaker", person.name, meeting);
    }
  }
  return {
    meetings: meetings.slice(0, 4).map(m => ({
      id: String(m._id), title: m.title, date: m.meetingDate || m.createdAt,
    })),
    suggestions,
  };
}
