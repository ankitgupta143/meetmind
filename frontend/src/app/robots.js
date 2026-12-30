const BASE_URL = "https://meetmind-ai-notes.vercel.app";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms"],
        disallow: [
          "/dashboard",
          "/meetings",
          "/settings",
          "/profile",
          "/workspace",
          "/ai-assistant",
          "/search",
          "/onboarding",
          "/integrations",
          "/auth",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-email",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
