import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import RateLimitBucket from "../src/models/RateLimitBucket.js";
import { reserveDailyUsage } from "../src/services/usageQuota.service.js";
import { reserveRateLimitBucket } from "../src/services/rateLimit.service.js";
import { supportsTransactions } from "../src/config/database.js";

const uri = process.env.MONGODB_TEST_URI;

test("MongoDB enforces shared limits and supports transactions", { skip: !uri }, async () => {
  // Always use a fresh, randomly named database, even if the URI names one.
  const dbName = `meetmind_test_${crypto.randomUUID().replaceAll("-", "")}`;
  const oldLimit = process.env.DAILY_UPLOAD_LIMIT;
  process.env.DAILY_UPLOAD_LIMIT = "5";
  try {
    await mongoose.connect(uri, { dbName });
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    assert.equal(supportsTransactions(hello), true);
    await RateLimitBucket.createIndexes();
    const userId = new mongoose.Types.ObjectId();
    await User.collection.insertOne({ _id: userId, status: "active" });

    const quotas = await Promise.all(Array.from({ length: 20 }, () => reserveDailyUsage(userId, "uploads")));
    assert.equal(quotas.filter((result) => result.reserved).length, 5);

    const buckets = await Promise.all(Array.from({ length: 20 }, () =>
      reserveRateLimitBucket("integration", "same-client", 60_000, 5)));
    assert.equal(buckets.filter((bucket) => bucket.count <= 5).length, 5);
    assert.equal((await reserveRateLimitBucket("integration", "other-client", 60_000, 5)).count, 1);

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await User.collection.updateOne({ _id: userId }, { $set: { transactionChecked: true } }, { session });
      });
    } finally {
      await session.endSession();
    }
    assert.equal((await User.collection.findOne({ _id: userId })).transactionChecked, true);
  } finally {
    if (oldLimit === undefined) delete process.env.DAILY_UPLOAD_LIMIT;
    else process.env.DAILY_UPLOAD_LIMIT = oldLimit;
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  }
});
