import mongoose from "mongoose";
import GlobalConversation from "../models/GlobalConversation.js";
import Meeting from "../models/Meeting.js";
import { askGlobalAssistant, askGlobalAssistantStream } from "./globalAssistant.service.js";

const MAX_TITLE_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 2000;
export const REDACTED_MEETING_ANSWER =
  "[Response removed because a referenced meeting was deleted.]";

async function buildAssistantMessage({ userId, content, sources = [], contextMeetingIds = [] }) {
  const safeSources = Array.isArray(sources) ? sources : [];
  const safeContextIds = Array.isArray(contextMeetingIds) ? contextMeetingIds : [];
  const allReferencedIds = [
    ...new Set(
      [...safeSources.map((s) => s?.meetingId), ...safeContextIds]
        .map((id) => (id ? String(id) : null))
        .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
    ),
  ];

  if (allReferencedIds.length === 0) {
    return {
      assistantMessage: {
        role: "assistant",
        content,
        sources: safeSources,
        createdAt: new Date(),
      },
      allReferencedIds: [],
    };
  }

  const activeMeetings = await Meeting.find({
    _id: { $in: allReferencedIds },
    ownerId: userId,
    status: { $ne: "deleted" },
  })
    .select("_id")
    .lean();

  const activeSet = new Set(activeMeetings.map((m) => String(m._id)));
  const deletedDuringAnswer = allReferencedIds.some((id) => !activeSet.has(id));
  const retainedSources = safeSources.filter(
    (src) => src?.meetingId && activeSet.has(String(src.meetingId))
  );
  const retainedContextIds = safeContextIds.filter(
    (id) => id && activeSet.has(String(id))
  );

  return {
    assistantMessage: {
      role: "assistant",
      content: deletedDuringAnswer ? REDACTED_MEETING_ANSWER : content,
      sources: retainedSources,
      ...(retainedContextIds.length > 0 ? { contextMeetingIds: retainedContextIds } : {}),
      createdAt: new Date(),
    },
    allReferencedIds,
  };
}

async function persistAssistantMessage({
  conversation,
  userId,
  trimmedMessage,
  existingUserMessages,
  content,
  sources,
  contextMeetingIds,
}) {
  const { assistantMessage, allReferencedIds } = await buildAssistantMessage({
    userId,
    content,
    sources,
    contextMeetingIds,
  });

  const shouldRename =
    existingUserMessages === 0 &&
    (!conversation.title || conversation.title === "New conversation");
  const nextTitle = shouldRename
    ? trimmedMessage.length > 40
      ? `${trimmedMessage.slice(0, 37)}...`
      : trimmedMessage
    : conversation.title;
  const now = new Date();

  const updatedConversation = await GlobalConversation.findOneAndUpdate(
    { _id: conversation._id, ownerId: userId },
    {
      $push: { messages: assistantMessage },
      $set: {
        lastMessageAt: now,
        ...(shouldRename ? { title: nextTitle } : {}),
      },
    },
    { returnDocument: "after" }
  );

  const savedDoc = updatedConversation || conversation;
  let savedAssistantMessage = savedDoc.messages[savedDoc.messages.length - 1] || assistantMessage;

  if (allReferencedIds.length > 0) {
    const stillActive = await Meeting.find({
      _id: { $in: allReferencedIds },
      ownerId: userId,
      status: { $ne: "deleted" },
    })
      .select("_id")
      .lean();
    const stillActiveSet = new Set(stillActive.map((m) => String(m._id)));
    const disappearedIds = allReferencedIds.filter((id) => !stillActiveSet.has(id));

    if (disappearedIds.length > 0) {
      await scrubMeetingsFromConversations({
        ownerId: userId,
        meetingIds: disappearedIds,
      });
      savedAssistantMessage = {
        ...(savedAssistantMessage.toObject ? savedAssistantMessage.toObject() : savedAssistantMessage),
        content: REDACTED_MEETING_ANSWER,
        sources: (savedAssistantMessage.sources || []).filter(
          (src) => src?.meetingId && stillActiveSet.has(String(src.meetingId))
        ),
        ...(Array.isArray(savedAssistantMessage.contextMeetingIds)
          ? {
              contextMeetingIds: savedAssistantMessage.contextMeetingIds.filter(
                (id) => id && stillActiveSet.has(String(id))
              ),
            }
          : {}),
      };
    }
  }

  return {
    savedAssistantMessage,
    conversationMeta: {
      _id: savedDoc._id,
      title: savedDoc.title || nextTitle,
      lastMessageAt: savedDoc.lastMessageAt || now,
      updatedAt: savedDoc.updatedAt || now,
    },
  };
}

/**
 * Validates that an ID is a valid MongoDB ObjectId.
 */
