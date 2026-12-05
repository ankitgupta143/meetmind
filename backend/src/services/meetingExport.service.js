import PDFDocument from "pdfkit";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";
import Transcript from "../models/Transcript.js";

/**
 * Escapes unsafe HTML characters to prevent Stored XSS in exported reports
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDuration(seconds = 0) {
  if (!seconds || seconds <= 0) return "0 min";
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  if (hrs > 0) {
    return `${hrs} hr ${remainingMins} min`;
  }
  return `${mins} min`;
}

function formatTimestamp(seconds = 0) {
  const totalSecs = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatDate(date) {
  if (!date) return "Recent";
  try {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(date);
  }
}

function formatAttendees(participants = []) {
  if (!participants || !Array.isArray(participants) || participants.length === 0) {
    return "";
  }
  const names = participants
    .map((p) => {
      if (!p) return null;
      if (typeof p === "string") return p.trim();
      if (typeof p === "object") {
        if (p.name && p.email) return `${p.name} (${p.email})`;
        if (p.name) return p.name;
        if (p.email) return p.email;
        if (p.displayName) return p.displayName;
        return null;
      }
      return String(p);
    })
    .filter(Boolean);

  return names.join(", ");
}

function formatSentiment(sentiment) {
  if (!sentiment) return "";
  if (typeof sentiment === "string") return sentiment;
  if (typeof sentiment === "object") {
    const label = sentiment.overall || "neutral";
    const score =
      typeof sentiment.score === "number" && Number.isFinite(sentiment.score)
        ? ` (${sentiment.score.toFixed(2)})`
        : "";
    return `${label.charAt(0).toUpperCase()}${label.slice(1)}${score}`;
  }
  return String(sentiment);
}

function formatActionStatus(status) {
  if (status === "completed") return "Completed";
  if (status === "in-progress") return "In Progress";
  return "Pending";
}

function getTranscriptFullText(transcript = {}) {
  return transcript.rawText || transcript.fullText || "";
}

function getSpeakerPercentage(stat, totalDurationSeconds = 0, allStats = []) {
  if (typeof stat.percentage === "number" && !isNaN(stat.percentage) && stat.percentage > 0) {
    return Math.round(stat.percentage);
  }
  if (typeof stat.talkPercentage === "number" && !isNaN(stat.talkPercentage) && stat.talkPercentage > 0) {
    return Math.round(stat.talkPercentage);
  }
  if (typeof stat.share === "number" && !isNaN(stat.share) && stat.share > 0) {
    return Math.round(stat.share);
  }

  const talkSecs = Number(stat.talkTimeSeconds) || 0;
  if (talkSecs > 0) {
    const totalSecs =
      totalDurationSeconds > 0
        ? totalDurationSeconds
        : allStats.reduce((sum, s) => sum + (Number(s.talkTimeSeconds) || 0), 0);
    if (totalSecs > 0) {
      return Math.round((talkSecs / totalSecs) * 100);
    }
  }
  return 0;
}

export async function getMeetingExportData({ meetingId, userId }) {
  if (!meetingId || !userId) {
    const error = new Error("Meeting ID and User ID are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  }).lean();

  if (!meeting) {
    const error = new Error("Meeting not found or access denied.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const [insights, transcript] = await Promise.all([
    MeetingInsights.findOne({ meetingId: meeting._id }).lean(),
    Transcript.findOne({ meetingId: meeting._id }).lean(),
  ]);

  return {
    meeting,
    insights: insights || {},
    transcript: transcript || {},
  };
}

export function generateMarkdownExport({ meeting, insights, transcript, sections = [], settings = {} }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());
  const includeTimestamps = settings.includeTimestamps !== false;
  const includeBranding = settings.includeBranding !== false;

  let md = "";

  md += `# ${meeting.title}\n\n`;
  md += `**Date:** ${formatDate(meeting.meetingDate || meeting.createdAt)}  \n`;
  md += `**Duration:** ${formatDuration(meeting.durationSeconds)}  \n`;
  const attendeesMd = formatAttendees(meeting.participants);
  if (attendeesMd) {
    md += `**Participants:** ${attendeesMd}  \n`;
  }
  md += `\n---\n\n`;

  if (hasSection("Summary")) {
    md += `## Executive Summary\n\n`;
    if (insights.summary?.overview) {
      md += `${insights.summary.overview}\n\n`;
    } else {
      md += `*No summary overview available for this meeting.*\n\n`;
    }

    if (insights.summary?.keyTakeaways?.length > 0) {
      md += `### Key Takeaways\n\n`;
      insights.summary.keyTakeaways.forEach((takeaway) => {
        md += `- ${takeaway}\n`;
      });
      md += `\n`;
    }
  }

  if (hasSection("Action Items")) {
    md += `## Action Items & Deliverables\n\n`;
    const items = insights.actionItems || [];
    if (items.length > 0) {
      md += `| Status | Deliverable | Assignee | Priority | Due Date |\n`;
      md += `| :---: | :--- | :--- | :---: | :--- |\n`;
      items.forEach((item) => {
        const statusText = formatActionStatus(item.status);
        const assignee = item.assignee ? `@${item.assignee}` : "Unassigned";
        const priority = (item.priority || "medium").toUpperCase();
        const dueDate = item.dueDate ? new Date(item.dueDate).toLocaleDateString() : "-";
        md += `| ${statusText} | **${item.title}**${item.description ? `<br>*${item.description}*` : ""} | ${assignee} | ${priority} | ${dueDate} |\n`;
      });
      md += `\n`;
    } else {
      md += `*No action items logged for this meeting.*\n\n`;
    }
  }

  if (hasSection("Decisions")) {
    md += `## Key Decisions\n\n`;
    const decisions = insights.decisions || [];
    if (decisions.length > 0) {
      decisions.forEach((d, idx) => {
        md += `### ${idx + 1}. ${d.title}\n`;
        if (d.owner) md += `**Owner:** ${d.owner}  \n`;
        if (d.description) md += `${d.description}  \n`;
        if (d.rationale) md += `**Rationale:** ${d.rationale}  \n`;
        md += `\n`;
      });
    } else {
      md += `*No decisions recorded for this meeting.*\n\n`;
    }
  }

  if (hasSection("Analytics")) {
    md += `## Meeting Analytics\n\n`;
    const stats = insights.analytics?.speakerStats || insights.speakerStats || [];
    if (stats.length > 0) {
      md += `| Speaker | Talk Time | Talk Share |\n`;
      md += `| :--- | :---: | :---: |\n`;
      stats.forEach((s) => {
        const pct = getSpeakerPercentage(s, meeting.durationSeconds, stats);
        md += `| **${s.speaker}** | ${formatDuration(s.talkTimeSeconds)} | ${pct}% |\n`;
      });
      md += `\n`;
    }

    const sentimentText = formatSentiment(insights.analytics?.sentiment || insights.sentiment);
    if (sentimentText) {
      md += `**Overall Sentiment:** ${sentimentText}  \n\n`;
    }
  }

  if (hasSection("Transcript")) {
    md += `## Diarized Transcript\n\n`;
    const segments = transcript.segments || [];
    const fallbackText = getTranscriptFullText(transcript);
    if (segments.length > 0) {
      segments.forEach((seg) => {
        const timeTag = includeTimestamps
          ? `\`[${formatTimestamp(seg.startTime)} - ${formatTimestamp(seg.endTime)}]\` `
          : "";
        md += `${timeTag}**${seg.speaker}:** ${seg.text}\n\n`;
      });
    } else if (fallbackText) {
      md += `${fallbackText}\n\n`;
    } else {
      md += `*No transcript available.*\n\n`;
    }
  }

  if (includeBranding) {
    md += `---\n*Generated by MeetMind AI Intelligence*\n`;
  }

  return md;
}

export function generatePlainTextExport({ meeting, insights, transcript, sections = [], settings = {} }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());
  const includeTimestamps = settings.includeTimestamps !== false;
  const includeBranding = settings.includeBranding !== false;

  const divider = "=".repeat(68);
  const subDivider = "-".repeat(68);
  let txt = "";

  txt += `${divider}\n`;
  txt += `MEETMIND INTELLIGENCE REPORT: ${String(meeting.title || "Untitled").toUpperCase()}\n`;
  txt += `${divider}\n\n`;
  txt += `Date:        ${formatDate(meeting.meetingDate || meeting.createdAt)}\n`;
  txt += `Duration:    ${formatDuration(meeting.durationSeconds)}\n`;
  const attendeesTxt = formatAttendees(meeting.participants);
  if (attendeesTxt) {
    txt += `Attendees:   ${attendeesTxt}\n`;
  }
  txt += `\n`;

  if (hasSection("Summary")) {
    txt += `${subDivider}\nEXECUTIVE SUMMARY\n${subDivider}\n\n`;
    txt += `${insights.summary?.overview || "No summary overview available."}\n\n`;
    if (insights.summary?.keyTakeaways?.length > 0) {
      txt += `Key Takeaways:\n`;
      insights.summary.keyTakeaways.forEach((t) => {
        txt += `  * ${t}\n`;
      });
      txt += `\n`;
    }
  }

  if (hasSection("Action Items")) {
    txt += `${subDivider}\nACTION ITEMS & DELIVERABLES\n${subDivider}\n\n`;
    const items = insights.actionItems || [];
    if (items.length > 0) {
      items.forEach((item, idx) => {
        const status = `[${formatActionStatus(item.status).toUpperCase()}]`;
        const assignee = item.assignee ? `@${item.assignee}` : "Unassigned";
        txt += `${idx + 1}. ${status} ${item.title} (${assignee}, Priority: ${item.priority || "medium"})\n`;
        if (item.description) txt += `   Note: ${item.description}\n`;
      });
      txt += `\n`;
    } else {
      txt += `No action items logged.\n\n`;
    }
  }

  if (hasSection("Decisions")) {
    txt += `${subDivider}\nKEY DECISIONS\n${subDivider}\n\n`;
    const decisions = insights.decisions || [];
    if (decisions.length > 0) {
      decisions.forEach((d, idx) => {
        txt += `${idx + 1}. ${d.title}${d.owner ? ` (Owner: ${d.owner})` : ""}\n`;
        if (d.description) txt += `   ${d.description}\n`;
        if (d.rationale) txt += `   Rationale: ${d.rationale}\n`;
      });
      txt += `\n`;
    } else {
      txt += `No decisions logged.\n\n`;
    }
  }

  if (hasSection("Analytics")) {
    txt += `${subDivider}\nSPEAKER ANALYTICS\n${subDivider}\n\n`;
    const stats = insights.analytics?.speakerStats || insights.speakerStats || [];
    if (stats.length > 0) {
      stats.forEach((s) => {
        const pct = getSpeakerPercentage(s, meeting.durationSeconds, stats);
        txt += `  * ${s.speaker}: ${formatDuration(s.talkTimeSeconds)} (${pct}%)\n`;
      });
      txt += `\n`;
    }
    const sentimentText = formatSentiment(insights.analytics?.sentiment || insights.sentiment);
    if (sentimentText) {
      txt += `Overall Sentiment: ${sentimentText}\n\n`;
    }
  }

  if (hasSection("Transcript")) {
    txt += `${subDivider}\nDIARIZED TRANSCRIPT\n${subDivider}\n\n`;
    const segments = transcript.segments || [];
    const fallbackText = getTranscriptFullText(transcript);
    if (segments.length > 0) {
      segments.forEach((seg) => {
        const timeTag = includeTimestamps
          ? `[${formatTimestamp(seg.startTime)} - ${formatTimestamp(seg.endTime)}] `
          : "";
        txt += `${timeTag}${seg.speaker}: ${seg.text}\n\n`;
      });
    } else if (fallbackText) {
      txt += `${fallbackText}\n\n`;
    } else {
      txt += `No transcript available.\n\n`;
    }
  }

  if (includeBranding) {
    txt += `\n${divider}\nGenerated by MeetMind AI Intelligence Platform\n${divider}\n`;
  }

  return txt;
}

export function generateHtmlExport({ meeting, insights, transcript, sections = [], settings = {} }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());
  const includeTimestamps = settings.includeTimestamps !== false;
  const includeBranding = settings.includeBranding !== false;
  const pageSize = settings.pageSize === "Letter" ? "Letter" : "A4";

  let bodyHtml = "";

  if (hasSection("Summary")) {
    bodyHtml += `
      <section class="section">
        <h2>Executive Summary</h2>
        <p class="lead">${escapeHtml(insights.summary?.overview) || "No summary overview available."}</p>
        ${
          insights.summary?.keyTakeaways?.length > 0
            ? `<h3>Key Takeaways</h3>
               <ul>
                 ${insights.summary.keyTakeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
               </ul>`
            : ""
        }
      </section>
    `;
  }

  if (hasSection("Action Items")) {
    const items = insights.actionItems || [];
    bodyHtml += `
      <section class="section">
        <h2>Action Items & Deliverables (${items.length})</h2>
        ${
          items.length > 0
            ? `<table>
                 <thead>
                   <tr>
                     <th style="width: 15%">Status</th>
                     <th style="width: 45%">Deliverable</th>
                     <th style="width: 20%">Assignee</th>
                     <th style="width: 20%">Priority</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${items
                     .map(
                       (item) => `
                     <tr>
                       <td><span class="badge ${item.status === "completed" ? "badge-success" : "badge-pending"}">${escapeHtml(formatActionStatus(item.status))}</span></td>
                       <td><strong>${escapeHtml(item.title)}</strong>${item.description ? `<br><small style="color: #64748b">${escapeHtml(item.description)}</small>` : ""}</td>
                       <td>${item.assignee ? `@${escapeHtml(item.assignee)}` : "Unassigned"}</td>
                       <td><span class="badge badge-${escapeHtml(item.priority || "medium")}">${escapeHtml((item.priority || "medium").toUpperCase())}</span></td>
                     </tr>
                   `,
                     )
                     .join("")}
                 </tbody>
               </table>`
            : `<p class="muted">No action items logged for this meeting.</p>`
        }
      </section>
    `;
  }

  if (hasSection("Decisions")) {
    const decisions = insights.decisions || [];
    bodyHtml += `
      <section class="section">
        <h2>Key Decisions (${decisions.length})</h2>
        ${
          decisions.length > 0
            ? `<div class="card-grid">
                 ${decisions
                   .map(
                     (d, idx) => `
                   <div class="card">
                     <div class="card-title"><strong>#${idx + 1}</strong> ${escapeHtml(d.title)}${d.owner ? ` <span class="muted">(${escapeHtml(d.owner)})</span>` : ""}</div>
                     ${d.description ? `<p>${escapeHtml(d.description)}</p>` : ""}
                     ${d.rationale ? `<p><strong>Rationale:</strong> ${escapeHtml(d.rationale)}</p>` : ""}
                   </div>
                 `,
                   )
                   .join("")}
               </div>`
            : `<p class="muted">No key decisions logged.</p>`
        }
      </section>
    `;
  }

  if (hasSection("Analytics")) {
    const stats = insights.analytics?.speakerStats || insights.speakerStats || [];
    const sentimentText = formatSentiment(insights.analytics?.sentiment || insights.sentiment);
    bodyHtml += `
      <section class="section">
        <h2>Speaker Participation Analytics</h2>
        ${sentimentText ? `<p><strong>Overall Sentiment:</strong> ${escapeHtml(sentimentText)}</p>` : ""}
        ${
          stats.length > 0
            ? `<table>
                 <thead>
                   <tr>
                     <th>Speaker</th>
                     <th>Talk Time</th>
                     <th>Talk Share</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${stats
                     .map(
                       (s) => `
                     <tr>
                       <td><strong>${escapeHtml(s.speaker)}</strong></td>
                       <td>${formatDuration(s.talkTimeSeconds)}</td>
                       <td>${getSpeakerPercentage(s, meeting.durationSeconds, stats)}%</td>
                     </tr>
                   `,
                     )
                     .join("")}
                 </tbody>
               </table>`
            : `<p class="muted">No speaker analytics available.</p>`
        }
      </section>
    `;
  }

  if (hasSection("Transcript")) {
    const segments = transcript.segments || [];
    const fallbackText = getTranscriptFullText(transcript);
    bodyHtml += `
      <section class="section page-break">
        <h2>Diarized Transcript</h2>
        ${
          segments.length > 0
            ? `<div class="transcript-list">
                 ${segments
                   .map(
                     (seg) => `
                   <div class="transcript-entry">
                     <div class="transcript-meta">
                       <strong>${escapeHtml(seg.speaker)}</strong>
                       ${includeTimestamps ? `<span>${formatTimestamp(seg.startTime)} - ${formatTimestamp(seg.endTime)}</span>` : ""}
                     </div>
                     <p>${escapeHtml(seg.text)}</p>
                   </div>
                 `,
                   )
                   .join("")}
               </div>`
            : fallbackText
              ? `<p>${escapeHtml(fallbackText)}</p>`
              : `<p class="muted">No transcript available.</p>`
        }
      </section>
    `;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(meeting.title)} - MeetMind Meeting Report</title>
  <style>
    @page { size: ${pageSize}; margin: 20mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #0f172a;
      background: #ffffff;
      margin: 0 auto;
      padding: 32px;
      max-width: 900px;
    }
    header { border-bottom: 2px solid #e2e8f0; padding-bottom: 24px; margin-bottom: 32px; }
    .brand { display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #4f46e5; background: #eef2ff; padding: 4px 10px; border-radius: 9999px; margin-bottom: 12px; }
    h1 { font-size: 28px; margin: 0 0 12px 0; color: #0f172a; font-weight: 800; }
    .meta-bar { display: flex; gap: 20px; font-size: 13px; color: #64748b; flex-wrap: wrap; }
    .section { margin-bottom: 36px; }
    h2 { font-size: 20px; color: #1e293b; margin: 0 0 16px 0; padding-bottom: 8px; border-bottom: 1px solid #f1f5f9; }
    h3 { font-size: 15px; color: #334155; margin: 16px 0 8px 0; }
    p.lead { font-size: 15px; color: #334155; }
    ul { padding-left: 20px; color: #334155; }
    li { margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; padding: 10px 12px; background: #f8fafc; border-bottom: 2px solid #e2e8f0; color: #475569; font-weight: 600; }
    td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .badge { display: inline-block; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 8px; border-radius: 6px; }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-pending { background: #fef3c7; color: #92400e; }
    .badge-high { background: #fee2e2; color: #991b1b; }
    .badge-medium { background: #fef3c7; color: #92400e; }
    .badge-low { background: #f1f5f9; color: #475569; }
    .card-grid { display: grid; gap: 12px; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .card-title { font-size: 14px; margin-bottom: 8px; color: #0f172a; }
    .card p { margin: 4px 0; font-size: 13px; color: #475569; }
    .transcript-entry { margin-bottom: 14px; padding-bottom: 14px; border-bottom: 1px solid #f8fafc; }
    .transcript-meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 4px; }
    .transcript-entry p { margin: 0; font-size: 13px; color: #1e293b; }
    .muted { color: #94a3b8; font-style: italic; font-size: 13px; }
    footer { border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 11px; color: #94a3b8; text-align: center; margin-top: 40px; }
    @media print { body { padding: 0; } .page-break { page-break-before: always; } }
  </style>
</head>
<body>
  <header>
    ${includeBranding ? `<div class="brand">MeetMind AI Intelligence Report</div>` : ""}
    <h1>${escapeHtml(meeting.title)}</h1>
    <div class="meta-bar">
      <span><strong>Date:</strong> ${escapeHtml(formatDate(meeting.meetingDate || meeting.createdAt))}</span>
      <span><strong>Duration:</strong> ${escapeHtml(formatDuration(meeting.durationSeconds))}</span>
      ${formatAttendees(meeting.participants) ? `<span><strong>Attendees:</strong> ${escapeHtml(formatAttendees(meeting.participants))}</span>` : ""}
    </div>
  </header>

  <main>
    ${bodyHtml}
  </main>

  ${includeBranding ? `<footer>Generated by MeetMind AI Intelligence</footer>` : ""}
</body>
</html>`;
}

export function generateJsonExport({ meeting, insights, transcript, sections = [] }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());

  const data = {
    exportedAt: new Date().toISOString(),
    meeting: {
      id: meeting._id,
      title: meeting.title,
      meetingDate: meeting.meetingDate,
      durationSeconds: meeting.durationSeconds,
      participants: meeting.participants || [],
    },
  };

  if (hasSection("Summary")) {
    data.summary = insights.summary || {};
  }
  if (hasSection("Action Items")) {
    data.actionItems = insights.actionItems || [];
  }
  if (hasSection("Decisions")) {
    data.decisions = insights.decisions || [];
  }
  if (hasSection("Analytics")) {
    const rawStats = insights.analytics?.speakerStats || insights.speakerStats || [];
    data.analytics = {
      sentiment: insights.analytics?.sentiment || insights.sentiment || null,
      speakerStats: rawStats.map((s) => ({
        speaker: s.speaker,
        talkTimeSeconds: s.talkTimeSeconds || 0,
        percentage: getSpeakerPercentage(s, meeting.durationSeconds, rawStats),
      })),
    };
  }
  if (hasSection("Transcript")) {
    data.transcript = {
      segments: transcript.segments || [],
      fullText: getTranscriptFullText(transcript),
    };
  }

  return JSON.stringify(data, null, 2);
}

/**
 * Multi-page PDF export using PDFKit (handles wrapping, pagination, and full transcripts)
 */
