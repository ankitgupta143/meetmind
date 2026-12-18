import crypto from "node:crypto";
import User from "../models/User.js";
import Session from "../models/Session.js";
import { hashPassword, verifyPassword } from "./password.service.js";
import {
  generateAccessToken,
  hashRefreshToken,
  generateTwoFactorChallengeToken,
  verifyTwoFactorChallengeToken,
} from "./token.service.js";
import {
  generateBase32Secret,
  verifyTOTP,
  generateBackupCodes,
  generateQRCodeDataUrl,
} from "./totp.service.js";
import { createSession, revokeAllUserSessions } from "./session.service.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email.service.js";
import { isAllowedAuthMethod } from "../utils/authIdentity.js";

export async function registerUser({ firstName, lastName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    const error = new Error("An Account with this email already exists.");
    error.code = "EMAIL_ALREADY_EXISTS";
    throw error;
  }

  const passwordHash = await hashPassword(password);

  // Generate 32-byte secure email verification token and hash
  const rawVerificationToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawVerificationToken).digest("hex");

  const user = await User.create({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: normalizedEmail,
    passwordHash,
    authProvider: "local",
    emailVerificationToken: tokenHash,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  });

  // Dispatch transactional activation email
  try {
    await sendVerificationEmail({
      email: user.email,
      name: user.firstName,
      verificationToken: rawVerificationToken,
    });
  } catch (err) {
    console.error("[AuthService] Failed to dispatch verification email on signup:", err.message);
  }

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    authProvider: user.authProvider,
    emailVerifiedAt: user.emailVerifiedAt,
    onboardingCompleted: user.onboardingCompleted,
    role: user.role,
    status: user.status,
    avatar: user.avatar,
    settings: user.settings,
    createdAt: user.createdAt,
  };
}

