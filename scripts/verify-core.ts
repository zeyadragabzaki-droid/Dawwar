import assert from "node:assert/strict";
import {
  generatePickupCode,
  generateQrToken,
  hashPassword,
  hashSecurityAnswer,
  normalizeAnswer,
  verifyPassword,
  verifySecurityAnswer,
} from "../src/lib/security";
import { computeMatchScore } from "../src/lib/matching";
import { readDb } from "../src/lib/db";
import type { ItemRecord } from "../src/lib/db/types";

async function main() {
  console.log("Running Dawwar core business rules verification...");

  // 1. Password hashing & verification
  const hash = await hashPassword("Dawwar@2025");
  assert.equal(await verifyPassword("Dawwar@2025", hash), true, "Valid password must verify");
  assert.equal(await verifyPassword("WrongPassword", hash), false, "Invalid password must fail");

  // 2. Arabic + Latin security answer normalization & HMAC verification
  assert.equal(normalizeAnswer("  أحمَد   محمّد  "), "احمد محمد");
  assert.equal(normalizeAnswer("مدينة نصر"), "مدينه نصر");
  const answerHash = hashSecurityAnswer("أحمد محمد - القاهرة");
  assert.equal(verifySecurityAnswer("احمد محمد - القاهره", answerHash), true, "Normalized Arabic answer must match");
  assert.equal(verifySecurityAnswer("خالد علي", answerHash), false, "Wrong answer must fail");

  const latinHash = hashSecurityAnswer("iPhone 14 Blue");
  assert.equal(verifySecurityAnswer("  iphone 14 blue ", latinHash), true, "Case-insensitive Latin answer must match");

  // 3. Pickup code & QR token format
  const code = generatePickupCode();
  assert.match(code, /^\d{6}$/, "Pickup code must be 6 digits");
  const qr = generateQrToken();
  assert.ok(qr.startsWith("DW-"), "QR token must start with DW-");

  // 4. Weighted matching algorithm (40% category + 25% location + 15% date + 20% keywords)
  const lostWallet: ItemRecord = {
    id: "test-lost-1",
    referenceCode: "DW-T1",
    type: "lost",
    ownerId: "u1",
    title: "محفظة جلد سوداء في مترو السادات",
    category: "محفظة",
    description: "محفظة جلد طبيعي سوداء تحتوي على بطاقة رقم قومي",
    color: "أسود",
    marks: "خدش بسيط",
    locationText: "محطة مترو السادات",
    lat: 30.0444,
    lng: 31.2357,
    dateEvent: "2026-05-01T12:00:00.000Z",
    status: "lost",
    collectionPointId: null,
    handoverMode: "collection_point",
    storageSlot: null,
    createdAt: "2026-05-01T13:00:00.000Z",
  };

  const foundWallet: ItemRecord = {
    ...lostWallet,
    id: "test-found-1",
    referenceCode: "DW-T2",
    type: "found",
    ownerId: "u2",
    title: "محفظة جلد سوداء تم العثور عليها",
    description: "محفظة جلد سوداء وبها بطاقة رقم قومي قرب محطة السادات",
    dateEvent: "2026-05-01T15:00:00.000Z",
    status: "found",
  };

  const unrelatedKeys: ItemRecord = {
    ...lostWallet,
    id: "test-found-2",
    referenceCode: "DW-T3",
    type: "found",
    ownerId: "u3",
    title: "مفاتيح سيارة بميدالية",
    category: "مفاتيح",
    description: "ميدالية مفاتيح فضية",
    color: "فضي",
    locationText: "مول مصر",
    lat: 29.9729,
    lng: 30.9794,
    dateEvent: "2026-04-01T10:00:00.000Z",
    status: "found",
  };

  const highMatch = computeMatchScore(lostWallet, foundWallet);
  assert.ok(highMatch.score >= 60, `Expected high match >= 60%, got ${highMatch.score}%`);
  assert.equal(highMatch.categoryScore, 40);

  const lowMatch = computeMatchScore(lostWallet, unrelatedKeys);
  assert.ok(lowMatch.score < 60, `Expected low match < 60%, got ${lowMatch.score}%`);

  // 5. Seeded local database integrity
  process.env.DATA_DRIVER = "local";
  const db = await readDb();
  assert.ok(db.users.length >= 4, "Seeded DB must contain demo users");
  assert.ok(db.items.length >= 5, "Seeded DB must contain demo items");
  assert.ok(db.collectionPoints.length >= 4, "Seeded DB must contain collection points");
  assert.ok(
    db.handovers.some((h) => h.pickupCode === "482915" && h.qrToken === "DW-HANDOVER-482915"),
    "Seeded DB must contain demo handover 482915"
  );

  console.log(`All checks passed! (High match: ${highMatch.score}%, Low match: ${lowMatch.score}%)`);
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
