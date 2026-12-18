import crypto from "node:crypto";
import RateLimitBucket from "../models/RateLimitBucket.js";

export async function reserveRateLimitBucket(namespace, key, windowMs, max, now = new Date()) {
  const id = crypto.createHash("sha256").update(JSON.stringify([namespace, key])).digest("hex");
  const expired = { $lte: [{ $ifNull: ["$expiresAt", new Date(0)] }, now] };
  const update = [{ $set: {
    count: { $cond: [expired, 1, { $min: [max + 1, { $add: ["$count", 1] }] }] },
    expiresAt: { $cond: [expired, new Date(now.getTime() + windowMs), "$expiresAt"] },
  } }];
  // A simultaneous first request can race the upsert on the unique _id.
  for (let attempt = 0; ; attempt++) {
    try {
      return await RateLimitBucket.findOneAndUpdate({ _id: id }, update, {
        upsert: true, returnDocument: "after", updatePipeline: true, setDefaultsOnInsert: false,
      }).lean();
    } catch (error) {
      if (error.code !== 11000 || attempt >= 2) throw error;
    }
  }
}