export async function loginUser({
  email,
  password,
  userAgent,
  ipAddress,
  twoFactorCode = null,
}) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+passwordHash +twoFactor.secret +twoFactor.backupCodes.codeHash",
  );

  if (!user) {
    const error = new Error("Invalid email or password.");
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  if (user.authProvider !== "local") {
    const error = new Error(`Please login using ${user.authProvider}.`);
    error.code = "INVALID_AUTH_PROVIDER";
    throw error;
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);

  if (!passwordValid) {
    const error = new Error("Invalid email or password.");
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  if (user.status === "suspended") {
    const error = new Error(
      "Your account has been suspended. Please contact support.",
    );
    error.code = "ACCOUNT_SUSPENDED";
    throw error;
  }

  if (user.status === "deleted" || user.status === "deleting") {
    const error = new Error(
      "This account has been deleted. Please contact support.",
    );
    error.code = "ACCOUNT_DELETED";
    throw error;
  }

  if (!isAllowedAuthMethod(user, "local")) {
    const error = new Error(user.googleId || user.githubId
      ? "Sign in with your linked provider to continue."
      : user.emailVerifiedAt
        ? "Reset your password to verify ownership before signing in."
        : "Verify your email before signing in. You can request a new verification link.");
    error.code = user.googleId || user.githubId ? "LINKED_PROVIDER_REQUIRED" : "EMAIL_NOT_VERIFIED";
    error.status = 403;
    throw error;
  }

  // 2FA Challenge Check
  if (user.twoFactor?.enabled) {
    if (!twoFactorCode) {
      const twoFactorToken = generateTwoFactorChallengeToken(user._id, "local", user.authVersion ?? 0);
      return {
        requiresTwoFactor: true,
        twoFactorToken,
        message: "Please enter your 6-digit code from Microsoft Authenticator.",
      };
    }

    const is2faValid = await verifyUserTwoFactorCode(user, twoFactorCode);
    if (!is2faValid) {
      const error = new Error("Invalid authenticator or backup code.");
      error.code = "INVALID_2FA_CODE";
      error.status = 400;
      throw error;
    }
  }

  user.lastLoginAt = new Date();

  await user.save();

  const twoFactorVerified = Boolean(user.twoFactor?.enabled && twoFactorCode);
  const accessToken = generateAccessToken({ userId: user._id, role: user.role, authVersion: user.authVersion ?? 0, twoFactorVerified });
  const {refreshToken} = await createSession({
    userId: user._id,
    twoFactorVerified,
    authVersion: user.authVersion ?? 0,
    userAgent,
    ipAddress,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      authProvider: user.authProvider,
      emailVerifiedAt: user.emailVerifiedAt,
      onboardingCompleted: user.onboardingCompleted,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      settings: user.settings,
      twoFactor: {
        enabled: !!user.twoFactor?.enabled,
        enabledAt: user.twoFactor?.enabledAt,
      },
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },
  };
}

export async function requestPasswordReset(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  const genericResponse = {
    message: "If an account exists with that email, a password reset link has been sent.",
  };

  // If user does not exist or uses social OAuth (google/github) or is not active
  if (!user || user.authProvider !== "local" || user.status !== "active" || user.googleId || user.githubId) {
    // Small artificial delay to mitigate timing analysis user enumeration
    await new Promise((resolve) => setTimeout(resolve, 80));
    return genericResponse;
  }

  // Generate 32-byte cryptographically secure random token (64 hex chars)
  const rawToken = crypto.randomBytes(32).toString("hex");

  // Hash the token with SHA-256 before persisting to MongoDB
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  // Reset link expires in 1 hour
  user.passwordResetToken = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  try {
    await sendPasswordResetEmail({
      email: user.email,
      name: user.firstName,
      resetToken: rawToken,
    });
  } catch (emailErr) {
    console.error("[AuthService] Failed to dispatch password reset email:", emailErr.message);
    // Even if email delivery fails, we don't throw raw internal errors to the client
  }

  return genericResponse;
}

export async function resetPasswordWithToken({ token, newPassword }) {
  if (!token || typeof token !== "string" || !token.trim()) {
    const error = new Error("Invalid or missing password reset token.");
    error.code = "INVALID_RESET_TOKEN";
    error.status = 400;
    throw error;
  }

  const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex");

  const user = await User.findOne({
    passwordResetToken: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires +passwordHash");

  if (!user || user.authProvider !== "local" || user.googleId || user.githubId || user.status !== "active") {
    const error = new Error("Password reset link is invalid or has expired.");
    error.code = "EXPIRED_OR_INVALID_TOKEN";
    error.status = 400;
    throw error;
  }

  // Hash new password using Argon2
  const newPasswordHash = await hashPassword(newPassword);

  user.passwordHash = newPasswordHash;
  user.authVersion = (user.authVersion ?? 0) + 1;
  // Possession of the reset link also proves ownership of the email address.
  user.emailVerifiedAt ||= new Date();
  user.identityVerificationVersion = 1;
  user.emailVerificationToken = null;
  user.emailVerificationExpires = null;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();

  // Invalidate all active sessions for this user across all devices
  await revokeAllUserSessions(user._id, "password-change");

  return {
    message: "Password has been successfully reset. Please log in with your new password.",
  };
}

export async function verifyEmailWithToken(token, password) {
  if (!token || typeof token !== "string" || !token.trim()) {
    const error = new Error("Invalid or missing verification token.");
    error.code = "INVALID_VERIFICATION_TOKEN";
    error.status = 400;
    throw error;
  }

  const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex");

  const user = await User.findOne({
    emailVerificationToken: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select("+emailVerificationToken +emailVerificationExpires +passwordHash");

  if (!user) {
    const error = new Error("Email verification link is invalid or has expired.");
    error.code = "EXPIRED_OR_INVALID_TOKEN";
    error.status = 400;
    throw error;
  }

  // A link alone must not activate a password chosen by someone else.
  if (user.authProvider !== "local" || !password || !(await verifyPassword(password, user.passwordHash))) {
    const error = new Error("Enter the password used at registration, or request a password reset.");
    error.code = "VERIFICATION_PASSWORD_REQUIRED";
    error.status = 400;
    throw error;
  }

  user.emailVerifiedAt = new Date();
  user.identityVerificationVersion = 1;
  user.authVersion = (user.authVersion ?? 0) + 1;
  user.emailVerificationToken = null;
  user.emailVerificationExpires = null;
  await user.save();
  await revokeAllUserSessions(user._id, "security");

  return {
    message: "Email verified successfully! You can now access your workspace.",
  };
}

export async function resendVerificationEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+emailVerificationToken +emailVerificationExpires"
  );

  const genericResponse = {
    message: "If an unverified account exists with that email, a verification link has been sent.",
  };

  // User not found or non-local account
  if (!user || user.authProvider !== "local" || user.status !== "active") {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return genericResponse;
  }

  // If already verified
  if (user.emailVerifiedAt) {
    return {
      message: "Your email address is already verified. You can sign in directly.",
      alreadyVerified: true,
    };
  }

  // Generate fresh token
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  user.emailVerificationToken = tokenHash;
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  await user.save();

  try {
    await sendVerificationEmail({
      email: user.email,
      name: user.firstName,
      verificationToken: rawToken,
    });
  } catch (emailErr) {
    console.error("[AuthService] Failed to dispatch verification email on resend:", emailErr.message);
  }

  return genericResponse;
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
  currentRefreshToken = null,
}) {
  const user = await User.findById(userId).select("+passwordHash");

  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  // If user has a password set (local auth or previously set), verify currentPassword
  if (user.passwordHash) {
    if (!currentPassword) {
      const error = new Error("Current password is required.");
      error.code = "CURRENT_PASSWORD_REQUIRED";
      error.status = 400;
      throw error;
    }

    const isMatch = await verifyPassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      const error = new Error("Current password does not match our records.");
      error.code = "INVALID_CURRENT_PASSWORD";
      error.status = 400;
      throw error;
    }

    const isSame = await verifyPassword(newPassword, user.passwordHash);
    if (isSame) {
      const error = new Error("New password must be different from current password.");
      error.code = "PASSWORD_IDENTICAL";
      error.status = 400;
      throw error;
    }
  }

  const newHash = await hashPassword(newPassword);
  user.passwordHash = newHash;
  await user.save();

  // Revoke other sessions for security, keeping current session active
  const currentTokenHash =
    currentRefreshToken && typeof currentRefreshToken === "string"
      ? hashRefreshToken(currentRefreshToken)
      : null;

  if (currentTokenHash) {
    await Session.updateMany(
      {
        userId: user._id,
        tokenHash: { $ne: currentTokenHash },
        revokedAt: null,
      },
      { revokedAt: new Date(), revokeReason: "password-change" }
    );
  } else {
    await Session.updateMany(
      { userId: user._id, revokedAt: null },
      { revokedAt: new Date(), revokeReason: "password-change" }
    );
  }

  return { success: true, message: "Password updated successfully." };
}

export async function verifyUserTwoFactorCode(user, code) {
  if (!code || typeof code !== "string") return false;
  const cleanCode = code.trim().toUpperCase();

  // 1. Try TOTP code verification
  if (user.twoFactor?.secret && verifyTOTP(user.twoFactor.secret, cleanCode)) {
    return true;
  }

  // 2. Try backup recovery code verification
  const codeHash = crypto.createHash("sha256").update(cleanCode).digest("hex");
  if (Array.isArray(user.twoFactor?.backupCodes)) {
    const backupMatch = user.twoFactor.backupCodes.find(
      (b) => b.codeHash === codeHash && !b.usedAt
    );
    if (backupMatch) {
      const result = await User.updateOne(
        { _id: user._id, "twoFactor.backupCodes": { $elemMatch: { codeHash, usedAt: null } } },
        { $set: { "twoFactor.backupCodes.$.usedAt": new Date() } },
      );
      return result.modifiedCount === 1;
    }
  }

  return false;
}

export async function setupTwoFactor(userId) {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  if (user.twoFactor?.enabled) {
    throw Object.assign(new Error("Two-factor authentication is already enabled."), { code: "2FA_ALREADY_ENABLED" });
  }
  const tempSecret = generateBase32Secret(20);
  const { plainCodes, hashedCodes } = generateBackupCodes(8);

  const otpauthUrl = `otpauth://totp/MeetMind:${encodeURIComponent(user.email)}?secret=${tempSecret}&issuer=MeetMind&algorithm=SHA1&digits=6&period=30`;
  const qrCodeDataUrl = await generateQRCodeDataUrl(otpauthUrl);

  user.twoFactor.tempSecret = tempSecret;
  user.twoFactor.backupCodes = hashedCodes;
  await user.save();

  return {
    secret: tempSecret,
    otpauthUrl,
    qrCode: qrCodeDataUrl,
    backupCodes: plainCodes,
  };
}

export async function verifyAndEnableTwoFactor(userId, code) {
  const user = await User.findById(userId).select("+twoFactor.tempSecret +twoFactor.secret");
  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  if (user.twoFactor?.enabled) {
    throw Object.assign(new Error("Two-factor authentication is already enabled."), { code: "2FA_ALREADY_ENABLED" });
  }
  if (!user.twoFactor?.tempSecret) {
    const error = new Error("2FA setup session expired or not initialized. Please click setup again.");
    error.code = "SETUP_NOT_INITIALIZED";
    error.status = 400;
    throw error;
  }

  const isValid = verifyTOTP(user.twoFactor.tempSecret, code);
  if (!isValid) {
    const error = new Error("Invalid 6-digit authentication code. Please check your Microsoft Authenticator app.");
    error.code = "INVALID_2FA_CODE";
    error.status = 400;
    throw error;
  }

  user.twoFactor.enabled = true;
  user.twoFactor.secret = user.twoFactor.tempSecret;
  user.twoFactor.tempSecret = null;
  user.twoFactor.enabledAt = new Date();
  user.authVersion = (user.authVersion ?? 0) + 1;
  await user.save();
  await revokeAllUserSessions(user._id, "security");

  return {
    success: true,
    message: "Two-Factor Authentication is now enabled!",
  };
}

export async function disableTwoFactor(userId, { password, code }) {
  const user = await User.findById(userId).select(
    "+passwordHash +twoFactor.secret +twoFactor.backupCodes.codeHash"
  );
  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  if (!user.twoFactor?.enabled) {
    const error = new Error("Two-factor authentication is not currently enabled.");
    error.code = "2FA_NOT_ENABLED";
    error.status = 400;
    throw error;
  }

  // If local user with password, verify current password
  if (user.passwordHash) {
    if (!password) {
      const error = new Error("Password is required to disable two-factor authentication.");
      error.code = "PASSWORD_REQUIRED";
      error.status = 400;
      throw error;
    }

    const passwordValid = await verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      const error = new Error("Incorrect account password.");
      error.code = "INVALID_PASSWORD";
      error.status = 400;
      throw error;
    }
  }

  // Verify TOTP code or backup code
  const isCodeValid = await verifyUserTwoFactorCode(user, code);
  if (!isCodeValid) {
    const error = new Error("Invalid authenticator or backup recovery code.");
    error.code = "INVALID_2FA_CODE";
    error.status = 400;
    throw error;
  }

  user.twoFactor.enabled = false;
  user.twoFactor.secret = null;
  user.twoFactor.tempSecret = null;
  user.twoFactor.backupCodes = [];
  user.twoFactor.enabledAt = null;
  user.authVersion = (user.authVersion ?? 0) + 1;
  await user.save();
  await revokeAllUserSessions(user._id, "security");

  return {
    success: true,
    message: "Two-Factor Authentication has been successfully disabled.",
  };
}

