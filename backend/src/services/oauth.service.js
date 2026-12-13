import crypto from "node:crypto";
import User from "../models/User.js";
import { generateAccessToken } from "./token.service.js";
import { createSession } from "./session.service.js";

/**
 * Generate cryptographically secure state parameter for CSRF prevention in OAuth
 */
export function generateOAuthState() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Build Google OAuth 2.0 Authorization URL
 */
export function getGoogleAuthUrl(state) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri =
    process.env.GOOGLE_CALLBACK_URL ||
    "http://localhost:5000/api/v1/auth/google/callback";

  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID is not configured in backend environment.");
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid profile email",
    access_type: "offline",
    prompt: "select_account",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchange Google Authorization Code for user profile
 */
export async function exchangeGoogleCode(code) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_CALLBACK_URL ||
    "http://localhost:5000/api/v1/auth/google/callback";

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenResponse.ok) {
    const errorData = await tokenResponse.json().catch(() => ({}));
    throw new Error(
      errorData.error_description || "Failed to exchange authorization code with Google."
    );
  }

  const tokenData = await tokenResponse.json();

  const userinfoResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  if (!userinfoResponse.ok) {
    throw new Error("Failed to retrieve user profile from Google.");
  }

  const profile = await userinfoResponse.json();

  const nameParts = (profile.name || "").trim().split(/\s+/);
  const firstName = profile.given_name || nameParts[0] || "User";
  const lastName = profile.family_name || nameParts.slice(1).join(" ") || "User";

  return {
    providerId: profile.sub,
    email: typeof profile.email === "string" ? profile.email.trim().toLowerCase() : null,
    emailVerified: profile.email_verified === true,
    googleHostedEmail: typeof profile.hd === "string" && Boolean(profile.hd.trim()),
    firstName,
    lastName,
    avatar: profile.picture || null,
  };
}

/**
 * Build GitHub OAuth Authorization URL
 */
export function getGitHubAuthUrl(state) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const redirectUri =
    process.env.GITHUB_CALLBACK_URL ||
    "http://localhost:5000/api/v1/auth/github/callback";

  if (!clientId) {
    throw new Error("GITHUB_CLIENT_ID is not configured in backend environment.");
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * Exchange GitHub Authorization Code for user profile
 */
export async function exchangeGitHubCode(code) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUri =
    process.env.GITHUB_CALLBACK_URL ||
    "http://localhost:5000/api/v1/auth/github/callback";

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenResponse.ok) {
    throw new Error("Failed to exchange authorization code with GitHub.");
  }

  const tokenData = await tokenResponse.json();

  if (tokenData.error) {
    throw new Error(tokenData.error_description || "GitHub OAuth token exchange failed.");
  }

  // Fetch GitHub User profile
  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "User-Agent": "MeetMind-App",
    },
  });

  if (!userResponse.ok) {
    throw new Error("Failed to retrieve user profile from GitHub.");
  }

  const githubUser = await userResponse.json();

  // Email is only required for linking or signup. A known GitHub ID can sign in
  // even if the email endpoint is unavailable or access to it was withheld.
  let verifiedEmail = null;
  try {
    const emailResponse = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "User-Agent": "MeetMind-App",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (emailResponse.ok) {
      const emails = await emailResponse.json();
      if (Array.isArray(emails)) {
        const verified = emails.filter(
          (entry) => entry?.verified === true && typeof entry.email === "string" && entry.email.trim()
        );
        verifiedEmail = verified.find((entry) => entry.primary === true) ?? verified[0] ?? null;
      }
    }
  } catch {
    // Treat an unavailable email claim as unverified.
  }

  const nameParts = (githubUser.name || githubUser.login || "").trim().split(/\s+/);
  const firstName = nameParts[0] || githubUser.login || "User";
  const lastName = nameParts.slice(1).join(" ") || "User";

  return {
    providerId: githubUser.id == null ? null : String(githubUser.id),
    email: verifiedEmail?.email.trim().toLowerCase() ?? null,
    emailVerified: verifiedEmail !== null,
    firstName,
    lastName,
    avatar: githubUser.avatar_url || null,
  };
}

