import User from "../models/User.js";

const DEFAULT_AI_MODEL = "openai/gpt-oss-20b";
const DEEP_AI_MODEL = "openai/gpt-oss-120b";

export const DEFAULT_AI_SETTINGS = Object.freeze({
  model: DEFAULT_AI_MODEL,
  summaryStyle: "balanced",
  responseTone: "professional",
  autoSummary: true,
  autoActionItems: true,
  autoDecisions: true,
  autoAnalytics: true,
});

export function resolveAiModel(modelSetting) {
  if (typeof modelSetting !== "string") return DEFAULT_AI_MODEL;
  const normalized = modelSetting.trim().toLowerCase();
  if (
    normalized === "gemini-pro" ||
    normalized === "deep" ||
    normalized === "gpt-oss-120b" ||
    normalized === "openai/gpt-oss-120b"
  ) {
    return DEEP_AI_MODEL;
  }
  return DEFAULT_AI_MODEL;
}

export async function getUserAiSettings(userId) {
  if (!userId) return { ...DEFAULT_AI_SETTINGS };

  try {
    const query = User.findById(userId);
    const user =
      typeof query?.select === "function"
        ? await query.select("settings.ai").lean()
        : await query;

    const ai = user?.settings?.ai;
    if (!ai) return { ...DEFAULT_AI_SETTINGS };

    return {
      model: resolveAiModel(ai.model),
      summaryStyle: ["short", "balanced", "detailed"].includes(ai.summaryStyle)
        ? ai.summaryStyle
        : DEFAULT_AI_SETTINGS.summaryStyle,
      responseTone: ["professional", "friendly", "concise"].includes(ai.responseTone)
        ? ai.responseTone
        : DEFAULT_AI_SETTINGS.responseTone,
      autoSummary: ai.autoSummary !== false,
      autoActionItems: ai.autoActionItems !== false,
      autoDecisions: ai.autoDecisions !== false,
      autoAnalytics: ai.autoAnalytics !== false,
    };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function getToneInstruction(responseTone = "professional") {
  switch (responseTone) {
    case "friendly":
      return "Use a warm, approachable, and collaborative tone while staying factual.";
    case "concise":
      return "Keep responses ultra-concise, direct, and bullet-focused with minimal prose.";
    case "professional":
    default:
      return "Use a clear, objective, executive-ready professional tone.";
  }
}
