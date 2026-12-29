import assert from "node:assert/strict";
import test from "node:test";
import User from "../src/models/User.js";
import Session from "../src/models/Session.js";
import { hashPassword } from "../src/services/password.service.js";
import { loginUser, verifyEmailWithToken, regenerateBackupCodes, resetPasswordWithToken, completeTwoFactorLogin, verifyAndEnableTwoFactor, disableTwoFactor } from "../src/services/auth.service.js";
import { authenticate } from "../src/middlewares/auth.middleware.js";
import { generateAccessToken, generateTwoFactorChallengeToken, verifyAccessToken } from "../src/services/token.service.js";
import { generateBase32Secret, generateTOTP } from "../src/services/totp.service.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../src/services/email.service.js";
import { parseTrustProxy, validateEnvironment } from "../src/config/environment.js";
import { supportsTransactions } from "../src/config/database.js";
import { getDailyLimit, reserveDailyUsage } from "../src/services/usageQuota.service.js";
import { startPollingWorker } from "../src/utils/pollWorker.js";
import RateLimitBucket from "../src/models/RateLimitBucket.js";
import { reserveRateLimitBucket } from "../src/services/rateLimit.service.js";
import { authRateLimiter, createRateLimiter, forgotPasswordEmailLimiter, forgotPasswordIpLimiter, resetPasswordRateLimiter } from "../src/middlewares/rateLimit.middleware.js";

function setEnvironment(t, values) {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("password sign-in reports invalid credentials for OAuth accounts", async (t) => {
  const user = { authProvider: "google" };
  t.mock.method(User, "findOne", () => ({ select: async () => user }));

  for (const provider of ["google", "github"]) {
    user.authProvider = provider;
    await assert.rejects(loginUser({ email: "user@example.com", password: "WrongPassword123!" }), {
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password.",
    });
  }
});

test("unverified and legacy linked local accounts cannot sign in with a password", async (t) => {
  const password = "TestPassword123!";
  const user = { _id: "000000000000000000000001", authProvider: "local", status: "active", passwordHash: await hashPassword(password) };
  t.mock.method(User, "findOne", () => ({ select: async () => user }));
  const sessions = t.mock.method(Session, "create", async () => [{}]);
  await assert.rejects(loginUser({ email: "user@example.com", password }), { code: "EMAIL_NOT_VERIFIED" });
  user.emailVerifiedAt = new Date();
  await assert.rejects(loginUser({ email: "user@example.com", password }), { code: "EMAIL_NOT_VERIFIED" });
  user.identityVerificationVersion = 1;
  user.googleId = "linked-provider";
  await assert.rejects(loginUser({ email: "user@example.com", password }), { code: "LINKED_PROVIDER_REQUIRED" });
  assert.equal(sessions.mock.callCount(), 0);
});

test("email verification requires the registration password and invalidates old sessions", async (t) => {
  const password = "TestPassword123!";
  const user = { _id: "000000000000000000000001", authProvider: "local", passwordHash: await hashPassword(password), save: async () => {} };
  t.mock.method(User, "findOne", () => ({ select: async () => user }));
  const revoke = t.mock.method(Session, "updateMany", async () => ({ modifiedCount: 1 }));
  await assert.rejects(verifyEmailWithToken("fixture", "WrongPassword123!"), { code: "VERIFICATION_PASSWORD_REQUIRED" });
  assert.equal(user.emailVerifiedAt, undefined);
  await verifyEmailWithToken("fixture", password);
  assert.ok(user.emailVerifiedAt);
  assert.equal(user.authVersion, 1);
  assert.equal(revoke.mock.callCount(), 1);
});

test("old or non-2FA access tokens are rejected for protected accounts", async (t) => {
  setEnvironment(t, { JWT_ACCESS_SECRET: "test-only-signing-key" });
  const id = "000000000000000000000001";
  const user = { status: "active", authProvider: "local", emailVerifiedAt: new Date(), identityVerificationVersion: 1, authVersion: 2, twoFactor: { enabled: true } };
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => user }) }));
  async function allowed(options) {
    const token = generateAccessToken({ userId: id, role: "user", ...options });
    let passed = false;
    const res = { status() { return this; }, json() { return this; } };
    await authenticate({ headers: { authorization: `Bearer ${token}` } }, res, () => { passed = true; });
    return passed;
  }
  assert.equal(await allowed({ authVersion: 1, twoFactorVerified: true }), false);
  assert.equal(await allowed({ authVersion: 2 }), false);
  assert.equal(await allowed({ authVersion: 2, twoFactorVerified: true }), true);
});

