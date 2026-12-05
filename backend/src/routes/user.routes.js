import { Router } from "express";

import {
  getCurrentUserController,
  getUserProfileOverviewController,
  removeAvatarController,
  updateCurrentUserController,
  updateSettingsController,
  uploadAvatarController,
  completeOnboardingController,
  deleteCurrentUserController,
} from "../controllers/user.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";

import { validate } from "../middlewares/validate.middleware.js";

import {
  updateProfileSchema,
  updateSettingsSchema,
  completeOnboardingSchema,
  deleteAccountSchema,
} from "../validators/user.validator.js";
import upload from "../middlewares/upload.js";

const router = Router();

router.get("/me", authenticate, getCurrentUserController);
router.get("/me/overview", authenticate, getUserProfileOverviewController);

router.patch(
  "/me",
  authenticate,
  validate(updateProfileSchema),
  updateCurrentUserController,
);

router.patch(
  "/me/settings",
  authenticate,
  validate(updateSettingsSchema),
  updateSettingsController,
);

router.post(
  "/me/onboarding",
  authenticate,
  validate(completeOnboardingSchema),
  completeOnboardingController
);

router.post("/me/avatar", authenticate, upload.single("avatar"), uploadAvatarController);
router.delete("/me/avatar", authenticate, removeAvatarController);
router.delete(
  "/me",
  authenticate,
  validate(deleteAccountSchema),
  deleteCurrentUserController
);

export default router;