export function generatePdfExport({ meeting, insights, transcript, sections = [], settings = {} }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());
  const includeTimestamps = settings.includeTimestamps !== false;
  const includeBranding = settings.includeBranding !== false;
  const pageSize = settings.pageSize === "Letter" ? "LETTER" : "A4";

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: pageSize, margin: 50 });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const addSectionHeading = (title) => {
      doc.moveDown(0.8);
      doc.font("Helvetica-Bold").fontSize(13).fillColor("#1e293b").text(title);
      doc.moveDown(0.3);
      doc.font("Helvetica").fontSize(10.5).fillColor("#0f172a");
    };

    if (includeBranding) {
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#4f46e5").text("MEETMIND AI INTELLIGENCE REPORT");
      doc.moveDown(0.2);
    }

    doc.font("Helvetica-Bold").fontSize(20).fillColor("#0f172a").text(meeting.title || "Untitled Meeting");
    doc.moveDown(0.3);
    doc.font("Helvetica").fontSize(10).fillColor("#475569");
    doc.text(`Date: ${formatDate(meeting.meetingDate || meeting.createdAt)}`);
    doc.text(`Duration: ${formatDuration(meeting.durationSeconds)}`);
    const attendees = formatAttendees(meeting.participants);
    if (attendees) doc.text(`Attendees: ${attendees}`);

    if (hasSection("Summary")) {
      addSectionHeading("Executive Summary");
      doc.text(insights.summary?.overview || "No summary overview available.", { lineGap: 3 });
      if (insights.summary?.keyTakeaways?.length > 0) {
        doc.moveDown(0.4);
        doc.font("Helvetica-Bold").text("Key Takeaways:");
        doc.font("Helvetica");
        for (const t of insights.summary.keyTakeaways) {
          doc.text(`• ${t}`, { indent: 12, lineGap: 2 });
        }
      }
    }

    if (hasSection("Action Items")) {
      addSectionHeading("Action Items & Deliverables");
      const items = insights.actionItems || [];
      if (items.length > 0) {
        items.forEach((item, idx) => {
          const assignee = item.assignee ? `@${item.assignee}` : "Unassigned";
          const priority = (item.priority || "medium").toUpperCase();
          doc.font("Helvetica-Bold").text(
            `${idx + 1}. [${formatActionStatus(item.status)}] ${item.title}`,
          );
          doc.font("Helvetica").fillColor("#475569").text(
            `Assignee: ${assignee} | Priority: ${priority}${item.dueDate ? ` | Due: ${new Date(item.dueDate).toLocaleDateString()}` : ""}`,
            { indent: 12 },
          );
          if (item.description) {
            doc.fillColor("#0f172a").text(item.description, { indent: 12, lineGap: 2 });
          }
          doc.fillColor("#0f172a").moveDown(0.25);
        });
      } else {
        doc.text("No action items logged.");
      }
    }

    if (hasSection("Decisions")) {
      addSectionHeading("Key Decisions");
      const decisions = insights.decisions || [];
      if (decisions.length > 0) {
        decisions.forEach((d, idx) => {
          doc.font("Helvetica-Bold").text(
            `${idx + 1}. ${d.title}${d.owner ? ` (Owner: ${d.owner})` : ""}`,
          );
          doc.font("Helvetica");
          if (d.description) doc.text(d.description, { indent: 12, lineGap: 2 });
          if (d.rationale) doc.text(`Rationale: ${d.rationale}`, { indent: 12 });
          doc.moveDown(0.25);
        });
      } else {
        doc.text("No decisions recorded.");
      }
    }

    if (hasSection("Analytics")) {
      addSectionHeading("Speaker Participation & Sentiment");
      const sentimentText = formatSentiment(insights.analytics?.sentiment || insights.sentiment);
      if (sentimentText) {
        doc.text(`Overall Sentiment: ${sentimentText}`);
        doc.moveDown(0.2);
      }
      const stats = insights.analytics?.speakerStats || insights.speakerStats || [];
      if (stats.length > 0) {
        stats.forEach((s) => {
          const pct = getSpeakerPercentage(s, meeting.durationSeconds, stats);
          doc.text(`• ${s.speaker}: ${formatDuration(s.talkTimeSeconds)} (${pct}%)`, { indent: 12 });
        });
      } else {
        doc.text("No speaker participation analytics available.");
      }
    }

    if (hasSection("Transcript")) {
      addSectionHeading("Diarized Transcript");
      const segments = transcript.segments || [];
      const fallbackText = getTranscriptFullText(transcript);
      if (segments.length > 0) {
        for (const seg of segments) {
          const prefix = includeTimestamps
            ? `[${formatTimestamp(seg.startTime)} - ${formatTimestamp(seg.endTime)}] `
            : "";
          doc.font("Helvetica-Bold").text(`${prefix}${seg.speaker}:`, { continued: true });
          doc.font("Helvetica").text(` ${seg.text}`, { lineGap: 2 });
          doc.moveDown(0.2);
        }
      } else if (fallbackText) {
        doc.text(fallbackText, { lineGap: 2 });
      } else {
        doc.text("No transcript available.");
      }
    }

    if (includeBranding) {
      doc.moveDown(1);
      doc.fontSize(8.5).fillColor("#64748b").text("Generated by MeetMind AI Intelligence", { align: "center" });
    }

    doc.end();
  });
}

