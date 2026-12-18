import User from "../models/User.js";
import Meeting from "../models/Meeting.js";
import GlobalConversation from "../models/GlobalConversation.js";
import Integration from "../models/Integration.js";
import MeetingInsights from "../models/MeetingInsights.js";
import Notification from "../models/Notification.js";
import Session from "../models/Session.js";
import Transcript from "../models/Transcript.js";
import { deleteFromCloudinary } from "./cloudinary.service.js";
import { verifyPassword } from "./password.service.js";

export async function getCurrentUser(userId) {
  const user = await User.findById(userId)
    .lean();

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";

    throw error;
  }

  if (user.status === "deleted") {
    const error = new Error(
      "User account no longer exists."
    );

    error.code = "USER_DELETED";

    throw error;
  }

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    authProvider: user.authProvider,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompleted: user.onboardingCompleted,
    onboarding: user.onboarding || null,
    role: user.role,
    status: user.status,
    profile: user.profile,
    avatar: user.avatar,
    settings: user.settings,
    twoFactor: {
      enabled: !!user.twoFactor?.enabled,
      enabledAt: user.twoFactor?.enabledAt || null,
    },
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function updateCurrentUser(
  userId,
  updates
) {
  const setOperations = {};

  if (updates.firstName !== undefined) {
    setOperations.firstName =
      updates.firstName;
  }

  if (updates.lastName !== undefined) {
    setOperations.lastName =
      updates.lastName;
  }

  if (updates.phone !== undefined) {
    setOperations["profile.phone"] =
      updates.phone;
  }

  if (updates.company !== undefined) {
    setOperations["profile.company"] =
      updates.company;
  }

  if (updates.jobTitle !== undefined) {
    setOperations["profile.jobTitle"] =
      updates.jobTitle;
  }

  if (updates.country !== undefined) {
    setOperations["profile.country"] =
      updates.country;
  }

  if(updates.avatar !== undefined){
    setOperations.avatar = {
      url: updates.avatar.url ?? null,
      publicId: updates.avatar.publicId ?? null,
    }
  }

  if (updates.timezone !== undefined) {
    setOperations[
      "settings.localization.timezone"
    ] = updates.timezone;
  }

  if (updates.language !== undefined) {
    setOperations[
      "settings.localization.language"
    ] = updates.language;
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: setOperations,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";

    throw error;
  }

  if (user.status === "deleted") {
    const error = new Error(
      "User account no longer exists."
    );

    error.code = "USER_DELETED";

    throw error;
  }

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    authProvider: user.authProvider,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompleted: user.onboardingCompleted,
    onboarding: user.onboarding || null,
    role: user.role,
    status: user.status,
    profile: user.profile,
    avatar: user.avatar,
    settings: user.settings,
    twoFactor: {
      enabled: !!user.twoFactor?.enabled,
      enabledAt: user.twoFactor?.enabledAt || null,
    },
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Update user settings using granular dot-notation to avoid wiping unmentioned fields.
 */
export async function updateUserSettings(userId, settingsUpdates) {
  const setOperations = {};

  function flatten(obj, currentPath) {
    for (const [key, val] of Object.entries(obj)) {
      if (val !== undefined) {
        const nextPath = currentPath ? `${currentPath}.${key}` : key;
        if (typeof val === "object" && val !== null && !Array.isArray(val)) {
          flatten(val, nextPath);
        } else {
          setOperations[nextPath] = val;
        }
      }
    }
  }

  flatten(settingsUpdates, "settings");

  if (Object.keys(setOperations).length === 0) {
    return getCurrentUser(userId);
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: setOperations,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).lean();

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    throw error;
  }

  if (user.status === "deleted") {
    const error = new Error("User account no longer exists.");
    error.code = "USER_DELETED";
    throw error;
  }

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    authProvider: user.authProvider,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompleted: user.onboardingCompleted,
    onboarding: user.onboarding || null,
    role: user.role,
    status: user.status,
    profile: user.profile,
    avatar: user.avatar,
    settings: user.settings,
    twoFactor: {
      enabled: !!user.twoFactor?.enabled,
      enabledAt: user.twoFactor?.enabledAt || null,
    },
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Complete onboarding flow for user
 */
export async function completeUserOnboarding(
  userId,
  { role, platform, connectedApps, preferredIntegrations } = {}
) {
  const user = await User.findById(userId);

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  if (user.status === "deleted") {
    const error = new Error("User account no longer exists.");
    error.code = "USER_DELETED";
    error.status = 410;
    throw error;
  }

  // Map role to standard job title if not already populated
  const roleTitleMap = {
    developer: "Software Engineer",
    manager: "Engineering / Product Manager",
    founder: "Founder / Executive",
    student: "Student / Researcher",
  };

  const normalizedRole = typeof role === "string" ? role.trim().toLowerCase() : "";
  if (normalizedRole && (!user.profile?.jobTitle || user.profile.jobTitle === "User")) {
    if (!user.profile) user.profile = {};
    user.profile.jobTitle = roleTitleMap[normalizedRole] || role.trim();
  }

  // Update onboarding state
  if (!user.onboarding) {
    user.onboarding = {};
  }
  if (normalizedRole) user.onboarding.role = normalizedRole;
  if (typeof platform === "string" && platform.trim()) {
    user.onboarding.platform = platform.trim();
  }
  if (Array.isArray(connectedApps)) {
    user.onboarding.connectedApps = connectedApps.map((a) => String(a).trim());
  }
  if (Array.isArray(preferredIntegrations)) {
    user.onboarding.preferredIntegrations = [...new Set(preferredIntegrations.map(a => a.trim()))];
  }
  user.onboarding.completedAt = new Date();
  user.onboardingCompleted = true;

  await user.save();

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    authProvider: user.authProvider,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompleted: user.onboardingCompleted,
    onboarding: user.onboarding,
    role: user.role,
    status: user.status,
    profile: user.profile,
    avatar: user.avatar,
    settings: user.settings,
    twoFactor: {
      enabled: !!user.twoFactor?.enabled,
      enabledAt: user.twoFactor?.enabledAt || null,
    },
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function formatRelativeTime(date) {
  if (!date) return "Recently";
  const diffSec = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay} days ago`;
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export async function getUserProfileOverview(userId) {
  const user = await User.findById(userId).select("updatedAt createdAt").lean();
  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    throw error;
  }

  const [meetings, chatsCount, recentChats, integrations] = await Promise.all([
    Meeting.find({ ownerId: userId, status: { $ne: "deleted" } })
      .sort({ createdAt: -1 })
      .select("_id title isFavorite isPinned createdAt")
      .lean(),
    GlobalConversation.countDocuments({ ownerId: userId }),
    GlobalConversation.find({ ownerId: userId })
      .sort({ updatedAt: -1 })
      .limit(3)
      .select("_id title updatedAt")
      .lean(),
    Integration.find({ userId, status: "connected" })
      .select("provider name connectedAt")
      .lean(),
  ]);

  const meetingIds = meetings.map((m) => m._id);
  const insightsCount = meetingIds.length
    ? await MeetingInsights.countDocuments({ meetingId: { $in: meetingIds }, status: "completed" })
    : 0;

  const workspaceItemsCount = meetings.filter((m) => m.isFavorite || m.isPinned).length;

  const activity = [];
  meetings.slice(0, 3).forEach((m) => {
    activity.push({
      id: `meeting-${m._id}`,
      title: `Uploaded "${m.title}"`,
      time: formatRelativeTime(m.createdAt),
      timestamp: new Date(m.createdAt).getTime(),
    });
  });

  recentChats.forEach((c) => {
    activity.push({
      id: `chat-${c._id}`,
      title: `AI chat: "${c.title}"`,
      time: formatRelativeTime(c.updatedAt),
      timestamp: new Date(c.updatedAt).getTime(),
    });
  });

  integrations.forEach((i) => {
    activity.push({
      id: `int-${i.provider}`,
      title: `Connected ${i.name || i.provider}`,
      time: formatRelativeTime(i.connectedAt),
      timestamp: new Date(i.connectedAt).getTime(),
    });
  });

  activity.sort((a, b) => b.timestamp - a.timestamp);

  return {
    stats: {
      meetings: meetings.length,
      aiChats: chatsCount,
      summaries: insightsCount,
      workspaceItems: workspaceItemsCount,
    },
    recentActivity: activity.slice(0, 5).map(({ id, title, time }) => ({ id, title, time })),
  };
}

/**
 * Complete cascading cleanup for an account already locked in `status: "deleting"`.
 * Safe to re-run from the background worker if an earlier cleanup attempt was interrupted.
 */
export async function cleanupDeletingUserAccount(user) {
  const meetings = await Meeting.find({ ownerId: user._id })
    .select("_id")
    .lean();
  const meetingIds = meetings.map((m) => m._id);

  // Immediately revoke sessions and mark all owned meetings deleted so
  // in-flight tokens and background AI jobs halt right away.
  const immediateLockTasks = [Session.deleteMany({ userId: user._id })];
  if (meetingIds.length > 0) {
    immediateLockTasks.push(
      Meeting.updateMany(
        { _id: { $in: meetingIds } },
        {
          $set: {
            status: "deleted",
            deletionRetryAt: new Date(),
            deletionAttempts: 0,
          },
        }
      )
    );
  }
  await Promise.all(immediateLockTasks);

  if (user.avatar?.publicId) {
    try {
      await deleteFromCloudinary(user.avatar.publicId);
    } catch {
      // Best-effort avatar cleanup so storage errors do not block account deletion.
    }
  }

  const cleanupTasks = [
    Integration.deleteMany({ userId: user._id }),
    Notification.deleteMany({ userId: user._id }),
    GlobalConversation.deleteMany({ ownerId: user._id }),
  ];

  if (meetingIds.length > 0) {
    cleanupTasks.push(
      Transcript.deleteMany({ meetingId: { $in: meetingIds } }),
      MeetingInsights.deleteMany({ meetingId: { $in: meetingIds } }),
      Notification.deleteMany({ meetingId: { $in: meetingIds } })
    );
  }

  await Promise.all(cleanupTasks);

  // Coordinate with any concurrent upload still between active check and Meeting.create().
  let hasLiveUpload = Boolean(
    await User.exists({
      _id: user._id,
      activeUploads: { $elemMatch: { expiresAt: { $gt: new Date() } } },
    })
  );
  for (let attempt = 0; attempt < 3 && hasLiveUpload; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    hasLiveUpload = Boolean(
      await User.exists({
        _id: user._id,
        activeUploads: { $elemMatch: { expiresAt: { $gt: new Date() } } },
      })
    );
  }

  // Final sweep for any upload that settled right before status flipped to "deleting".
  const lateMeetings = await Meeting.find({
    ownerId: user._id,
    status: { $ne: "deleted" },
  })
    .select("_id")
    .lean();
  if (lateMeetings.length > 0) {
    const lateIds = lateMeetings.map((m) => m._id);
    await Promise.all([
      Transcript.deleteMany({ meetingId: { $in: lateIds } }),
      MeetingInsights.deleteMany({ meetingId: { $in: lateIds } }),
      Notification.deleteMany({ meetingId: { $in: lateIds } }),
      Meeting.updateMany(
        { _id: { $in: lateIds } },
        {
          $set: {
            status: "deleted",
            deletionRetryAt: new Date(),
            deletionAttempts: 0,
          },
        }
      ),
    ]);
  }

  if (hasLiveUpload) {
    // Keep account locked in `status: "deleting"` until the in-flight upload finishes
    // or its lease expires, then let `processNextAccountDeletion()` finalize removal.
    return {
      deleted: true,
      cleanupPending: true,
      meetingsQueuedForCleanup: meetingIds.length + lateMeetings.length,
    };
  }

  await User.deleteOne({ _id: user._id });

  return {
    deleted: true,
    cleanupPending: false,
    meetingsQueuedForCleanup: meetingIds.length + lateMeetings.length,
  };
}

/**
 * Permanently delete an authenticated user's account and cascade-remove
 * all workspace data, while queuing recording storage cleanup via MeetingDeletion worker.
 */
export async function deleteUserAccount(userId, { confirmation, password } = {}) {
  if (typeof confirmation !== "string" || confirmation.trim() !== "DELETE") {
    const error = new Error('Type "DELETE" to confirm account deletion.');
    error.code = "CONFIRMATION_REQUIRED";
    throw error;
  }

  const user = await User.findById(userId).select("+passwordHash").lean();

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    throw error;
  }

  if (user.status === "deleted") {
    const error = new Error("User account no longer exists.");
    error.code = "USER_DELETED";
    throw error;
  }

  if (user.status !== "deleting" && user.passwordHash) {
    if (typeof password !== "string" || !password) {
      const error = new Error("Current password is required to delete your account.");
      error.code = "PASSWORD_REQUIRED";
      throw error;
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      const error = new Error("Current password is incorrect.");
      error.code = "INVALID_PASSWORD";
      throw error;
    }
  }

  // Atomically lock account as "deleting" first so concurrent tokens, logins,
  // refreshes, and new work are rejected immediately and cleanup is resumable.
  const lockedUser = await User.findOneAndUpdate(
    { _id: user._id, status: { $ne: "deleted" } },
    { $set: { status: "deleting", deletedAt: user.deletedAt || new Date() } },
    { returnDocument: "after" }
  )
    .select("_id avatar")
    .lean();

  return cleanupDeletingUserAccount(lockedUser || user);
}
