import "dotenv/config";
import { once } from "node:events";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { validateEnvironment } from "./config/environment.js";
import RateLimitBucket from "./models/RateLimitBucket.js";
import { startMeetingDeletionWorker } from "./services/meetingDeletion.service.js";
import { startMeetingWorker } from "./services/meetingProcessing.service.js";

async function startServer() {
  try {
    validateEnvironment();
  } catch (error) {
    console.error(`Configuration error: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  await connectDatabase();
  if (process.env.NODE_ENV === "production") await RateLimitBucket.createIndexes();
  const server = app.listen(Number(process.env.PORT) || 5000);
  await once(server, "listening");
  const stopWorkers = [startMeetingWorker(), startMeetingDeletionWorker()];
  console.log("MeetMind API is listening.");

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    app.locals.shuttingDown = true;
    const deadline = setTimeout(() => {
      console.error("Shutdown deadline reached; unfinished jobs will recover through their leases.");
      server.closeAllConnections?.();
      process.exit(1);
    }, 30_000);
    try {
      await Promise.all([
        new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
        ...stopWorkers.map((stop) => stop()),
      ]);
      await mongoose.disconnect();
      clearTimeout(deadline);
    } catch {
      console.error("Graceful shutdown failed.");
      process.exitCode = 1;
    }
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

startServer().catch(async (error) => {
  // Startup errors can contain connection strings, so avoid logging them verbatim.
  console.error(error.code === "MONGO_TRANSACTIONS_REQUIRED"
    ? "Production MongoDB must be a transaction-capable replica set or sharded cluster."
    : "MeetMind startup failed. Check database connectivity and index permissions.");
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
