import api from "@/lib/api";

/**
 * Update user settings in MongoDB
 * @param {Object} settings - Granular settings object
 */
export async function updateSettingsApi(settings) {
  const response = await api.patch("/users/me/settings", settings);
  return response.data?.data?.user;
}

/**
 * Change authenticated user's password
 * @param {Object} payload - { currentPassword, newPassword, confirmPassword }
 */
export async function changePasswordApi(payload) {
  const response = await api.post("/auth/change-password", payload);
  return response.data;
}

/**
 * Fetch all active sessions for the current user
 */
export async function fetchActiveSessionsApi() {
  const response = await api.get("/auth/sessions");
  return response.data?.data?.sessions || [];
}

/**
 * Revoke a specific session
 * @param {string} sessionId
 */
export async function revokeSessionApi(sessionId) {
  const response = await api.delete(`/auth/sessions/${sessionId}`);
  return response.data;
}

/**
 * Revoke all other active sessions except current
 */
export async function revokeAllOtherSessionsApi() {
  const response = await api.delete("/auth/sessions");
  return response.data;
}

/**
 * Fetch 2FA status for the current user
 */
export async function fetchTwoFactorStatusApi() {
  const response = await api.get("/auth/2fa/status");
  return response.data?.data;
}

/**
 * Initialize 2FA setup (returns secret, otpauthUrl, qrCode, backupCodes)
 */
export async function setupTwoFactorApi() {
  const response = await api.post("/auth/2fa/setup");
  return response.data?.data;
}

/**
 * Verify 6-digit TOTP code and enable 2FA
 * @param {string} code
 */
export async function verifyAndEnableTwoFactorApi(code) {
  const response = await api.post("/auth/2fa/verify", { code });
  return response.data;
}

/**
 * Disable 2FA
 * @param {Object} payload - { password, code }
 */
export async function disableTwoFactorApi(payload) {
  const response = await api.post("/auth/2fa/disable", payload);
  return response.data;
}

/**
 * Regenerate fresh emergency backup codes
 */
export async function regenerateBackupCodesApi(code) {
  const response = await api.post("/auth/2fa/backup-codes/regenerate", { code });
  return response.data?.data;
}

/**
 * Permanently delete the authenticated user's account and workspace data
 */
export async function deleteAccountApi({ confirmation, password }) {
  const response = await api.delete("/users/me", {
    data: { confirmation, password },
  });
  return response.data;
}