test("backup codes cannot be regenerated without a current factor", async (t) => {
  const user = { _id: "000000000000000000000001", status: "active", twoFactor: { enabled: true, backupCodes: [] } };
  t.mock.method(User, "findById", () => ({ select: async () => user }));
  await assert.rejects(regenerateBackupCodes(user._id, "000000"), { code: "INVALID_2FA_CODE" });
});

test("production email failures never print reset or verification tokens", async (t) => {
  setEnvironment(t, { NODE_ENV: "production", GMAIL_USER: "sender@gmail.com", GMAIL_CLIENT_ID: "test",
    GMAIL_CLIENT_SECRET: "test", GMAIL_REFRESH_TOKEN: "test" });
  const logs = [];
  for (const name of ["log", "warn", "error"]) t.mock.method(console, name, (...args) => logs.push(args.join(" ")));
  t.mock.method(globalThis, "fetch", async (url) => url.includes("oauth2.googleapis.com")
    ? Response.json({ access_token: "test-access-token" })
    : Response.json({ message: "rejected" }, { status: 500 }));
  assert.equal(await sendPasswordResetEmail({ email: "test@example.com", resetToken: "RESET_SECRET" }), false);
  assert.equal(await sendVerificationEmail({ email: "test@example.com", verificationToken: "VERIFY_SECRET" }), false);
  assert.doesNotMatch(logs.join(" "), /RESET_SECRET|VERIFY_SECRET/);
});

test("Gmail API sends verification and reset messages with the configured sender and links", async (t) => {
  setEnvironment(t, {
    NODE_ENV: "production", FRONTEND_URL: "https://meetmind.vercel.app",
    GMAIL_USER: "sender@gmail.com", GMAIL_CLIENT_ID: "test-client",
    GMAIL_CLIENT_SECRET: "test-secret", GMAIL_REFRESH_TOKEN: "test-refresh",
  });
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "https://oauth2.googleapis.com/token") {
      assert.equal(options.body.get("grant_type"), "refresh_token");
      assert.equal(options.body.get("refresh_token"), "test-refresh");
      return Response.json({ access_token: "test-access-token" });
    }
    assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(options.headers.Authorization, "Bearer test-access-token");
    const message = Buffer.from(JSON.parse(options.body).raw, "base64url").toString("utf8");
    const [headers, body] = message.split("\r\n\r\n");
    requests.push({ headers, html: Buffer.from(body, "base64").toString("utf8") });
    return Response.json({ id: "test-message" });
  });
  assert.equal(await sendVerificationEmail({ email: "user@example.com", verificationToken: "verify-fixture" }), true);
  assert.equal(await sendPasswordResetEmail({ email: "user@example.com", resetToken: "reset-fixture" }), true);
  assert.equal(requests.length, 2);
  for (const { headers } of requests) {
    assert.match(headers, /From: MeetMind <sender@gmail\.com>/);
    assert.match(headers, /To: user@example\.com/);
    assert.match(headers, /Content-Transfer-Encoding: base64/);
  }
  assert.match(requests[0].headers, /Subject: Verify your MeetMind account/);
  assert.ok(requests[0].html.includes("https://meetmind.vercel.app/verify-email?token=verify-fixture"));
  assert.match(requests[1].headers, /Subject: Reset your MeetMind password/);
  assert.ok(requests[1].html.includes("https://meetmind.vercel.app/reset-password?token=reset-fixture"));
});

