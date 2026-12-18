import { isIP } from "node:net";
import { z } from "zod";
import { getDailyLimit } from "../services/usageQuota.service.js";

export function parseTrustProxy(value) {
  const setting = (value || "false").trim();
  if (setting === "false" || setting === "0") return false;
  if (/^[1-9]\d?$/.test(setting)) return Number(setting);
  const addresses = setting.split(",").map((part) => part.trim());
  if (addresses.every((part) => {
    const [address, bits, ...extra] = part.split("/");
    const version = isIP(address);
    return version && !extra.length && (bits === undefined ||
      (/^\d+$/.test(bits) && Number(bits) <= (version === 4 ? 32 : 128)));
  })) return addresses;
  throw new Error("TRUST_PROXY must be false, a hop count, or a comma-separated list of IP addresses/CIDRs.");
}

export function validateEnvironment(env = process.env) {
  if (!["development", "test", "production"].includes(env.NODE_ENV)) {
    throw new Error("NODE_ENV must be development, test, or production.");
  }
  const required = ["MONGODB_URI", "JWT_ACCESS_SECRET"];
  if (env.NODE_ENV === "production") {
    required.push("FRONTEND_URL", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY",
      "CLOUDINARY_API_SECRET", "GROQ_API_KEY", "GMAIL_USER",
      "GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN");
  }
  const missing = required.filter((key) => !env[key]?.trim());
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  if (!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI)) throw new Error("MONGODB_URI must be a MongoDB URI.");
  parseTrustProxy(env.TRUST_PROXY);
  for (const kind of ["uploads", "processing", "assistant"]) getDailyLimit(kind, env);
  if (env.NODE_ENV === "production") {
    if (Buffer.byteLength(env.JWT_ACCESS_SECRET) < 32 || /^(your_|test-only|change.?me)/i.test(env.JWT_ACCESS_SECRET)) {
      throw new Error("JWT_ACCESS_SECRET must be a strong secret of at least 32 bytes.");
    }
    const requireHttps = (key, originOnly = false) => {
      let url;
      try { url = new URL(env[key]); } catch { throw new Error(`${key} must be a valid HTTPS URL.`); }
      if (url.protocol !== "https:" || url.username || url.password ||
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
          (originOnly && (url.pathname !== "/" || url.search || url.hash))) {
        throw new Error(`${key} must be a public HTTPS ${originOnly ? "origin" : "URL"}.`);
      }
    };
    requireHttps("FRONTEND_URL", true);
    if (!z.email().safeParse(env.GMAIL_USER).success) {
      throw new Error("GMAIL_USER must be a valid email address.");
    }
    for (const provider of ["GOOGLE", "GITHUB"]) {
      const keys = [`${provider}_CLIENT_ID`, `${provider}_CLIENT_SECRET`, `${provider}_CALLBACK_URL`];
      if (keys.some((key) => env[key]?.trim())) {
        if (keys.some((key) => !env[key]?.trim())) throw new Error(`${provider} OAuth configuration is incomplete.`);
        requireHttps(`${provider}_CALLBACK_URL`);
      }
    }
  }
}