/**
 * Valid OOXML Word (.docx) export using docx
 */
export async function generateDocxExport({ meeting, insights, transcript, sections = [], settings = {} }) {
  const includeAll = !sections || sections.length === 0;
  const hasSection = (name) => includeAll || sections.some((s) => s.toLowerCase() === name.toLowerCase());
  const includeTimestamps = settings.includeTimestamps !== false;
  const includeBranding = settings.includeBranding !== false;

  const children = [];

  if (includeBranding) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "MEETMIND AI INTELLIGENCE REPORT", bold: true, size: 18, color: "4F46E5" })],
        spacing: { after: 120 },
      }),
    );
  }

  children.push(
    new Paragraph({
      text: meeting.title || "Untitled Meeting",
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
    }),
    new Paragraph({
      text: `Date: ${formatDate(meeting.meetingDate || meeting.createdAt)}`,
    }),
    new Paragraph({
      text: `Duration: ${formatDuration(meeting.durationSeconds)}`,
      spacing: { after: 200 },
    }),
  );

  const attendees = formatAttendees(meeting.participants);
  if (attendees) {
    children.push(new Paragraph({ text: `Attendees: ${attendees}`, spacing: { after: 200 } }));
  }

  if (hasSection("Summary")) {
    children.push(
      new Paragraph({ text: "Executive Summary", heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }),
      new Paragraph({ text: insights.summary?.overview || "No summary overview available.", spacing: { after: 140 } }),
    );
    if (insights.summary?.keyTakeaways?.length > 0) {
      children.push(new Paragraph({ text: "Key Takeaways", heading: HeadingLevel.HEADING_2, spacing: { after: 80 } }));
      for (const t of insights.summary.keyTakeaways) {
        children.push(new Paragraph({ text: t, bullet: { level: 0 } }));
      }
    }
  }

  if (hasSection("Action Items")) {
    children.push(new Paragraph({ text: "Action Items & Deliverables", heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }));
    const items = insights.actionItems || [];
    if (items.length > 0) {
      items.forEach((item, idx) => {
        const assignee = item.assignee ? `@${item.assignee}` : "Unassigned";
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${idx + 1}. [${formatActionStatus(item.status)}] ${item.title} `,
                bold: true,
              }),
              new TextRun({
                text: `(${assignee}, Priority: ${item.priority || "medium"})`,
              }),
            ],
          }),
        );
        if (item.description) {
          children.push(new Paragraph({ text: item.description, spacing: { after: 100 } }));
        }
      });
    } else {
      children.push(new Paragraph({ text: "No action items logged." }));
    }
  }

  if (hasSection("Decisions")) {
    children.push(new Paragraph({ text: "Key Decisions", heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }));
    const decisions = insights.decisions || [];
    if (decisions.length > 0) {
      decisions.forEach((d, idx) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `${idx + 1}. ${d.title}${d.owner ? ` (Owner: ${d.owner})` : ""}`,
                bold: true,
              }),
            ],
          }),
        );
        if (d.description) children.push(new Paragraph({ text: d.description, spacing: { after: 100 } }));
        if (d.rationale) children.push(new Paragraph({ text: `Rationale: ${d.rationale}`, spacing: { after: 100 } }));
      });
    } else {
      children.push(new Paragraph({ text: "No decisions recorded." }));
    }
  }

  if (hasSection("Analytics")) {
    children.push(new Paragraph({ text: "Speaker Participation & Sentiment", heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }));
    const sentimentText = formatSentiment(insights.analytics?.sentiment || insights.sentiment);
    if (sentimentText) {
      children.push(new Paragraph({ text: `Overall Sentiment: ${sentimentText}`, spacing: { after: 100 } }));
    }
    const stats = insights.analytics?.speakerStats || insights.speakerStats || [];
    if (stats.length > 0) {
      stats.forEach((s) => {
        const pct = getSpeakerPercentage(s, meeting.durationSeconds, stats);
        children.push(new Paragraph({ text: `${s.speaker}: ${formatDuration(s.talkTimeSeconds)} (${pct}%)`, bullet: { level: 0 } }));
      });
    } else {
      children.push(new Paragraph({ text: "No speaker participation analytics available." }));
    }
  }

  if (hasSection("Transcript")) {
    children.push(new Paragraph({ text: "Diarized Transcript", heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }));
    const segments = transcript.segments || [];
    const fallbackText = getTranscriptFullText(transcript);
    if (segments.length > 0) {
      for (const seg of segments) {
        const prefix = includeTimestamps
          ? `[${formatTimestamp(seg.startTime)} - ${formatTimestamp(seg.endTime)}] `
          : "";
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${prefix}${seg.speaker}: `, bold: true }),
              new TextRun({ text: seg.text }),
            ],
            spacing: { after: 100 },
          }),
        );
      }
    } else if (fallbackText) {
      children.push(new Paragraph({ text: fallbackText }));
    } else {
      children.push(new Paragraph({ text: "No transcript available." }));
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}