/**
 * Reconcile OAuth user in database:
 * 1. Find by provider ID (googleId / githubId)
 * 2. If not found, match by verified email (account linking)
 * 3. If still not found, create a new User account
 * 4. Issue access token and persist new session
 */
export async function reconcileOAuthUser({
  provider,
  providerId,
  email,
  emailVerified,
  googleHostedEmail,
  firstName,
  lastName,
  avatar,
  userAgent,
  ipAddress,
}) {
  if (!["google", "github"].includes(provider) || typeof providerId !== "string" || !providerId.trim()) {
    throw new Error("Could not verify your sign-in identity.");
  }
  const providerKey = provider === "google" ? "googleId" : "githubId";

  // 1. Check if user already exists with this OAuth Provider ID
  let user = await User.findOne({ [providerKey]: providerId });

  if (user) {
    if (user.status === "suspended") {
      const error = new Error("Your account has been suspended. Please contact support.");
      error.code = "ACCOUNT_SUSPENDED";
      throw error;
    }
    if (user.status === "deleted" || user.status === "deleting") {
      const error = new Error("This account has been deleted. Please contact support.");
      error.code = "ACCOUNT_DELETED";
      throw error;
    }

    user.lastLoginAt = new Date();
    if (!user.avatar?.url && avatar) {
      user.avatar = { url: avatar, publicId: null };
    }
    await user.save();
  } else {
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (emailVerified !== true || !normalizedEmail) {
      throw new Error("Verify your email with your sign-in provider before creating or linking a MeetMind account.");
    }

    // Only a verified provider email can be used to find an existing account.
    user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (user.status === "suspended") {
        const error = new Error("Your account has been suspended. Please contact support.");
        error.code = "ACCOUNT_SUSPENDED";
        throw error;
      }
      if (user.status === "deleted" || user.status === "deleting") {
        const error = new Error("This account has been deleted. Please contact support.");
        error.code = "ACCOUNT_DELETED";
        throw error;
      }

      // Google can retain an old verification for an externally hosted address.
      if (provider === "google" && !normalizedEmail.endsWith("@gmail.com") && googleHostedEmail !== true) {
        throw new Error("Use your existing MeetMind sign-in method. Google cannot confirm current ownership of this email for linking.");
      }

      const now = new Date();
      user = await User.findOneAndUpdate(
        { _id: user._id, email: normalizedEmail, status: "active", [providerKey]: { $in: [null, providerId] } },
        { $set: {
          [providerKey]: providerId,
          lastLoginAt: now,
          ...(!user.emailVerifiedAt ? { emailVerifiedAt: now } : {}),
          ...(!user.avatar?.url && avatar ? { avatar: { url: avatar, publicId: null } } : {}),
        } },
        { new: true }
      );
      if (!user) {
        throw new Error("Could not link this sign-in. Use your existing MeetMind sign-in method.");
      }
    } else {
      // 3. Create fresh User document
      user = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        authProvider: provider,
        [providerKey]: providerId,
        emailVerifiedAt: new Date(),
        onboardingCompleted: false,
        lastLoginAt: new Date(),
        avatar: avatar ? { url: avatar, publicId: null } : { url: null, publicId: null },
      });
    }
  }

  if (user.status !== "active") {
    const error = new Error(
      user.status === "suspended"
        ? "Your account has been suspended. Please contact support."
        : "This account has been deleted. Please contact support."
    );
    error.code = user.status === "suspended" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_DELETED";
    throw error;
  }

  // Generate tokens and create Session
  const accessToken = generateAccessToken({ userId: user._id, role: user.role });
  const { refreshToken } = await createSession({
    userId: user._id,
    userAgent,
    ipAddress,
  });

  return {
    user,
    accessToken,
    refreshToken,
  };
}