function validateObjectId(id, fieldName = "ID") {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error(`Invalid ${fieldName}.`);
    error.code = "INVALID_CONVERSATION_ID";
    throw error;
  }
}

/**
 * Create a new conversation document for the authenticated user.
 */
export async function createConversation({ userId, title }) {
  let conversationTitle = "New conversation";

  if (typeof title === "string" && title.trim()) {
    conversationTitle = title.trim();
    if (conversationTitle.length > MAX_TITLE_LENGTH) {
      const error = new Error(
        `Conversation title cannot exceed ${MAX_TITLE_LENGTH} characters.`
      );
      error.code = "TITLE_TOO_LONG";
      throw error;
    }
  }

  const conversation = await GlobalConversation.create({
    ownerId: userId,
    title: conversationTitle,
    messages: [],
    lastMessageAt: new Date(),
  });

  return {
    _id: conversation._id,
    title: conversation.title,
    messages: conversation.messages,
    lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}

/**
 * Retrieve paginated conversations for the authenticated user (sidebar-safe).
 * Excludes full message bodies to keep the response lightweight.
 */
export async function getConversations({ userId, page = 1, limit = 20 }) {
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const ownerObjectId = new mongoose.Types.ObjectId(userId);

  const [conversations, total] = await Promise.all([
    GlobalConversation.aggregate([
      { $match: { ownerId: ownerObjectId } },
      { $sort: { lastMessageAt: -1 } },
      { $skip: skip },
      { $limit: parsedLimit },
      {
        $project: {
          _id: 1,
          title: 1,
          lastMessageAt: 1,
          createdAt: 1,
          updatedAt: 1,
          messageCount: { $size: "$messages" },
        },
      },
    ]),
    GlobalConversation.countDocuments({ ownerId: userId }),
  ]);

  return {
    conversations,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(total / parsedLimit) || 1,
    },
  };
}

/**
 * Retrieve an individual conversation with full message history.
 */
