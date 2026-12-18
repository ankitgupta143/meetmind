import User from "../models/User.js";
import { verifyAccessToken } from "../services/token.service.js";
import { isAllowedAuthMethod, sessionAuthMethod } from "../utils/authIdentity.js";

export async function authenticate(req, res, next) {
  try {
    const authorization =
      req.headers.authorization;

    if (!authorization) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const [scheme, token] =
      authorization.split(" ");

    if (
      scheme !== "Bearer" ||
      !token
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization header.",
      });
    }

    const decoded =
      verifyAccessToken(token);

    if (decoded.type !== "access") {
      return res.status(401).json({
        success: false,
        message: "Invalid access token.",
      });
    }

    const user = await User.findById(decoded.sub)
      .select("status role authProvider emailVerifiedAt identityVerificationVersion googleId githubId authVersion twoFactor.enabled")
      .lean();

    if (!user || user.status !== "active" ||
        (decoded.authVersion ?? 0) !== (user.authVersion ?? 0) ||
        (user.twoFactor?.enabled && decoded.twoFactorVerified !== true) ||
        !isAllowedAuthMethod(user, sessionAuthMethod(user, decoded.authMethod))) {
      return res.status(401).json({
        success: false,
        message: "Authentication session is no longer active.",
      });
    }

    req.user = {
      id: decoded.sub,
      _id: decoded.sub,
      role: user.role || decoded.role,
      authMethod: sessionAuthMethod(user, decoded.authMethod),
      authVersion: user.authVersion ?? 0,
      twoFactorVerified: decoded.twoFactorVerified === true,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Authentication failed.",
    });
  }
}
