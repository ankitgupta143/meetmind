import { refreshTokenCookieOptions } from "../config/cookies.js";
import { refreshAccessToken } from "../services/auth-refresh.service.js";
import {
  registerUser,
  loginUser,
  requestPasswordReset,
  resetPasswordWithToken,
  verifyEmailWithToken,
  resendVerificationEmail,
  changeUserPassword,
  setupTwoFactor,
  verifyAndEnableTwoFactor,
  disableTwoFactor,
  getTwoFactorStatus,
  completeTwoFactorLogin,
  regenerateBackupCodes,
} from "../services/auth.service.js";
import {
  revokeSessionByRefreshToken,
  getUserActiveSessions,
  revokeUserSession,
  revokeAllOtherUserSessions,
} from "../services/session.service.js";
import {
  generateOAuthState,
  getGoogleAuthUrl,
  exchangeGoogleCode,
  getGitHubAuthUrl,
  exchangeGitHubCode,
  reconcileOAuthUser,
} from "../services/oauth.service.js";

const isProduction = process.env.NODE_ENV === "production";
const oauthStateCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: 10 * 60 * 1000, // 10 minutes
};

const oauthChallengeCookieOptions = {
  ...refreshTokenCookieOptions,
  path: "/api/v1/auth/2fa/oauth-login",
  maxAge: 5 * 60 * 1000,
};

function redirectOAuthChallenge(res, result, frontendUrl) {
  if (!result.requiresTwoFactor) return false;
  res.clearCookie("refreshToken", refreshTokenCookieOptions);
  res.cookie("oauth_2fa", result.twoFactorToken, oauthChallengeCookieOptions);
  res.redirect(`${frontendUrl}/login?oauth2fa=1`);
  return true;
}

