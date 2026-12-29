import { reserveRateLimitBucket } from "../services/rateLimit.service.js";

// Fixed-window limits use MongoDB in production and memory in development.
export function createRateLimiter({
  namespace,
  windowMs = 60_000,
  max = 60,
  message = "Too many requests. Please try again later.",
  keyGenerator = null,
  shared = process.env.NODE_ENV === "production",
} = {}) {
  if (!namespace) throw new Error("A rate limit namespace is required.");
  const hits = new Map();
  if (!shared) {
    const cleanup = setInterval(() => {
      const now = Date.now();
      for (const [key, bucket] of hits) if (bucket.expiresAt <= now) hits.delete(key);
    }, Math.min(windowMs, 60_000));
    cleanup.unref?.();
  }

  return async (req, res, next) => {
    const key = String(keyGenerator ? keyGenerator(req) : (req.ip || req.socket?.remoteAddress || "anonymous"));
    const now = Date.now();
    try {
      let bucket;
      if (shared) {
        bucket = await reserveRateLimitBucket(namespace, key, windowMs, max, new Date(now));
      } else {
        bucket = hits.get(key);
        if (!bucket || bucket.expiresAt <= now) {
          bucket = { count: 1, expiresAt: now + windowMs };
          hits.set(key, bucket);
        } else {
          bucket.count++;
        }
      }
      const reset = new Date(bucket.expiresAt).getTime();
      res.setHeader("X-RateLimit-Limit", max);
      res.setHeader("X-RateLimit-Remaining", Math.max(0, max - bucket.count));
      res.setHeader("X-RateLimit-Reset", Math.ceil(reset / 1000));
      if (bucket.count > max) {
        const retryAfterSeconds = Math.max(1, Math.ceil((reset - now) / 1000));
        res.setHeader("Retry-After", retryAfterSeconds);
        return res.status(429).json({
          success: false,
          message: typeof message === "function" ? message(retryAfterSeconds) : message,
          retryAfterSeconds,
        });
      }
      return next();
    } catch (error) {
      // Do not bypass the limit if the shared store is unavailable.
      return next(error);
    }
  };
}

function retryMessage(reason) {
  return (retryAfterSeconds) => {
    const minutes = Math.floor(retryAfterSeconds / 60);
    const seconds = retryAfterSeconds % 60;
    const duration = [
      minutes && `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
      seconds && `${seconds} ${seconds === 1 ? "second" : "seconds"}`,
    ].filter(Boolean).join(" and ");
    return `${reason} Try again in ${duration}.`;
  };
}

const recoveryWindowMs = 15 * 60 * 1000;
const forgotPasswordMessage = retryMessage("Too many password reset requests.");

export const forgotPasswordIpLimiter = createRateLimiter({
  namespace: "forgot-password-ip", windowMs: recoveryWindowMs, max: 10,
  message: forgotPasswordMessage,
});

export const forgotPasswordEmailLimiter = createRateLimiter({
  namespace: "forgot-password-email", windowMs: recoveryWindowMs, max: 3,
  message: forgotPasswordMessage,
  keyGenerator: (req) => req.body.email,
});

export const resetPasswordRateLimiter = createRateLimiter({
  namespace: "reset-password", windowMs: recoveryWindowMs, max: 15,
  message: retryMessage("Too many password reset attempts."),
});

export const authRateLimiter = createRateLimiter({
  namespace: "auth", windowMs: 15 * 60 * 1000, max: 15,
  message: retryMessage("Too many authentication attempts."),
});

export const aiRateLimiter = createRateLimiter({
  namespace: "ai", windowMs: 60_000, max: 30,
  message: "AI request rate limit reached. Please wait a moment before sending another prompt.",
  keyGenerator: (req) => req.user?.id || req.ip || "global-ai",
});

export const generalRateLimiter = createRateLimiter({
  namespace: "general", windowMs: 60_000, max: 200,
  message: "Too many requests to MeetMind API. Please slow down.",
});

export const refreshRateLimiter = createRateLimiter({
  namespace: "refresh", windowMs: 60_000, max: 120,
  message: "Too many session refresh requests. Please try again shortly.",
});
