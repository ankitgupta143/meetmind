import api from "@/lib/api";

/**
 * Persist user onboarding preferences and mark onboarding complete in MongoDB
 * @param {Object} payload - { role, platform, connectedApps }
 */
export async function completeOnboardingApi(payload) {
  const response = await api.post("/users/me/onboarding", payload);
  return response.data?.data?.user;
}

/**
 * Upload the user's first meeting recording during onboarding
 * @param {File} file - Audio or video recording file (<= 25 MB)
 * @param {Function} onProgress - Progress callback with percentage (0-100)
 */
export async function uploadFirstMeetingApi(file, onProgress) {
  const formData = new FormData();
  formData.append("recording", file);

  const response = await api.post("/meetings", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    },
  });

  return response.data?.data?.meeting;
}
