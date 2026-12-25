import crypto from "node:crypto";

const DEFAULT_SCRYPT_N = 16384;
const DEFAULT_SCRYPT_R = 8;
const DEFAULT_SCRYPT_P = 1;
const DEFAULT_KEYLEN = 64;
const MAX_SCRYPT_MEM = 64 * 1024 * 1024;

/**
 * Hashes a secret (admin password or client demo passcode) using scrypt with
 * colon delimiters (`scrypt:N:r:p:saltHex:keyHex`) so the string contains no
 * `$` characters that Docker Compose or shell `.env` parsers might interpolate.
 */
export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, DEFAULT_KEYLEN, {
    N: DEFAULT_SCRYPT_N,
    r: DEFAULT_SCRYPT_R,
    p: DEFAULT_SCRYPT_P,
    maxmem: MAX_SCRYPT_MEM,
  });
  return `scrypt:${DEFAULT_SCRYPT_N}:${DEFAULT_SCRYPT_R}:${DEFAULT_SCRYPT_P}:${salt}:${derived.toString("hex")}`;
}

/**
 * Verifies a plaintext password/passcode against a stored scrypt hash in
 * constant time. Supports both `scrypt:N:r:p:salt:hash`, `scrypt$N$r$p$salt$hash`,
 * and short `scrypt:salt:hash` / `scrypt$salt$hash` formats.
 */
export function verifySecret(plain: string, storedHash: string): boolean {
  const trimmed = storedHash.trim();
  if (!trimmed) return false;

  const delimiter = trimmed.startsWith("scrypt:")
    ? ":"
    : trimmed.startsWith("scrypt$")
      ? "$"
      : null;
  if (!delimiter) return false;

  const parts = trimmed.split(delimiter);
  let N = DEFAULT_SCRYPT_N;
  let r = DEFAULT_SCRYPT_R;
  let p = DEFAULT_SCRYPT_P;
  let salt = "";
  let expectedHex = "";

  if (parts.length === 6) {
    N = Number(parts[1]);
    r = Number(parts[2]);
    p = Number(parts[3]);
    salt = parts[4];
    expectedHex = parts[5];
  } else if (parts.length === 3) {
    salt = parts[1];
    expectedHex = parts[2];
  } else {
    return false;
  }

  if (
    !Number.isInteger(N) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    N < 1024 ||
    N > 131072 ||
    r < 1 ||
    r > 32 ||
    p < 1 ||
    p > 16 ||
    !salt ||
    !/^[0-9a-fA-F]+$/.test(expectedHex) ||
    expectedHex.length % 2 !== 0
  ) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (expectedBuf.length < 16 || expectedBuf.length > 128) {
    return false;
  }

  try {
    const derived = crypto.scryptSync(plain, salt, expectedBuf.length, {
      N,
      r,
      p,
      maxmem: MAX_SCRYPT_MEM,
    });
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

/**
 * Constant-time equality for arbitrary strings via fixed-length SHA-256 digests.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const aHash = crypto.createHash("sha256").update(a, "utf8").digest();
  const bHash = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function hmacHex(value: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(value, "utf8")
    .digest("hex");
}

export function signValue(payload: string, secret: string): string {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySignedValue(
  signed: string,
  secret: string
): string | null {
  const dotIdx = signed.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === signed.length - 1) return null;

  const payload = signed.slice(0, dotIdx);
  const providedSig = signed.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? payload : null;
}

export function randomTokenHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}
