import express from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import {
  getIntegrationsController,
  connectIntegrationController,
  disconnectIntegrationController,
  syncIntegrationController,
  updateIntegrationConfigController,
  postMeetingToSlackController,
} from "../controllers/integration.controller.js";

const router = express.Router();

function requireAvailableProvider(req, res, next) {
  if (req.params.provider.toLowerCase() === "slack") return next();
  return res.status(501).json({ success: false, message: "This integration is currently unavailable." });
}

router.get("/", authenticate, getIntegrationsController);
router.post("/google-meet/import", authenticate, (_req, res) =>
  res.status(501).json({ success: false, message: "Google Meet import is unavailable. Upload your recording to MeetMind." }));
router.post("/:provider/sync-tasks", authenticate, (_req, res) =>
  res.status(501).json({ success: false, message: "External task sync is unavailable. Copy the checklist or post the recap to Slack." }));
router.post("/slack/post-meeting", authenticate, postMeetingToSlackController);

router.patch("/:provider/config", authenticate, requireAvailableProvider, updateIntegrationConfigController);
router.post("/:provider/connect", authenticate, requireAvailableProvider, connectIntegrationController);
router.post("/:provider/disconnect", authenticate, disconnectIntegrationController);
router.post("/:provider/sync", authenticate, requireAvailableProvider, syncIntegrationController);


export default router;
