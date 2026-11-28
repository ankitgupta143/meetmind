import Integration from "../models/Integration.js";
import Meeting from "../models/Meeting.js";
import MeetingInsights from "../models/MeetingInsights.js";

/**
 * Validates that a webhook URL is a valid, secure Slack incoming webhook URL.
 * Protects against Server-Side Request Forgery (SSRF) to internal/cloud metadata networks.
 */
export function validateSlackWebhookUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.origin === "https://hooks.slack.com" &&
      !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
      /^\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

function integrationForClient(integration) {
  if (integration.provider !== "slack") return integration;
  const { webhookUrl, ...config } = integration.config || {};
  return {
    ...integration,
    config: { ...config, webhookConfigured: validateSlackWebhookUrl(webhookUrl) },
  };
}

/**
 * Get all connected integrations for a user
 */
export async function getUserIntegrations(userId) {
  if (!userId) {
    const error = new Error("User ID is required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const integrations = await Integration.find({
    userId,
    status: "connected",
  }).lean();

  return integrations.map(integrationForClient);
}

/**
 * Connect or update an integration for a user
 */
export async function connectUserIntegration({
  userId,
  provider,
  name,
  config = {},
  metadata = {},
}) {
  if (!userId || !provider) {
    const error = new Error("User ID and provider are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const normalizedProvider = provider.trim().toLowerCase();

  if (normalizedProvider === "slack" && !validateSlackWebhookUrl(config?.webhookUrl)) {
    const error = new Error("Enter a valid Slack incoming webhook URL.");
    error.code = "INVALID_WEBHOOK_URL";
    throw error;
  }

  const integration = await Integration.findOneAndUpdate(
    {
      userId,
      provider: normalizedProvider,
    },
    {
      $set: {
        name: name || normalizedProvider,
        status: "connected",
        connectedAt: new Date(),
        lastSyncAt: normalizedProvider === "slack" ? null : new Date(),
        config: {
          autoSync: config.autoSync !== false,
          autoExport: Boolean(config.autoExport),
          channel: config.channel || "#general",
          webhookUrl: config.webhookUrl || "",
          ...(typeof config === "object" ? config : {}),
        },
        metadata: typeof metadata === "object" ? metadata : {},
      },
    },
    {
      returnDocument: "after",
      upsert: true,
      setDefaultsOnInsert: true,
    }
  ).lean();

  return integrationForClient(integration);
}

/**
 * Disconnect an integration for a user
 */
export async function disconnectUserIntegration({ userId, provider }) {
  if (!userId || !provider) {
    const error = new Error("User ID and provider are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const normalizedProvider = provider.trim().toLowerCase();

  const result = await Integration.findOneAndDelete({
    userId,
    provider: normalizedProvider,
  }).lean();

  return {
    success: true,
    provider: normalizedProvider,
    disconnected: Boolean(result),
  };
}

/**
 * Trigger sync for a connected integration
 */
export async function syncUserIntegration({ userId, provider }) {
  if (!userId || !provider) {
    const error = new Error("User ID and provider are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const normalizedProvider = provider.trim().toLowerCase();

  if (normalizedProvider === "slack") {
    throw Object.assign(new Error("Post a meeting recap to send data to Slack."), {
      code: "SLACK_NOT_CONFIGURED",
    });
  }

  const integration = await Integration.findOneAndUpdate(
    {
      userId,
      provider: normalizedProvider,
      status: "connected",
    },
    {
      $set: {
        lastSyncAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    }
  ).lean();

  if (!integration) {
    const error = new Error(`Integration '${provider}' is not connected.`);
    error.code = "NOT_CONNECTED";
    throw error;
  }

  return {
    success: true,
    provider: normalizedProvider,
    lastSyncAt: integration.lastSyncAt,
    message: `${integration.name || provider} synchronized successfully.`,
  };
}

/**
 * Update integration settings / config (e.g. Slack webhook URL, channel)
 */
export async function updateIntegrationConfig({ userId, provider, config = {} }) {
  if (!userId || !provider) {
    const error = new Error("User ID and provider are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  const normalizedProvider = provider.trim().toLowerCase();

  if (normalizedProvider === "slack" && !validateSlackWebhookUrl(config?.webhookUrl)) {
    const error = new Error("Enter a valid Slack incoming webhook URL.");
    error.code = "INVALID_WEBHOOK_URL";
    throw error;
  }

  const integration = await Integration.findOneAndUpdate(
    { userId, provider: normalizedProvider },
    {
      $set: {
        config: config,
        ...(normalizedProvider === "slack" ? {} : { lastSyncAt: new Date() }),
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!integration) {
    const error = new Error(`Integration '${provider}' not found. Please connect it first.`);
    error.code = "NOT_FOUND";
    throw error;
  }

  return integrationForClient(integration);
}

/**
 * Post Meeting Intelligence Summary directly to Slack
 */
export async function postMeetingToSlack({
  userId,
  meetingId,
  customNote = "",
}) {
  if (!userId || !meetingId) {
    const error = new Error("User ID and Meeting ID are required.");
    error.code = "PARAMS_REQUIRED";
    throw error;
  }

  // 1. Check if Slack is connected
  const slackIntegration = await Integration.findOne({
    userId,
    provider: "slack",
    status: "connected",
  }).lean();

  if (!slackIntegration) {
    const error = new Error(
      "Slack is not connected. Please connect Slack in your Integrations tab first."
    );
    error.code = "SLACK_NOT_CONNECTED";
    throw error;
  }

  const webhookUrl = slackIntegration.config?.webhookUrl;
  if (!validateSlackWebhookUrl(webhookUrl)) {
    throw Object.assign(new Error("Set up a valid Slack webhook in Integrations first."), {
      code: "SLACK_NOT_CONFIGURED",
    });
  }

  // 2. Fetch meeting and insights
  const meeting = await Meeting.findOne({
    _id: meetingId,
    ownerId: userId,
    status: { $ne: "deleted" },
  }).lean();
  if (!meeting) {
    const error = new Error("Meeting not found.");
    error.code = "MEETING_NOT_FOUND";
    throw error;
  }

  const insights = (await MeetingInsights.findOne({ meetingId: meeting._id }).lean()) || {};

  // 3. Format Slack message

  const summaryText = insights.summary?.overview || "No summary overview available.";
  const actionItemsText =
    (insights.actionItems || [])
      .map((item, idx) => {
        const statusIcon = item.status === "completed" ? "✅" : "⏳";
        const assignee = item.assignee ? `*@${item.assignee}*` : "_Unassigned_";
        return `${idx + 1}. ${statusIcon} *${item.title}* (${assignee}, Priority: ${
          item.priority || "medium"
        })`;
      })
      .join("\n") || "No action items recorded.";

  const decisionsText =
    (insights.decisions || [])
      .map(
        (d, idx) =>
          `${idx + 1}. *${d.title}*${d.rationale ? ` — _${d.rationale}_` : ""}`
      )
      .join("\n") || "No key decisions recorded.";

  let formattedDate = "Recent";
  try {
    formattedDate = new Date(meeting.meetingDate || meeting.createdAt).toLocaleDateString(
      "en-US",
      {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  } catch (_) {}

  const slackBlocks = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: `🎙️ MeetMind Executive Report: ${meeting.title}`,
        emoji: true,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `*Date:* ${formattedDate}  |  *Source:* ${meeting.source || "MeetMind"}`,
        },
      ],
    },
  ];

  if (customNote) {
    slackBlocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Note from Host:* ${customNote}`,
      },
    });
  }

  slackBlocks.push(
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📋 Executive Summary*\n${summaryText}`,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*✅ Action Items & Deliverables*\n${actionItemsText}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*🎯 Key Strategic Decisions*\n${decisionsText}`,
      },
    },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: `_Generated automatically by MeetMind AI Intelligence • Confidential_`,
        },
      ],
    }
  );

  const payload = {
    blocks: slackBlocks,
    text: `Meeting Summary for ${meeting.title}`,
  };

  let response;
  let acknowledgment;
  try {
    response = await fetch(webhookUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) acknowledgment = (await response.text()).trim();
  } catch {
    throw Object.assign(
      new Error("Slack delivery couldn’t be confirmed. Check Slack before retrying."),
      { code: "SLACK_DELIVERY_UNCONFIRMED" },
    );
  }

  if (!response.ok || acknowledgment !== "ok") {
    throw Object.assign(
      new Error("Slack did not accept the message. Check your webhook in Integrations and try again."),
      { code: "SLACK_DELIVERY_REJECTED" },
    );
  }

  // Slack has accepted the message. A timestamp write failure must not prompt a duplicate post.
  try {
    await Integration.updateOne(
      { _id: slackIntegration._id, status: "connected", "config.webhookUrl": webhookUrl },
      { $max: { lastSyncAt: new Date() } },
    );
  } catch {
    console.warn("Could not update the Slack delivery timestamp.");
  }

  return { success: true, realDispatch: true, message: "Meeting summary posted to Slack." };
}
