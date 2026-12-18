// Older accounts may have been linked automatically by email. Only a sign-in
// from the linked provider may access those accounts until ownership is resolved.
export function isAllowedAuthMethod(user, method = "local") {
  if (!user?.emailVerifiedAt) return false;
  if (method === "local") {
    return user.authProvider === "local" && user.identityVerificationVersion === 1 && !user.googleId && !user.githubId;
  }
  return (method === "google" && Boolean(user.googleId)) ||
    (method === "github" && Boolean(user.githubId));
}

export function sessionAuthMethod(user, method) {
  // Existing provider-only sessions predate the authMethod field.
  return method || (user.authProvider !== "local" ? user.authProvider : "local");
}
