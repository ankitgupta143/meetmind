import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { parseTrustProxy } from "./config/environment.js";

const app = express();

app.set("trust proxy", parseTrustProxy(process.env.TRUST_PROXY));

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import meetingRoutes from "./routes/meeting.routes.js";
import globalAssistantRoutes from "./routes/globalAssistant.routes.js";
import searchRoutes from "./routes/search.routes.js";
import workspaceRoutes from "./routes/workspace.routes.js";
import integrationRoutes from "./routes/integration.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { generalRateLimiter } from "./middlewares/rateLimit.middleware.js";

const isDevelopment = process.env.NODE_ENV === "development";

const allowedOrigins = [
  process.env.FRONTEND_URL?.replace(/\/$/, ""),
].filter(Boolean);

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like Postman or curl)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        (isDevelopment &&
          (/^http:\/\/localhost:\d+$/.test(origin) ||
            /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)))
      ) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy violation: Origin not allowed"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1 && !app.locals.shuttingDown;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? "ok" : "degraded",
    database: dbReady ? "connected" : "disconnected",
    message: dbReady ? "MeetMind API is running" : "MeetMind API database is unavailable",
  });
});

app.use("/api/v1", generalRateLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/meetings", meetingRoutes);
app.use("/api/v1/global-assistant", globalAssistantRoutes);
app.use("/api/v1/search", searchRoutes);
app.use("/api/v1/workspace", workspaceRoutes);
app.use("/api/v1/integrations", integrationRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use(errorHandler);

export default app;
