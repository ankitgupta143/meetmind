import crypto from "node:crypto";
import QRCode from "qrcode";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Encode a buffer into an RFC 4648 Base32 string
 */
export function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

/**
 * Decode an RFC 4648 Base32 string into a Buffer
 */
export function base32Decode(base32) {
  let bits = 0;
  let value = 0;
  const bytes = [];
  const clean = base32.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");

  for (let i = 0; i < clean.length; i++) {
    const val = BASE32_ALPHABET.indexOf(clean[i]);
    if (val === -1) {
      throw new Error(`Invalid Base32 character: ${clean[i]}`);
    }
    value = (value << 5) | val;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * Generate a cryptographically secure Base32 secret for TOTP (default 20 bytes = 160 bits)
 */
export function generateBase32Secret(byteLength = 20) {
  const randomBytes = crypto.randomBytes(byteLength);
  return base32Encode(randomBytes);
}

/**
 * Generate standard 6-digit TOTP code for a given timestamp (RFC 6238)
 */
export function generateTOTP(secret, timeInSeconds = Math.floor(Date.now() / 1000)) {
  const secretBuffer = typeof secret === "string" ? base32Decode(secret) : secret;
  const counter = Math.floor(timeInSeconds / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac("sha1", secretBuffer).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return (binary % 1000000).toString().padStart(6, "0");
}

/**
 * Verify a 6-digit TOTP code with time-drift tolerance (default window = 1 step = +/- 30 seconds)
 */
export function verifyTOTP(secret, userCode, window = 1) {
  if (!userCode || typeof userCode !== "string") return false;
  const normalizedCode = userCode.trim().replace(/\s+/g, "");
  if (normalizedCode.length !== 6 || !/^\d{6}$/.test(normalizedCode)) return false;

  const currentSeconds = Math.floor(Date.now() / 1000);

  for (let i = -window; i <= window; i++) {
    const testTime = currentSeconds + i * 30;
    const generated = generateTOTP(secret, testTime);
    if (crypto.timingSafeEqual(Buffer.from(generated), Buffer.from(normalizedCode))) {
      return true;
    }
  }

  return false;
}

/**
 * Generate 8 emergency one-time recovery backup codes
 */
export function generateBackupCodes(count = 8) {
  const plainCodes = [];
  const hashedCodes = [];

  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    const codeHash = crypto.createHash("sha256").update(formatted).digest("hex");

    plainCodes.push(formatted);
    hashedCodes.push({ codeHash, usedAt: null });
  }

  return { plainCodes, hashedCodes };
}

/**
 * Generate PNG Data URL for standard otpauth:// URI
 */
export async function generateQRCodeDataUrl(otpauthUrl) {
  return await QRCode.toDataURL(otpauthUrl, {
    margin: 2,
    width: 250,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });
}
