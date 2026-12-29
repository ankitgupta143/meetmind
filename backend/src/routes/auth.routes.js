import { Router } from "express";

import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  forgotPasswordController,
  resetPasswordController,
  verifyEmailController,
  resendVerificationController,
  googleInitController,
  googleCallbackController,
  githubInitController,
  githubCallbackController,
  changePasswordController,
  getActiveSessionsController,
  revokeSessionController,
  revokeOtherSessionsController,
  setupTwoFactorController,
  verifyTwoFactorController,
  disableTwoFactorController,
  getTwoFactorStatusController,
  completeTwoFactorLoginController,
  completeOAuthTwoFactorController,
  regenerateBackupCodesController,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  changePasswordSchema,
  twoFactorVerifySchema,
  twoFactorDisableSchema,
  twoFactorLoginSchema,
} from "../validators/auth.validator.js";
import {
  authRateLimiter,
  forgotPasswordEmailLimiter,
  forgotPasswordIpLimiter,
  refreshRateLimiter,
  resetPasswordRateLimiter,
} from "../middlewares/rateLimit.middleware.js";

const router = Router();

router.post("/register", authRateLimiter, validate(registerSchema), registerController);
router.post("/login", authRateLimiter, validate(loginSchema), loginController);
router.post("/refresh", refreshRateLimiter, refreshController);
router.post("/logout", logoutController);
router.post(
  "/forgot-password",
  forgotPasswordIpLimiter,
  validate(forgotPasswordSchema),
  forgotPasswordEmailLimiter,
  forgotPasswordController,
);
router.post("/reset-password", resetPasswordRateLimiter, validate(resetPasswordSchema), resetPasswordController);
router.post("/verify-email", authRateLimiter, validate(verifyEmailSchema), verifyEmailController);
router.post("/resend-verification", authRateLimiter, validate(resendVerificationSchema), resendVerificationController);

// Authenticated Security Management
router.post(
  "/change-password",
  authenticate,
  authRateLimiter,
  validate(changePasswordSchema),
  changePasswordController
);
router.get("/sessions", authenticate, getActiveSessionsController);
router.delete("/sessions/:sessionId", authenticate, revokeSessionController);
router.delete("/sessions", authenticate, revokeOtherSessionsController);

// Two-Factor Authentication (2FA / TOTP)
router.get("/2fa/status", authenticate, getTwoFactorStatusController);
router.post("/2fa/setup", authenticate, authRateLimiter, setupTwoFactorController);
router.post(
  "/2fa/verify",
  authenticate,
  authRateLimiter,
  validate(twoFactorVerifySchema),
  verifyTwoFactorController
);
router.post(
  "/2fa/disable",
  authenticate,
  authRateLimiter,
  validate(twoFactorDisableSchema),
  disableTwoFactorController
);
router.post(
  "/2fa/backup-codes/regenerate",
  authenticate,
  authRateLimiter,
  validate(twoFactorVerifySchema),
  regenerateBackupCodesController
);
router.post(
  "/2fa/login",
  authRateLimiter,
  validate(twoFactorLoginSchema),
  completeTwoFactorLoginController
);
router.post("/2fa/oauth-login", authRateLimiter, validate(twoFactorVerifySchema), completeOAuthTwoFactorController);

// OAuth Routes (Google & GitHub)
router.get("/google", googleInitController);
router.get("/google/callback", googleCallbackController);
router.get("/github", githubInitController);
router.get("/github/callback", githubCallbackController);

export default router;
