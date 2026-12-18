import { reserveDailyUsage } from "../services/usageQuota.service.js";

export function dailyUsageQuota(kind) {
  return async (req, res, next) => {
    try {
      const { reserved, resetAt } = await reserveDailyUsage(req.user.id, kind);
      if (reserved) return next();
      res.setHeader("Retry-After", Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)));
      return res.status(429).json({ success: false, message: "Daily usage limit reached. Please try again tomorrow." });
    } catch (error) {
      next(error);
    }
  };
}
