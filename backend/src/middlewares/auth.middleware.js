import User from "../models/User.js";
import { verifyAccessToken } from "../services/token.service.js";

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
      .select("status role")
      .lean();

    if (!user || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Authentication session is no longer active.",
      });
    }

    req.user = {
      id: decoded.sub,
      _id: decoded.sub,
      role: user.role || decoded.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Authentication failed.",
    });
  }
}