/**
 * Main export coordinator
 */
export async function exportMeetingDossier({
  meetingId,
  userId,
  format = "markdown",
  sections = [],
  settings = {},
}) {
  const data = await getMeetingExportData({ meetingId, userId });
  const normalizedFormat = (format || "markdown").toLowerCase();

  switch (normalizedFormat) {
    case "html":
      return {
        content: generateHtmlExport({ ...data, sections, settings }),
        contentType: "text/html; charset=utf-8",
        extension: "html",
      };
    case "text":
    case "txt":
      return {
        content: generatePlainTextExport({ ...data, sections, settings }),
        contentType: "text/plain; charset=utf-8",
        extension: "txt",
      };
    case "json":
      return {
        content: generateJsonExport({ ...data, sections }),
        contentType: "application/json; charset=utf-8",
        extension: "json",
      };
    case "pdf":
      return {
        content: await generatePdfExport({ ...data, sections, settings }),
        contentType: "application/pdf",
        extension: "pdf",
      };
    case "docx":
      return {
        content: await generateDocxExport({ ...data, sections, settings }),
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        extension: "docx",
      };
    case "markdown":
    case "md":
    default:
      return {
        content: generateMarkdownExport({ ...data, sections, settings }),
        contentType: "text/markdown; charset=utf-8",
        extension: "md",
      };
  }
}
