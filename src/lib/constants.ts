export type UserRole = "owner" | "finder" | "staff" | "admin";
export type UserStatus = "active" | "suspended";
export type ItemType = "lost" | "found";
export type ItemStatus =
  | "lost"
  | "found"
  | "matched"
  | "pending_verification"
  | "returned"
  | "rejected";
export type HandoverMode = "collection_point" | "keep_with_finder";
export type ClaimStatus = "pending" | "approved" | "rejected";
export type FraudReportStatus = "pending" | "resolved" | "dismissed";

export interface CategoryOption {
  id: string;
  label: string;
  pluralLabel: string;
}

export const ITEM_CATEGORIES: CategoryOption[] = [
  { id: "wallet", label: "محفظة", pluralLabel: "محافظ" },
  { id: "phone", label: "هاتف", pluralLabel: "هواتف" },
  { id: "keys", label: "مفاتيح", pluralLabel: "مفاتيح" },
  { id: "bag", label: "حقيبة", pluralLabel: "حقائب" },
  { id: "documents", label: "مستندات", pluralLabel: "وثائق رسمية" },
  { id: "other", label: "أخرى", pluralLabel: "أخرى" },
];

export interface ColorOption {
  id: string;
  label: string;
  hex: string;
}

export const ITEM_COLORS: ColorOption[] = [
  { id: "أسود", label: "أسود", hex: "#131B2E" },
  { id: "فضي", label: "فضي", hex: "#D2D9F4" },
  { id: "أزرق", label: "أزرق", hex: "#3730A3" },
  { id: "ذهبي", label: "ذهبي", hex: "#FEA619" },
  { id: "بني", label: "بني", hex: "#7C4A2D" },
  { id: "رمادي", label: "رمادي", hex: "#6B7280" },
];

export const EGYPT_LOCATIONS = [
  { name: "محطة مترو السادات", area: "ميدان التحرير، القاهرة", lat: 30.0444, lng: 31.2357 },
  { name: "محطة رمسيس", area: "وسط البلد، القاهرة", lat: 30.0631, lng: 31.2468 },
  { name: "سيتي ستارز", area: "مدينة نصر، القاهرة", lat: 30.0729, lng: 31.3458 },
  { name: "جامعة القاهرة", area: "الجيزة", lat: 30.0273, lng: 31.2086 },
  { name: "مطار القاهرة الدولي المبنى 3", area: "مصر الجديدة، القاهرة", lat: 30.1128, lng: 31.3999 },
  { name: "مول مصر", area: "6 أكتوبر، الجيزة", lat: 29.9722, lng: 31.0167 },
];

export const STATUS_LABELS: Record<
  ItemStatus,
  { label: string; bg: string; text: string; border?: string }
> = {
  lost: {
    label: "مفقود",
    bg: "bg-[#FFDAD6]",
    text: "text-[#93000A]",
  },
  found: {
    label: "تم العثور عليه",
    bg: "bg-[#E2DFFF]",
    text: "text-[#0F0069]",
  },
  matched: {
    label: "مطابقة محتملة",
    bg: "bg-[#FFDDB8]",
    text: "text-[#653E00]",
  },
  pending_verification: {
    label: "قيد التحقق",
    bg: "bg-[#FFDDB8]",
    text: "text-[#653E00]",
  },
  returned: {
    label: "تم التسليم",
    bg: "bg-[#DCFCE7]",
    text: "text-[#166534]",
  },
  rejected: {
    label: "مرفوض",
    bg: "bg-[#FFDAD6]",
    text: "text-[#93000A]",
  },
};

export const CATEGORY_LABEL_MAP: Record<string, string> = Object.fromEntries(
  ITEM_CATEGORIES.map((c) => [c.id, c.label])
);

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "صاحب غرض / مستخدم",
  finder: "مُبلّغ عن معثور",
  staff: "موظف نقطة استلام",
  admin: "مسؤول النظام",
};

export const MAX_CLAIM_ATTEMPTS = 3;
export const CLAIM_LOCK_HOURS = 24;
export const MATCH_NOTIFY_THRESHOLD = 60;
