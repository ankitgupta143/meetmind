/**
 * Transactional Email Service for MeetMind
 * Sends through the Gmail API with a local development console fallback.
 */

import { z } from "zod";

const emailAddress = z.email();

async function sendGmailEmail({ email, subject, html, fallback }) {
  const { GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env;
  const credentials = [GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN];
  if (credentials.every((value) => !value?.trim()) && process.env.NODE_ENV === "development") {
    fallback("Gmail API credentials are not configured.");
    return true;
  }
  if (credentials.some((value) => !value?.trim())) {
    console.error("[EmailService] Gmail API credentials are incomplete.");
    return false;
  }

  try {
    if (!emailAddress.safeParse(GMAIL_USER).success || !emailAddress.safeParse(email).success) {
      console.error("[EmailService] Invalid sender or recipient address.");
      return false;
    }
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: GMAIL_CLIENT_ID,
        client_secret: GMAIL_CLIENT_SECRET,
        refresh_token: GMAIL_REFRESH_TOKEN,
        grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!tokenResponse.ok) {
      console.warn(`[EmailService] Gmail authorization failed (HTTP ${tokenResponse.status}).`);
      fallback("Gmail authorization failed.");
      return false;
    }
    const { access_token: accessToken } = await tokenResponse.json();
    if (typeof accessToken !== "string" || !accessToken) {
      console.error("[EmailService] Gmail authorization returned no access token.");
      return false;
    }

    const encodedHtml = Buffer.from(html, "utf8").toString("base64").match(/.{1,76}/g).join("\r\n");
    const message = [
      `From: MeetMind <${GMAIL_USER}>`,
      `To: ${email}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      encodedHtml,
    ].join("\r\n");

    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw: Buffer.from(message, "utf8").toString("base64url") }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      console.warn(`[EmailService] Gmail rejected delivery (HTTP ${response.status}).`);
      fallback("Gmail rejected delivery.");
      return false;
    }
    console.log("[EmailService] Gmail accepted account email for delivery.");
    return true;
  } catch {
    console.error("[EmailService] Gmail API request failed.");
    fallback("Gmail API request failed.");
    return false;
  }
}

function printDevFallback(email, resetToken, resetLink, reason = null) {
  if (process.env.NODE_ENV !== "development") return;
  console.log("\n=======================================================");
  console.log("       📧 [DEV EMAIL SIMULATOR] PASSWORD RESET          ");
  console.log("=======================================================");
  if (reason) {
    console.log(`ℹ️  Notice:    ${reason}`);
  }
  console.log(`Recipient:   ${email}`);
  console.log(`Reset Token: ${resetToken}`);
  console.log(`Reset Link:  ${resetLink}`);
  console.log("=======================================================\n");
}

function printDevVerificationFallback(email, verifyToken, verifyLink, reason = null) {
  if (process.env.NODE_ENV !== "development") return;
  console.log("\n=======================================================");
  console.log("       📧 [DEV EMAIL SIMULATOR] EMAIL VERIFICATION      ");
  console.log("=======================================================");
  if (reason) {
    console.log(`ℹ️  Notice:    ${reason}`);
  }
  console.log(`Recipient:   ${email}`);
  console.log(`Token:       ${verifyToken}`);
  console.log(`Verify Link: ${verifyLink}`);
  console.log("=======================================================\n");
}

export async function sendPasswordResetEmail({ email, name, resetToken }) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
  const userDisplayName = name ? name.trim() : "there";

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your MeetMind Password</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #f3f4f6; margin: 0; padding: 24px; }
        .container { max-width: 520px; margin: 0 auto; background: #0f172a; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 36px 32px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }
        .logo { font-size: 20px; font-weight: 800; color: #818cf8; margin-bottom: 24px; display: inline-block; text-decoration: none; }
        h1 { font-size: 22px; font-weight: 700; color: #ffffff; margin-top: 0; margin-bottom: 16px; }
        p { font-size: 14px; line-height: 1.6; color: #94a3b8; margin-bottom: 24px; }
        .button { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 10px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4); }
        .notice { font-size: 12px; color: #64748b; margin-top: 28px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 16px; }
        .link-text { word-break: break-all; color: #818cf8; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">✨ MeetMind</div>
        <h1>Password Reset Request</h1>
        <p>Hi ${userDisplayName},</p>
        <p>We received a request to reset the password for your MeetMind account (<strong>${email}</strong>). Click the button below to choose a new password:</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${resetLink}" class="button" target="_blank">Reset Password</a>
        </p>
        <p>This password reset link will expire in <strong>1 hour</strong>. If you did not request a password reset, you can safely ignore this email — your account remains completely secure.</p>
        <div class="notice">
          If the button above does not work, copy and paste this URL into your browser:<br>
          <span class="link-text">${resetLink}</span>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendGmailEmail({
    email,
    subject: "Reset your MeetMind password",
    html: emailHtml,
    fallback: (reason) => printDevFallback(email, resetToken, resetLink, reason),
  });
}

export async function sendVerificationEmail({ email, name, verificationToken }) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
  const verifyLink = `${frontendUrl}/verify-email?token=${encodeURIComponent(verificationToken)}`;
  const userDisplayName = name ? name.trim() : "there";

  const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your MeetMind Account</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #f3f4f6; margin: 0; padding: 24px; }
        .container { max-width: 520px; margin: 0 auto; background: #0f172a; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 36px 32px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }
        .logo { font-size: 20px; font-weight: 800; color: #818cf8; margin-bottom: 24px; display: inline-block; text-decoration: none; }
        h1 { font-size: 22px; font-weight: 700; color: #ffffff; margin-top: 0; margin-bottom: 16px; }
        p { font-size: 14px; line-height: 1.6; color: #94a3b8; margin-bottom: 24px; }
        .button { display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff !important; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 28px; border-radius: 10px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4); }
        .notice { font-size: 12px; color: #64748b; margin-top: 28px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 16px; }
        .link-text { word-break: break-all; color: #818cf8; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">✨ MeetMind</div>
        <h1>Welcome to MeetMind!</h1>
        <p>Hi ${userDisplayName},</p>
        <p>Thank you for signing up. Please click the button below to verify your email address (<strong>${email}</strong>) and activate your meeting intelligence workspace:</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${verifyLink}" class="button" target="_blank">Activate Account</a>
        </p>
        <p>This verification link will remain active for <strong>24 hours</strong>. If you did not create a MeetMind account, you can safely ignore this message.</p>
        <div class="notice">
          If the button above does not work, copy and paste this URL into your browser:<br>
          <span class="link-text">${verifyLink}</span>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendGmailEmail({
    email,
    subject: "Verify your MeetMind account",
    html: emailHtml,
    fallback: (reason) => printDevVerificationFallback(email, verificationToken, verifyLink, reason),
  });
}
