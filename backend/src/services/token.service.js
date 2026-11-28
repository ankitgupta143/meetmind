import jwt from "jsonwebtoken";
import crypto from "node:crypto";

const ACCESS_TOKEN_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "15m";

const JWT_ISSUER = process.env.JWT_ISSUER || "meetmind-api";

const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "meetmind-client";

function getAccessTokenSecret() {
  if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error("JWT_ACCESS_SECRET is not configured.");
  }
  return process.env.JWT_ACCESS_SECRET;
}

export function generateAccessToken({ userId, role }) {
  const secret = getAccessTokenSecret();

  return jwt.sign(
    {
      sub: userId.toString(),
      role,
      type: "access",
    },
    secret,
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );
}

export function verifyAccessToken(token) {
  const secret = getAccessTokenSecret();

  return jwt.verify(token, secret, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
}

export function createRecordingPlaybackToken(userId, meetingId) {
  return jwt.sign({ meetingId }, getAccessTokenSecret(), {
    subject: String(userId),
    issuer: JWT_ISSUER,
    audience: "meetmind-recording-playback",
    expiresIn: "2h",
    algorithm: "HS256",
  });
}

export function verifyRecordingPlaybackToken(token, meetingId) {
  const claims = jwt.verify(token, getAccessTokenSecret(), {
    issuer: JWT_ISSUER,
    audience: "meetmind-recording-playback",
    algorithms: ["HS256"],
  });
  if (claims.meetingId !== meetingId || !claims.sub) throw new Error("Invalid playback token.");
  return claims.sub;
}

export function generateRefreshToken(){
    return crypto.randomBytes(64).toString("hex");
}

export function hashRefreshToken(token){
    return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateTwoFactorChallengeToken(userId) {
  const secret = getAccessTokenSecret();
  return jwt.sign(
    {
      sub: userId.toString(),
      type: "2fa_challenge",
    },
    secret,
    {
      expiresIn: "5m",
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

export function verifyTwoFactorChallengeToken(token) {
  const secret = getAccessTokenSecret();
  const decoded = jwt.verify(token, secret, {
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (decoded.type !== "2fa_challenge") {
    const error = new Error("Invalid two-factor challenge token.");
    error.code = "INVALID_2FA_TOKEN";
    throw error;
  }
  return decoded.sub;
}
