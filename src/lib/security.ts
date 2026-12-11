import crypto from "crypto";
import bcrypt from "bcryptjs";
import type { ItemPhotoRecord, ItemRecord, SafeUser, UserRecord } from "./db/types";

const BCRYPT_ROUNDS = 10;

function getAnswerPepper(): string {
  return (
    process.env.SECURITY_ANSWER_PEPPER ||
    "dawwar_default_dev_pepper_do_not_use_in_prod"
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Normalize Arabic/Latin text before hashing security question answers:
 * - Trim and collapse spaces
 * - Lowercase Latin letters
 * - Unify Arabic Alef, Ta Marbuta, Ya/Alef Maqsura and strip tashkeel
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ");
}

export function hashSecurityAnswer(rawAnswer: string): string {
  const normalized = normalizeAnswer(rawAnswer);
  return crypto
    .createHmac("sha256", getAnswerPepper())
    .update(normalized, "utf8")
    .digest("hex");
}

export function verifySecurityAnswer(
  rawAttempt: string,
  storedHash: string
): boolean {
  const candidate = hashSecurityAnswer(rawAttempt);
  const bufA = Buffer.from(candidate, "hex");
  const bufB = Buffer.from(storedHash, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generatePickupCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function generateQrToken(): string {
  return `DW-${crypto.randomBytes(12).toString("hex").toUpperCase()}`;
}

export function toSafeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    location: user.location,
    collectionPointId: user.collectionPointId ?? null,
    createdAt: user.createdAt,
  };
}

export function redactSensitiveItem(
  item: ItemRecord,
  photos: ItemPhotoRecord[],
  canRevealSensitive: boolean
) {
  const sortedPhotos = [...photos].sort((a, b) => a.order - b.order);
  if (canRevealSensitive) {
    return {
      ...item,
      sensitiveUnlocked: true,
      photos: sortedPhotos,
    };
  }
  return {
    ...item,
    marks: "",
    serialHint: "",
    sensitiveUnlocked: false,
    photos: sortedPhotos.slice(0, 1), // Full photo gallery stays hidden until verified
    totalPhotoCount: sortedPhotos.length,
  };
}

// ======================================================
// In-Memory Sliding-Window Rate Limiter (Login & Claims)
// ======================================================
interface RateBucket {
  timestamps: number[];
}

const globalForRate = globalThis as unknown as {
  __dawwarRateLimits?: Map<string, RateBucket>;
};

const buckets =
  globalForRate.__dawwarRateLimits ??
  (globalForRate.__dawwarRateLimits = new Map<string, RateBucket>());

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}
