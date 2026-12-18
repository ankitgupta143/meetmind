import User from "../models/User.js";

const limits = {
  uploads: ["DAILY_UPLOAD_LIMIT", 20],
  processing: ["DAILY_PROCESSING_LIMIT", 30],
  assistant: ["DAILY_ASSISTANT_LIMIT", 200],
};

export function getDailyLimit(kind, env = process.env) {
  if (!Object.hasOwn(limits, kind)) throw new Error("Unknown usage quota.");
  const [key, fallback] = limits[kind];
  const value = env[key] === undefined || env[key] === "" ? fallback : Number(env[key]);
  if (!Number.isSafeInteger(value) || value < 1 || value > 1_000_000) {
    throw new Error(`${key} must be an integer between 1 and 1000000.`);
  }
  return value;
}

export function nextUtcDay(now) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
}

export async function reserveDailyUsage(userId, kind, now = new Date()) {
  const limit = getDailyLimit(kind);
  const day = now.toISOString().slice(0, 10);
  const sameDay = { $eq: [{ $ifNull: ["$dailyUsage.day", ""] }, day] };
  const fields = { "dailyUsage.day": day };
  for (const name of Object.keys(limits)) {
    const count = { $ifNull: [`$dailyUsage.${name}`, 0] };
    fields[`dailyUsage.${name}`] = name === kind
      ? { $cond: [sameDay, { $add: [count, 1] }, 1] }
      : { $cond: [sameDay, count, 0] };
  }
  const result = await User.updateOne({
    _id: userId,
    status: "active",
    $expr: { $or: [
      { $ne: [{ $ifNull: ["$dailyUsage.day", ""] }, day] },
      { $lt: [{ $ifNull: [`$dailyUsage.${kind}`, 0] }, limit] },
    ] },
  }, [{ $set: fields }], { updatePipeline: true });
  return { reserved: result.matchedCount === 1, resetAt: nextUtcDay(now) };
}
