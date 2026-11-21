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