export async function getConversationById({ userId, conversationId }) {
  validateObjectId(conversationId, "conversation ID");

  const conversation = await GlobalConversation.findOne({
    _id: conversationId,
    ownerId: userId,
  }).lean();

  if (!conversation) {
    const error = new Error(
      "Conversation not found or you do not have permission to access it."
    );
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  const citedIds = [
    ...new Set(
      (conversation.messages || [])
        .flatMap((m) => [
          ...(m.sources || []).map((s) => s?.meetingId),
          ...(m.contextMeetingIds || []),
        ])
        .map((id) => (id ? String(id) : null))
        .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
    ),
  ];

  if (citedIds.length > 0) {
    const activeMeetings = await Meeting.find({
      _id: { $in: citedIds },
      ownerId: userId,
      status: { $ne: "deleted" },
    })
      .select("_id")
      .lean();
    const activeSet = new Set(activeMeetings.map((m) => String(m._id)));
    conversation.messages = (conversation.messages || []).map((msg) => {
      const hasSources = Array.isArray(msg.sources) && msg.sources.length > 0;
      const hasContextIds =
        Array.isArray(msg.contextMeetingIds) && msg.contextMeetingIds.length > 0;
      if (!hasSources && !hasContextIds) return msg;

      const retainedSources = hasSources
        ? msg.sources.filter(
            (src) => src?.meetingId && activeSet.has(String(src.meetingId))
          )
        : msg.sources;
      const retainedContextIds = hasContextIds
        ? msg.contextMeetingIds.filter(
            (id) => id && activeSet.has(String(id))
          )
        : msg.contextMeetingIds;

      const removedSource = hasSources && retainedSources.length < msg.sources.length;
      const removedContext =
        hasContextIds && retainedContextIds.length < msg.contextMeetingIds.length;
      const removedAny = removedSource || removedContext;

      return {
        ...msg,
        ...(removedAny ? { content: REDACTED_MEETING_ANSWER } : {}),
        ...(hasSources ? { sources: retainedSources } : {}),
        ...(hasContextIds ? { contextMeetingIds: retainedContextIds } : {}),
      };
    });
  }

  return conversation;
}

/**
 * Send a message within a conversation (Synchronous fallback):
 * 1. Validates ownership and input.
 * 2. Persists the user message immediately so it's not lost.
 * 3. Calls askGlobalAssistant() to generate an AI answer.
 * 4. Appends assistant response, updates title if first message, and updates lastMessageAt.
 */
export async function sendConversationMessage({
  userId,
  conversationId,
  message,
  scope = "all",
}) {
  validateObjectId(conversationId, "conversation ID");

  if (typeof message !== "string" || !message.trim()) {
    const error = new Error("Message is required.");
    error.code = "MESSAGE_REQUIRED";
    throw error;
  }

  const trimmedMessage = message.trim();
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    const error = new Error(
      `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
    );
    error.code = "MESSAGE_TOO_LONG";
    throw error;
  }

  const conversation = await GlobalConversation.findOne({
    _id: conversationId,
    ownerId: userId,
  });

  if (!conversation) {
    const error = new Error(
      "Conversation not found or you do not have permission to access it."
    );
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  // Count existing user messages to know if we should update conversation title
  const existingUserMessages = conversation.messages.filter(
    (msg) => msg.role === "user"
  ).length;

  // 1. Persist user message first (so it's preserved if AI generation fails)
  const userMessage = {
    role: "user",
    content: trimmedMessage,
    createdAt: new Date(),
  };

  conversation.messages.push(userMessage);
  conversation.lastMessageAt = new Date();
  await conversation.save();

  const savedUserMessage =
    conversation.messages[conversation.messages.length - 1];

  // 2. Call existing AI assistant service
  let aiResult;
  try {
    aiResult = await askGlobalAssistant({
      userId,
      message: trimmedMessage,
      scope,
    });
  } catch (aiError) {
    // AI failed; the user message is safely persisted in DB.
    // Propagate error to controller so client can show retry state.
    const error = new Error(
      aiError.message || "Failed to generate AI response. Please try again."
    );
    error.code = aiError.code || "AI_SERVICE_ERROR";
    error.savedUserMessage = savedUserMessage;
    throw error;
  }

  // 3. Save assistant message and update title if this was the first user message
  const fallbackMessage =
    "I reviewed your workspace meetings, but was unable to find specific details to answer this query. Try rephrasing or asking about a specific meeting topic.";
  const rawAnswer = (aiResult?.message || "").trim();
  const finalContent = rawAnswer || fallbackMessage;

  const { savedAssistantMessage, conversationMeta } = await persistAssistantMessage({
    conversation,
    userId,
    trimmedMessage,
    existingUserMessages,
    content: finalContent,
    sources: aiResult.sources || [],
    contextMeetingIds: aiResult?.context?.meetingIds || [],
  });

  return {
    userMessage: savedUserMessage,
    assistantMessage: savedAssistantMessage,
    conversation: conversationMeta,
  };
}

/**
 * Stream a message within a conversation via Server-Sent Events (SSE)
 */
export async function streamConversationMessage({
  userId,
  conversationId,
  message,
  scope = "all",
  req,
  res,
}) {
  validateObjectId(conversationId, "conversation ID");

  if (typeof message !== "string" || !message.trim()) {
    const error = new Error("Message is required.");
    error.code = "MESSAGE_REQUIRED";
    throw error;
  }

  const trimmedMessage = message.trim();
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    const error = new Error(
      `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
    );
    error.code = "MESSAGE_TOO_LONG";
    throw error;
  }

  const conversation = await GlobalConversation.findOne({
    _id: conversationId,
    ownerId: userId,
  });

  if (!conversation) {
    const error = new Error(
      "Conversation not found or you do not have permission to access it."
    );
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  // Count existing user messages to know if we should update conversation title
  const existingUserMessages = conversation.messages.filter(
    (msg) => msg.role === "user"
  ).length;

  // 1. Persist user message first
  const userMessage = {
    role: "user",
    content: trimmedMessage,
    createdAt: new Date(),
  };

  conversation.messages.push(userMessage);
  conversation.lastMessageAt = new Date();
  await conversation.save();

  const savedUserMessage =
    conversation.messages[conversation.messages.length - 1];

  // 2. Set up SSE stream headers
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  // Emit metadata immediately so client knows user message was saved
  sendEvent("metadata", {
    conversationId: conversation._id,
    userMessage: savedUserMessage,
    title: conversation.title,
  });

  // Client abort detection
  const isAbortedRef = { current: false };
  req.on("close", () => {
    isAbortedRef.current = true;
  });

  try {
    let accumulatedText = "";

    const aiResult = await askGlobalAssistantStream({
      userId,
      message: trimmedMessage,
      scope,
      isAbortedRef,
      onToken: ({ delta, accumulated }) => {
        accumulatedText = accumulated;
        sendEvent("token", { delta, text: accumulated });
      },
    });

    // Emit verified source references
    sendEvent("sources", {
      sources: aiResult.sources || [],
    });

    // 3. Persist assistant message in MongoDB
    const fallbackMessage =
      "I reviewed your workspace meetings, but was unable to find specific details to answer this query. Try rephrasing or asking about a specific meeting topic.";
    const rawAnswer = (aiResult?.message || accumulatedText || "").trim();
    const finalContent = rawAnswer || fallbackMessage;

    const { savedAssistantMessage, conversationMeta } = await persistAssistantMessage({
      conversation,
      userId,
      trimmedMessage,
      existingUserMessages,
      content: finalContent,
      sources: aiResult.sources || [],
      contextMeetingIds: aiResult?.context?.meetingIds || [],
    });

    sendEvent("done", {
      assistantMessage: savedAssistantMessage,
      conversation: conversationMeta,
    });

    res.end();
  } catch (error) {
    console.error("[Stream Conversation] Error during streaming:", error);

    if (res.headersSent) {
      const userFriendlyMessage =
        error.code === "AI_SERVICE_ERROR" && error.message
          ? error.message
          : "Unable to complete AI assistant response. Please try again.";
      sendEvent("error", {
        message: userFriendlyMessage,
      });
      res.end();
    } else {
      throw error;
    }
  }
}

/**
 * Delete a conversation owned by the authenticated user.
 */
export async function deleteConversation({ userId, conversationId }) {
  validateObjectId(conversationId, "conversation ID");

  const deleted = await GlobalConversation.findOneAndDelete({
    _id: conversationId,
    ownerId: userId,
  });

  if (!deleted) {
    const error = new Error(
      "Conversation not found or you do not have permission to delete it."
    );
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  return {
    success: true,
    message: "Conversation deleted successfully.",
  };
}

/**
 * Update the title of a conversation owned by the authenticated user.
 */
export async function updateConversationTitle({ userId, conversationId, title }) {
  validateObjectId(conversationId, "conversation ID");

  if (typeof title !== "string" || !title.trim()) {
    const error = new Error("Conversation title is required.");
    error.code = "TITLE_REQUIRED";
    throw error;
  }

  const cleanTitle = title.trim();
  if (cleanTitle.length > MAX_TITLE_LENGTH) {
    const error = new Error(
      `Conversation title cannot exceed ${MAX_TITLE_LENGTH} characters.`
    );
    error.code = "TITLE_TOO_LONG";
    throw error;
  }

  const conversation = await GlobalConversation.findOneAndUpdate(
    { _id: conversationId, ownerId: userId },
    { title: cleanTitle },
    { returnDocument: "after" }
  ).select("_id title lastMessageAt updatedAt");

  if (!conversation) {
    const error = new Error(
      "Conversation not found or you do not have permission to update it."
    );
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  return conversation;
}

/**
 * Remove source citations and excerpts referencing deleted meetings from
 * GlobalConversation message history so deleted meeting content does not linger.
 */
export async function scrubMeetingsFromConversations({ ownerId, meetingIds }) {
  const rawList = Array.isArray(meetingIds) ? meetingIds : [meetingIds];
  const validIds = rawList
    .filter((id) => id && mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  if (validIds.length === 0) {
    return { modifiedCount: 0 };
  }

  const matchCondition = {
    $or: [
      { "messages.sources.meetingId": { $in: validIds } },
      { "messages.contextMeetingIds": { $in: validIds } },
    ],
  };
  const filter =
    ownerId && mongoose.Types.ObjectId.isValid(ownerId)
      ? { ownerId: new mongoose.Types.ObjectId(ownerId), ...matchCondition }
      : matchCondition;

  // Single atomic aggregation-pipeline update so answer redaction and reference removal
  // always happen together with no window where IDs are pulled while unredacted text remains.
  const result = await GlobalConversation.updateMany(
    filter,
    [
      {
        $set: {
          messages: {
            $map: {
              input: "$messages",
              as: "msg",
              in: {
                $let: {
                  vars: {
                    hasDeletedSource: {
                      $gt: [
                        {
                          $size: {
                            $filter: {
                              input: { $ifNull: ["$$msg.sources", []] },
                              as: "src",
                              cond: { $in: ["$$src.meetingId", validIds] },
                            },
                          },
                        },
                        0,
                      ],
                    },
                    hasDeletedContext: {
                      $gt: [
                        {
                          $size: {
                            $filter: {
                              input: { $ifNull: ["$$msg.contextMeetingIds", []] },
                              as: "cid",
                              cond: { $in: ["$$cid", validIds] },
                            },
                          },
                        },
                        0,
                      ],
                    },
                  },
                  in: {
                    $cond: [
                      { $or: ["$$hasDeletedSource", "$$hasDeletedContext"] },
                      {
                        $mergeObjects: [
                          "$$msg",
                          {
                            content: REDACTED_MEETING_ANSWER,
                            sources: {
                              $filter: {
                                input: { $ifNull: ["$$msg.sources", []] },
                                as: "src",
                                cond: { $not: [{ $in: ["$$src.meetingId", validIds] }] },
                              },
                            },
                            contextMeetingIds: {
                              $filter: {
                                input: { $ifNull: ["$$msg.contextMeetingIds", []] },
                                as: "cid",
                                cond: { $not: [{ $in: ["$$cid", validIds] }] },
                              },
                            },
                          },
                        ],
                      },
                      "$$msg",
                    ],
                  },
                },
              },
            },
          },
        },
      },
    ],
    { updatePipeline: true }
  );

  return { modifiedCount: result?.modifiedCount ?? 0 };
}
