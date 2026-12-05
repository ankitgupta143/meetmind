const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "did", "do",
  "does", "for", "from", "had", "has", "have", "he", "her", "here", "him",
  "his", "how", "i", "if", "in", "into", "is", "it", "its", "me", "my", "no",
  "not", "of", "on", "or", "our", "out", "she", "so", "some", "that", "the",
  "their", "them", "then", "there", "these", "they", "this", "to", "us", "was",
  "we", "were", "what", "when", "where", "which", "who", "why", "will", "with",
  "would", "you", "your",
]);

export function extractQueryTerms(query = "") {
  if (typeof query !== "string") return [];
  const matches = query.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
  return Array.from(new Set(matches.filter((term) => !STOP_WORDS.has(term))));
}

export function scoreTextRelevance(text = "", terms = [], rawQuery = "") {
  if (!text || typeof text !== "string") return 0;
  const lower = text.toLowerCase();
  let score = 0;

  for (const term of terms) {
    if (lower.includes(term)) {
      score += 2;
      // Slight bonus for word-boundary exact match
      const boundary = new RegExp(`\\b${term}\\b`);
      if (boundary.test(lower)) score += 1;
    }
  }

  const trimmedQuery = typeof rawQuery === "string" ? rawQuery.trim().toLowerCase() : "";
  if (trimmedQuery.length >= 4 && lower.includes(trimmedQuery)) {
    score += 6;
  }

  return score;
}

function formatSegmentLine(seg) {
  const sec = Math.max(0, Math.floor(Number(seg.startTime) || 0));
  const speaker = seg.speaker?.trim() || "Speaker";
  return `[${sec}s] ${speaker}: ${seg.text.trim()}`;
}

function chunkRawTextBlocks(rawText = "", blockSize = 1000) {
  const clean = (rawText || "").trim();
  if (!clean) return [];
  const blocks = [];
  for (let i = 0; i < clean.length; i += blockSize) {
    blocks.push({
      index: blocks.length,
      formatted: clean.slice(i, i + blockSize),
      raw: clean.slice(i, i + blockSize),
    });
  }
  return blocks;
}

/**
 * Selects full transcript if within budget, or chronologically ordered
 * high-relevance excerpts + opening/closing context for long meetings.
 */
export function selectRelevantMeetingExcerpts({
  segments = [],
  rawText = "",
  query = "",
  maxChars = 12_000,
}) {
  const validSegments = Array.isArray(segments)
    ? segments.filter((s) => s?.text && s.text.trim())
    : [];

  const entries =
    validSegments.length > 0
      ? validSegments.map((seg, index) => ({
          index,
          formatted: formatSegmentLine(seg),
          raw: seg.text,
        }))
      : chunkRawTextBlocks(rawText);

  if (entries.length === 0) return "";

  const fullText = entries.map((e) => e.formatted).join("\n");
  if (fullText.length <= maxChars) {
    return fullText;
  }

  const terms = extractQueryTerms(query);
  const scored = entries.map((entry) => ({
    ...entry,
    score: scoreTextRelevance(entry.raw, terms, query),
  }));

  const selectedIndices = new Set();
  let usedChars = 0;

  const tryAdd = (entry) => {
    if (!entry || selectedIndices.has(entry.index)) return false;
    const addition = entry.formatted.length + 1;
    if (usedChars + addition > maxChars) return false;
    selectedIndices.add(entry.index);
    usedChars += addition;
    return true;
  };

  // Always reserve some opening & closing context so start/end questions work
  const boundaryCount = Math.min(3, entries.length);
  for (let i = 0; i < boundaryCount; i++) {
    tryAdd(entries[i]);
  }
  for (let i = Math.max(boundaryCount, entries.length - boundaryCount); i < entries.length; i++) {
    tryAdd(entries[i]);
  }

  // Fill remaining budget with highest-scoring segments + immediate neighbors
  const byRelevance = [...scored]
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  for (const hit of byRelevance) {
    if (usedChars >= maxChars) break;
    tryAdd(entries[hit.index]);
    if (hit.index + 1 < entries.length) tryAdd(entries[hit.index + 1]);
  }

  // If query had no keyword hits, spread evenly across the meeting
  if (byRelevance.length === 0 && entries.length > selectedIndices.size) {
    const step = Math.max(1, Math.floor(entries.length / 12));
    for (let i = 0; i < entries.length && usedChars < maxChars; i += step) {
      tryAdd(entries[i]);
    }
  }

  const ordered = Array.from(selectedIndices)
    .sort((a, b) => a - b)
    .map((idx) => entries[idx].formatted);

  return ordered.join("\n");
}

/**
 * Selects the most relevant segments from a meeting for Global AI citations.
 */
export function selectGlobalCandidateSegments(segments = [], query = "", maxSegments = 8) {
  if (!Array.isArray(segments) || segments.length === 0) return [];
  const valid = segments.filter((s) => s?.text && s.text.trim());
  if (valid.length <= maxSegments) return valid;

  const terms = extractQueryTerms(query);
  const scored = valid.map((seg, index) => ({
    seg,
    index,
    score: scoreTextRelevance(seg.text, terms, query),
  }));

  const hits = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const pickedIndices = new Set();
  for (const hit of hits) {
    if (pickedIndices.size >= maxSegments) break;
    pickedIndices.add(hit.index);
  }

  // Fill remaining slots with opening + closing segments so summary questions still have context
  if (pickedIndices.size < maxSegments) {
    const fallbackOrder = [0, 1, valid.length - 2, valid.length - 1, 2, 3];
    for (const idx of fallbackOrder) {
      if (pickedIndices.size >= maxSegments) break;
      if (idx >= 0 && idx < valid.length) pickedIndices.add(idx);
    }
  }

  let cursor = 0;
  while (pickedIndices.size < maxSegments && cursor < valid.length) {
    pickedIndices.add(cursor++);
  }

  return Array.from(pickedIndices)
    .sort((a, b) => a - b)
    .map((idx) => valid[idx]);
}
