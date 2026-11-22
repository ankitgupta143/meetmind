import User from "../models/User.js";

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
      new: true,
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
      new: true,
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
  { role, platform, connectedApps = [] } = {}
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