export async function getTwoFactorStatus(userId) {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found.");
    error.code = "USER_NOT_FOUND";
    error.status = 404;
    throw error;
  }

  const remainingBackupCodes = Array.isArray(user.twoFactor?.backupCodes)
    ? user.twoFactor.backupCodes.filter((b) => !b.usedAt).length
    : 0;

  return {
    enabled: !!user.twoFactor?.enabled,
    enabledAt: user.twoFactor?.enabledAt || null,
    backupCodesRemaining: remainingBackupCodes,
  };
}

export async function completeTwoFactorLogin({
  twoFactorToken,
  code,
  userAgent,
  ipAddress,
}) {
  const { userId, authMethod, authVersion } = verifyTwoFactorChallengeToken(twoFactorToken);

  const user = await User.findById(userId).select(
    "+twoFactor.secret +twoFactor.backupCodes.codeHash"
  );

  if (!user || user.status !== "active" || !user.twoFactor?.enabled ||
      authVersion !== (user.authVersion ?? 0) || !isAllowedAuthMethod(user, authMethod)) {
    const error = new Error("User account not found or inactive.");
    error.code = "INVALID_USER";
    error.status = 401;
    throw error;
  }

  const isCodeValid = await verifyUserTwoFactorCode(user, code);
  if (!isCodeValid) {
    const error = new Error("Invalid authenticator or backup code.");
    error.code = "INVALID_2FA_CODE";
    error.status = 400;
    throw error;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = generateAccessToken({ userId: user._id, role: user.role, authMethod, authVersion: user.authVersion ?? 0, twoFactorVerified: true });
  const { refreshToken } = await createSession({
    userId: user._id,
    authMethod,
    authVersion: user.authVersion ?? 0,
    twoFactorVerified: true,
    userAgent,
    ipAddress,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      authProvider: user.authProvider,
      emailVerifiedAt: user.emailVerifiedAt,
      onboardingCompleted: user.onboardingCompleted,
      role: user.role,
      status: user.status,
      avatar: user.avatar,
      settings: user.settings,
      twoFactor: {
        enabled: !!user.twoFactor?.enabled,
        enabledAt: user.twoFactor?.enabledAt,
      },
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },
  };
}

export async function regenerateBackupCodes(userId, code) {
  const user = await User.findById(userId).select("+twoFactor.secret +twoFactor.backupCodes.codeHash");
  if (!user || user.status !== "active") {
    const error = new Error("User account not found or inactive.");
    error.status = 404;
    throw error;
  }

  if (!user.twoFactor?.enabled) {
    const error = new Error("Two-factor authentication is not enabled.");
    error.status = 400;
    throw error;
  }

  if (!(await verifyUserTwoFactorCode(user, code))) {
    throw Object.assign(new Error("Enter a valid authenticator or backup code."), { code: "INVALID_2FA_CODE", status: 400 });
  }
  const { plainCodes, hashedCodes } = generateBackupCodes(8);
  user.twoFactor.backupCodes = hashedCodes;
  await user.save();

  return {
    backupCodes: plainCodes,
    message: "Fresh emergency backup codes generated successfully.",
  };
}