test("production configuration and proxy settings fail closed", () => {
  assert.equal(parseTrustProxy("false"), false);
  assert.equal(parseTrustProxy("1"), 1);
  assert.deepEqual(parseTrustProxy("127.0.0.1, 10.0.0.0/8"), ["127.0.0.1", "10.0.0.0/8"]);
  assert.throws(() => parseTrustProxy("true"));
  const env = { NODE_ENV: "production", MONGODB_URI: "mongodb://localhost/test", JWT_ACCESS_SECRET: "x".repeat(32),
    FRONTEND_URL: "https://app.example.com", CLOUDINARY_CLOUD_NAME: "test", CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "test", GROQ_API_KEY: "test", GMAIL_USER: "sender@gmail.com",
    GMAIL_CLIENT_ID: "test", GMAIL_CLIENT_SECRET: "test", GMAIL_REFRESH_TOKEN: "test" };
  assert.doesNotThrow(() => validateEnvironment(env));
  assert.throws(() => validateEnvironment({ ...env, FRONTEND_URL: "http://localhost:3000" }));
  assert.throws(() => validateEnvironment({ ...env, JWT_ACCESS_SECRET: "short" }));
  assert.throws(() => validateEnvironment({ ...env, GMAIL_REFRESH_TOKEN: "" }), /GMAIL_REFRESH_TOKEN/);
  assert.throws(() => validateEnvironment({ ...env, GMAIL_USER: "invalid" }), /GMAIL_USER/);
});

test("daily usage reservation is atomic and resets at UTC midnight", async (t) => {
  const update = t.mock.method(User, "updateOne", async () => ({ matchedCount: 1 }));
  const now = new Date("2026-12-18T23:59:00Z");
  const result = await reserveDailyUsage("000000000000000000000001", "uploads", now);
  assert.equal(result.reserved, true);
  assert.equal(result.resetAt.toISOString(), "2026-12-19T00:00:00.000Z");
  const [filter, pipeline, options] = update.mock.calls[0].arguments;
  assert.equal(filter.status, "active");
  assert.ok(filter.$expr.$or);
  assert.ok(pipeline[0].$set["dailyUsage.uploads"]);
  assert.equal(options.updatePipeline, true);
  assert.equal(getDailyLimit("uploads", { DAILY_UPLOAD_LIMIT: "2" }), 2);
  assert.throws(() => getDailyLimit("uploads", { DAILY_UPLOAD_LIMIT: "0" }));
});

test("worker shutdown waits for active work and stops scheduling", async () => {
  let finish;
  let count = 0;
  const stop = startPollingWorker(() => { count++; return new Promise((resolve) => { finish = resolve; }); }, 1, "worker failed");
  await Promise.resolve();
  const stopped = stop();
  finish();
  await stopped;
  assert.equal(count, 1);
});


test("password reset verifies legacy local ownership and revokes sessions", async (t) => {
  const user = { _id: "000000000000000000000001", authProvider: "local", status: "active", emailVerifiedAt: new Date(), authVersion: 3, save: async () => {} };
  t.mock.method(User, "findOne", () => ({ select: async () => user }));
  const revoke = t.mock.method(Session, "updateMany", async () => ({ modifiedCount: 1 }));
  await resetPasswordWithToken({ token: "fixture", newPassword: "TestPassword123!" });
  assert.equal(user.identityVerificationVersion, 1);
  assert.equal(user.authVersion, 4);
  assert.equal(revoke.mock.callCount(), 1);
});

test("OAuth two-factor challenges issue verified sessions and reject stale challenges", async (t) => {
  setEnvironment(t, { JWT_ACCESS_SECRET: "test-only-signing-key" });
  const secret = generateBase32Secret();
  const user = { _id: "000000000000000000000001", status: "active", authProvider: "google", googleId: "google-id", emailVerifiedAt: new Date(), authVersion: 2, role: "user", twoFactor: { enabled: true, secret }, save: async () => {} };
  t.mock.method(User, "findById", () => ({ select: async () => user }));
  const create = t.mock.method(Session, "create", async () => [{}]);
  const token = generateTwoFactorChallengeToken(user._id, "google", 2);
  const result = await completeTwoFactorLogin({ twoFactorToken: token, code: generateTOTP(secret) });
  assert.equal(verifyAccessToken(result.accessToken).twoFactorVerified, true);
  assert.equal(create.mock.calls[0].arguments[0][0].authMethod, "google");
  user.authVersion++;
  await assert.rejects(completeTwoFactorLogin({ twoFactorToken: token, code: generateTOTP(secret) }), { code: "INVALID_USER" });
});

