import type { ItemRecord } from "./db/types";
import { haversineKm } from "./format";

export interface MatchBreakdown {
  score: number; // 0-100 integer
  categoryScore: number; // max 40
  locationScore: number; // max 25
  dateScore: number; // max 15
  keywordScore: number; // max 20
}

const ARABIC_STOPWORDS = new Set([
  "في",
  "من",
  "على",
  "الى",
  "إلى",
  "عن",
  "مع",
  "تم",
  "تمت",
  "غرض",
  "اشياء",
  "شيء",
  "مفقود",
  "معثور",
  "عليه",
  "بالقرب",
  "عند",
  "بجوار",
  "داخل",
  "خارج",
  "هذا",
  "هذه",
  "الذي",
  "التي",
  "لون",
]);

export function tokenizeArabicText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");

  const tokens = normalized
    .split(/\s+/)
    .map((t) => (t.startsWith("ال") && t.length > 3 ? t.slice(2) : t))
    .filter((t) => t.length >= 2 && !ARABIC_STOPWORDS.has(t));

  return Array.from(new Set(tokens));
}

/**
 * Weighted matching algorithm:
 * - Category match: 40%
 * - Location proximity / text overlap: 25%
 * - Date proximity: 15%
 * - Shared keywords (title + description + color): 20%
 */
export function computeMatchScore(
  source: ItemRecord,
  candidate: ItemRecord
): MatchBreakdown {
  // 1. Category (40%)
  const categoryScore = source.category === candidate.category ? 40 : 0;

  // 2. Location (25%)
  let locationScore = 0;
  if (
    typeof source.lat === "number" &&
    typeof source.lng === "number" &&
    typeof candidate.lat === "number" &&
    typeof candidate.lng === "number" &&
    (source.lat !== 0 || source.lng !== 0) &&
    (candidate.lat !== 0 || candidate.lng !== 0)
  ) {
    const dist = haversineKm(source.lat, source.lng, candidate.lat, candidate.lng);
    if (dist <= 1) locationScore = 25;
    else if (dist <= 3) locationScore = 22;
    else if (dist <= 7) locationScore = 17;
    else if (dist <= 15) locationScore = 11;
    else if (dist <= 30) locationScore = 5;
  } else {
    const locA = tokenizeArabicText(source.locationText);
    const locB = new Set(tokenizeArabicText(candidate.locationText));
    const overlap = locA.filter((t) => locB.has(t)).length;
    if (overlap > 0) {
      locationScore = Math.min(25, Math.round((overlap / Math.max(1, locA.length)) * 25));
    }
  }

  // 3. Date proximity (15%)
  let dateScore = 0;
  const d1 = new Date(source.dateEvent).getTime();
  const d2 = new Date(candidate.dateEvent).getTime();
  if (!Number.isNaN(d1) && !Number.isNaN(d2)) {
    const diffDays = Math.abs(d1 - d2) / (1000 * 60 * 60 * 24);
    if (diffDays <= 1) dateScore = 15;
    else if (diffDays <= 3) dateScore = 12;
    else if (diffDays <= 7) dateScore = 9;
    else if (diffDays <= 14) dateScore = 5;
    else if (diffDays <= 30) dateScore = 2;
  }

  // 4. Shared keywords in title / description / color (20%)
  const tokensA = tokenizeArabicText(
    `${source.title} ${source.description} ${source.color}`
  );
  const tokensB = tokenizeArabicText(
    `${candidate.title} ${candidate.description} ${candidate.color}`
  );
  let keywordScore = 0;
  if (tokensA.length > 0 && tokensB.length > 0) {
    const setB = new Set(tokensB);
    const intersection = tokensA.filter((t) => setB.has(t)).length;
    const union = new Set([...tokensA, ...tokensB]).size;
    const jaccard = intersection / Math.max(1, union);
    // Boost slightly when multiple high-signal tokens overlap
    const coverage = intersection / Math.min(tokensA.length, tokensB.length);
    const blended = Math.min(1, jaccard * 0.65 + coverage * 0.55);
    keywordScore = Math.round(blended * 20);
  }

  const score = Math.min(
    100,
    categoryScore + locationScore + dateScore + keywordScore
  );

  return {
    score,
    categoryScore,
    locationScore,
    dateScore,
    keywordScore,
  };
}

export function findMatchesForItem(
  target: ItemRecord,
  allItems: ItemRecord[],
  minScore = 40
): Array<{ item: ItemRecord; breakdown: MatchBreakdown }> {
  const oppositeType = target.type === "lost" ? "found" : "lost";
  return allItems
    .filter(
      (item) =>
        item.id !== target.id &&
        item.type === oppositeType &&
        item.status !== "returned" &&
        item.status !== "rejected"
    )
    .map((item) => ({
      item,
      breakdown: computeMatchScore(target, item),
    }))
    .filter((entry) => entry.breakdown.score >= minScore)
    .sort((a, b) => b.breakdown.score - a.breakdown.score);
}
