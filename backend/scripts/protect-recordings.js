import "dotenv/config";
import mongoose from "mongoose";
import Meeting from "../src/models/Meeting.js";
import { protectRecording } from "../src/services/recording.service.js";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI);

let protectedCount = 0;
let failed = 0;
try {
  await Meeting.updateMany(
    { status: "deleted", deletionRetryAt: { $exists: false } },
    { $set: { deletionRetryAt: new Date(), deletionAttempts: 0 } },
  );
  const legacy = Meeting.find({
    status: { $ne: "deleted" },
    "recording.publicId": { $type: "string", $ne: "" },
    "recording.deliveryType": { $ne: "authenticated" },
  }).select("+recording.url").lean().cursor();
  for await (const meeting of legacy) {
    try {
      await protectRecording(meeting);
      protectedCount += 1;
    } catch {
      failed += 1;
      console.error(`Could not protect recording for meeting ${meeting._id}.`);
    }
  }
} finally {
  await mongoose.disconnect();
}
console.log(`Protected recordings: ${protectedCount}; failed: ${failed}.`);
if (failed) process.exitCode = 1;