test("changing two-factor settings invalidates previous sessions", async (t) => {
  const secret = generateBase32Secret();
  const user = { _id: "000000000000000000000001", authVersion: 1, twoFactor: { enabled: false, tempSecret: secret }, save: async () => {} };
  t.mock.method(User, "findById", () => ({ select: async () => user }));
  const revoke = t.mock.method(Session, "updateMany", async () => ({ modifiedCount: 1 }));
  await verifyAndEnableTwoFactor(user._id, generateTOTP(secret));
  assert.equal(user.authVersion, 2);
  await disableTwoFactor(user._id, { code: generateTOTP(secret) });
  assert.equal(user.authVersion, 3);
  assert.equal(revoke.mock.callCount(), 2);
});


test("shared rate limits use isolated hashed keys and retry concurrent upserts", async (t) => {
  let calls = 0;
  const update = t.mock.method(RateLimitBucket, "findOneAndUpdate", () => {
    if (++calls === 1) throw Object.assign(new Error("duplicate"), { code: 11000 });
    return { lean: async () => ({ count: 2, expiresAt: new Date("2026-12-18T00:01:00Z") }) };
  });
  const result = await reserveRateLimitBucket("auth", "192.0.2.1", 60_000, 1, new Date("2026-12-18T00:00:00Z"));
  assert.equal(result.count, 2);
  assert.equal(calls, 2);
  const [filter, pipeline, options] = update.mock.calls[1].arguments;
  assert.match(filter._id, /^[a-f0-9]{64}$/);
  assert.ok(pipeline[0].$set.expiresAt);
  assert.equal(options.updatePipeline, true);
});

test("shared rate limiting rejects excess traffic and fails closed on store errors", async (t) => {
  let fail = false;
  t.mock.method(RateLimitBucket, "findOneAndUpdate", () => ({
    lean: async () => {
      if (fail) throw new Error("database unavailable");
      return { count: 2, expiresAt: new Date(Date.now() + 60_000) };
    },
  }));
  const limiter = createRateLimiter({ namespace: "test", max: 1, shared: true });
  let status;
  const res = { setHeader() {}, status(value) { status = value; return this; }, json() { return this; } };
  let nextError;
  await limiter({ ip: "192.0.2.1" }, res, (error) => { nextError = error; });
  assert.equal(status, 429);
  assert.equal(nextError, undefined);
  fail = true;
  await limiter({ ip: "192.0.2.1" }, res, (error) => { nextError = error; });
  assert.match(nextError.message, /database unavailable/);
});


test("auth reports the remaining cooldown and password recovery has independent limits", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const request = { ip: "192.0.2.15", body: { email: "recovery@example.com" } };
  async function run(limiter, req = request) {
    const result = { headers: {} };
    const res = {
      setHeader(name, value) { result.headers[name] = value; },
      status(value) { result.status = value; return this; },
      json(value) { result.body = value; },
    };
    await limiter(req, res, (error) => { if (error) throw error; result.status = 200; });
    return result;
  }

  for (let i = 0; i < 15; i++) assert.equal((await run(authRateLimiter)).status, 200);
  t.mock.timers.setTime(837_000);
  const blocked = await run(authRateLimiter);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers["Retry-After"], 63);
  assert.deepEqual(blocked.body, {
    success: false,
    message: "Too many authentication attempts. Try again in 1 minute and 3 seconds.",
    retryAfterSeconds: 63,
  });

  for (let i = 0; i < 10; i++) assert.equal((await run(forgotPasswordIpLimiter)).status, 200);
  assert.equal((await run(forgotPasswordIpLimiter)).status, 429);
  for (let i = 0; i < 3; i++) assert.equal((await run(forgotPasswordEmailLimiter)).status, 200);
  assert.equal((await run(forgotPasswordEmailLimiter, { ...request, ip: "192.0.2.16" })).status, 429);
  assert.equal((await run(resetPasswordRateLimiter)).status, 200);
});

test("production requires a transaction-capable MongoDB topology", () => {
  assert.equal(supportsTransactions({ logicalSessionTimeoutMinutes: 30 }), false);
  assert.equal(supportsTransactions({ setName: "rs0", logicalSessionTimeoutMinutes: 30 }), true);
  assert.equal(supportsTransactions({ msg: "isdbgrid", logicalSessionTimeoutMinutes: 30 }), true);
  assert.equal(supportsTransactions({ setName: "rs0" }), false);
});