export async function registerController(req, res, next) {
  try {
    const user = await registerUser(req.body);
    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req, res, next) {
  try {
    const result = await loginUser({
      ...req.body,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    if (result.requiresTwoFactor) {
      return res.status(200).json({
        success: true,
        requiresTwoFactor: true,
        message: result.message,
        data: {
          twoFactorToken: result.twoFactorToken,
        },
      });
    }

    res.cookie("refreshToken", result.refreshToken, refreshTokenCookieOptions);
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}


export async function refreshController(
  req,
  res,
  next
) {
  try {
    const result = await refreshAccessToken({
      refreshToken: req.cookies.refreshToken,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    res.cookie(
      "refreshToken",
      result.refreshToken,
      refreshTokenCookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Access token refreshed.",
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
}


export async function logoutController(req, res, next) {
  try {
    const refreshToken =
      req.cookies.refreshToken;

    await revokeSessionByRefreshToken(
      refreshToken
    );

    res.clearCookie(
      "refreshToken",
      refreshTokenCookieOptions
    );

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    next(error);
  }
}

export async function forgotPasswordController(req, res, next) {
  try {
    const result = await requestPasswordReset(req.body.email);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordController(req, res, next) {
  try {
    const result = await resetPasswordWithToken({
      token: req.body.token,
      newPassword: req.body.password,
    });
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyEmailController(req, res, next) {
  try {
    const result = await verifyEmailWithToken(req.body.token, req.body.password);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function resendVerificationController(req, res, next) {
  try {
    const result = await resendVerificationEmail(req.body.email);
    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        alreadyVerified: result.alreadyVerified || false,
      },
    });
  } catch (error) {
    next(error);
  }
}


// ──────────────────────────────────────────────
// OAuth Controllers (Google & GitHub)
// ──────────────────────────────────────────────

export async function googleInitController(req, res, next) {
  try {
    const state = generateOAuthState();
    res.cookie("oauth_state", state, oauthStateCookieOptions);
    const authUrl = getGoogleAuthUrl(state);
    return res.redirect(authUrl);
  } catch (error) {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
  }
}

export async function googleCallbackController(req, res, next) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error)}`);
    }

    const savedState = req.cookies.oauth_state;
    if (!savedState || !state || savedState !== state) {
      return res.redirect(`${frontendUrl}/login?error=Invalid+or+expired+OAuth+state`);
    }

    res.clearCookie("oauth_state", oauthStateCookieOptions);

    const profile = await exchangeGoogleCode(code);
    const result = await reconcileOAuthUser({
      provider: "google",
      ...profile,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    if (redirectOAuthChallenge(res, result, frontendUrl)) return;

    res.cookie("refreshToken", result.refreshToken, refreshTokenCookieOptions);
    return res.redirect(`${frontendUrl}/auth/callback?status=success`);
  } catch (err) {
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(err.message)}`);
  }
}

export async function githubInitController(req, res, next) {
  try {
    const state = generateOAuthState();
    res.cookie("oauth_state", state, oauthStateCookieOptions);
    const authUrl = getGitHubAuthUrl(state);
    return res.redirect(authUrl);
  } catch (error) {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
  }
}

export async function githubCallbackController(req, res, next) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  try {
    const { code, state, error, error_description } = req.query;

    if (error) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(error_description || error)}`
      );
    }

    const savedState = req.cookies.oauth_state;
    if (!savedState || !state || savedState !== state) {
      return res.redirect(`${frontendUrl}/login?error=Invalid+or+expired+OAuth+state`);
    }

    res.clearCookie("oauth_state", oauthStateCookieOptions);

    const profile = await exchangeGitHubCode(code);
    const result = await reconcileOAuthUser({
      provider: "github",
      ...profile,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    if (redirectOAuthChallenge(res, result, frontendUrl)) return;

    res.cookie("refreshToken", result.refreshToken, refreshTokenCookieOptions);
    return res.redirect(`${frontendUrl}/auth/callback?status=success`);
  } catch (err) {
    return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(err.message)}`);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    const result = await changeUserPassword({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
      currentRefreshToken: req.cookies?.refreshToken,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function getActiveSessionsController(req, res, next) {
  try {
    const sessions = await getUserActiveSessions(
      req.user.id,
      req.cookies?.refreshToken
    );

    return res.status(200).json({
      success: true,
      message: "Active sessions retrieved successfully.",
      data: {
        sessions,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function revokeSessionController(req, res, next) {
  try {
    const { sessionId } = req.params;
    const result = await revokeUserSession(
      req.user.id,
      sessionId,
      req.cookies?.refreshToken
    );

    if (result.isCurrent) {
      res.clearCookie("refreshToken", refreshTokenCookieOptions);
    }

    return res.status(200).json({
      success: true,
      message: "Session revoked successfully.",
      data: {
        isCurrent: result.isCurrent,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function revokeOtherSessionsController(req, res, next) {
  try {
    const result = await revokeAllOtherUserSessions(
      req.user.id,
      req.cookies?.refreshToken
    );

    return res.status(200).json({
      success: true,
      message: "All other sessions have been signed out.",
      data: {
        revokedCount: result.modifiedCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function setupTwoFactorController(req, res, next) {
  try {
    const data = await setupTwoFactor(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Two-Factor Authentication setup initialized.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyTwoFactorController(req, res, next) {
  try {
    const result = await verifyAndEnableTwoFactor(req.user.id, req.body.code);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function disableTwoFactorController(req, res, next) {
  try {
    const result = await disableTwoFactor(req.user.id, req.body);
    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTwoFactorStatusController(req, res, next) {
  try {
    const data = await getTwoFactorStatus(req.user.id);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function completeTwoFactorLoginController(req, res, next) {
  try {
    const result = await completeTwoFactorLogin({
      ...req.body,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });

    res.cookie("refreshToken", result.refreshToken, refreshTokenCookieOptions);
    return res.status(200).json({
      success: true,
      message: "Two-factor authentication verified successfully.",
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function completeOAuthTwoFactorController(req, res, next) {
  try {
    const result = await completeTwoFactorLogin({
      twoFactorToken: req.cookies.oauth_2fa,
      code: req.body.code,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });
    res.clearCookie("oauth_2fa", oauthChallengeCookieOptions);
    res.cookie("refreshToken", result.refreshToken, refreshTokenCookieOptions);
    return res.json({ success: true, data: { accessToken: result.accessToken, user: result.user } });
  } catch (error) {
    next(error);
  }
}

export async function regenerateBackupCodesController(req, res, next) {
  try {
    const result = await regenerateBackupCodes(req.user.id, req.body.code);
    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        backupCodes: result.backupCodes,
      },
    });
  } catch (error) {
    next(error);
  }
}



