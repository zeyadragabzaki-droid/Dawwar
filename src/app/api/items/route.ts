import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import {
  CATEGORY_LABEL_MAP,
  MATCH_NOTIFY_THRESHOLD,
} from "@/lib/constants";
import { mutateDb, readDb } from "@/lib/db";
import type { ItemRecord, SecurityQuestionRecord } from "@/lib/db/types";
import { sendEmailNotification } from "@/lib/email";
import { formatDateDDMMYYYY, toIsoDateInput } from "@/lib/format";
import { findMatchesForItem } from "@/lib/matching";
import { hashSecurityAnswer, redactSensitiveItem } from "@/lib/security";
import { createFoundItemSchema, createLostItemSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  const db = await readDb();
  const { searchParams } = new URL(req.url);

  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const typeFilter = searchParams.get("type") || "all"; // all | lost | found
  const categories = (searchParams.get("category") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const locations = (searchParams.get("location") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const statuses = (searchParams.get("status") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const dateRange = searchParams.get("dateRange") || "all"; // 24h | 7d | 30d | all
  const specificDate = searchParams.get("date") || "";
  const sort = searchParams.get("sort") || "newest"; // newest | oldest
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(24, Math.max(1, Number(searchParams.get("limit") || 6)));

  const now = Date.now();
  const filtered = db.items.filter((item) => {
    if (item.status === "rejected") return false;
    if (typeFilter !== "all" && item.type !== typeFilter) return false;
    if (categories.length > 0 && !categories.includes(item.category)) return false;

    if (locations.length > 0) {
      const matchedLoc = locations.some(
        (loc) =>
          item.locationText.includes(loc) || loc.includes(item.locationText)
      );
      if (!matchedLoc) return false;
    }

    if (statuses.length > 0 && !statuses.includes(item.status)) return false;

    if (dateRange !== "all") {
      const itemTime = new Date(item.dateEvent).getTime();
      if (!Number.isNaN(itemTime)) {
        const diffDays = (now - itemTime) / (1000 * 60 * 60 * 24);
        if (dateRange === "24h" && diffDays > 1.5) return false;
        if (dateRange === "7d" && diffDays > 7) return false;
        if (dateRange === "30d" && diffDays > 30) return false;
      }
    }

    if (specificDate) {
      const isoTarget = toIsoDateInput(specificDate);
      if (isoTarget && item.dateEvent !== isoTarget) return false;
    }

    if (q) {
      const catAr = CATEGORY_LABEL_MAP[item.category] || "";
      const haystack = `${item.title} ${item.description} ${item.locationText} ${item.color} ${catAr} ${item.referenceCode}`.toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      const matchesAll = terms.every((t) => haystack.includes(t));
      if (!matchesAll) return false;
    }

    return true;
  });

  filtered.sort((a, b) => {
    const tA = new Date(a.dateEvent || a.createdAt).getTime();
    const tB = new Date(b.dateEvent || b.createdAt).getTime();
    return sort === "oldest" ? tA - tB : tB - tA;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  const items = paged.map((item) => {
    const photos = db.itemPhotos.filter((p) => p.itemId === item.id);
    const isOwnerOrStaff =
      session?.sub === item.ownerId ||
      session?.role === "staff" ||
      session?.role === "admin";
    const approvedClaim = session
      ? db.claims.find(
          (c) =>
            c.itemId === item.id &&
            c.claimantId === session.sub &&
            c.status === "approved"
        )
      : undefined;

    const cp = item.collectionPointId
      ? db.collectionPoints.find((p) => p.id === item.collectionPointId) ?? null
      : null;

    return {
      ...redactSensitiveItem(item, photos, Boolean(isOwnerOrStaff || approvedClaim)),
      dateFormatted: formatDateDDMMYYYY(item.dateEvent),
      collectionPointName: cp?.name ?? null,
    };
  });

  // Compute potential matches for the user's latest active lost report (or query)
  let potentialMatches: Array<{
    itemId: string;
    referenceCode: string;
    title: string;
    locationText: string;
    score: number;
    categoryScore: number;
    locationScore: number;
    dateScore: number;
    keywordScore: number;
  }> = [];

  const targetLostItem = session
    ? db.items.find(
        (i) =>
          i.ownerId === session.sub &&
          i.type === "lost" &&
          i.status !== "returned" &&
          i.status !== "rejected"
      )
    : db.items.find((i) => i.id === "item-lost-wallet");

  if (targetLostItem) {
    potentialMatches = findMatchesForItem(targetLostItem, db.items, 60)
      .slice(0, 3)
      .map(({ item, breakdown }) => ({
        itemId: item.id,
        referenceCode: item.referenceCode,
        title: item.title,
        locationText: item.locationText,
        ...breakdown,
      }));
  }

  return NextResponse.json({
    items,
    total,
    page: safePage,
    totalPages,
    potentialMatches,
    sourceLostTitle: targetLostItem?.title ?? null,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "يجب تسجيل الدخول أولاً لإرسال البلاغ" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const itemType = body?.type === "found" ? "found" : "lost";

    const parsed =
      itemType === "lost"
        ? createLostItemSchema.safeParse(body)
        : createFoundItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات البلاغ غير مكتملة" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const itemId = `item-${itemType}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const refNum = Math.floor(100 + Math.random() * 900);
    const referenceCode = `#DW-${new Date().getFullYear()}-${refNum}`;

    const data = parsed.data;
    const isoDate = toIsoDateInput(data.dateEvent);

    const foundData =
      itemType === "found"
        ? (data as ReturnType<typeof createFoundItemSchema.parse>)
        : null;

    const newItem: ItemRecord = {
      id: itemId,
      referenceCode,
      type: itemType,
      ownerId: session.sub,
      title: data.title,
      category: data.category,
      description: data.description,
      color: data.color || "غير محدد",
      marks: data.marks || "",
      serialHint: data.serialHint || "",
      locationText: data.locationText,
      lat: data.lat,
      lng: data.lng,
      dateEvent: isoDate,
      timeEvent: data.timeEvent || "",
      status: itemType === "lost" ? "lost" : "found",
      handoverMode: foundData ? foundData.handoverMode : "collection_point",
      collectionPointId: foundData ? foundData.collectionPointId ?? null : null,
      storageSlot: foundData ? foundData.storageSlot ?? null : null,
      createdAt: nowIso,
    };

    const emailQueue: Array<{ to: string; subject: string; text: string }> = [];

    const result = await mutateDb((db) => {
      const actor = db.users.find((u) => u.id === session.sub);
      if (!actor || actor.status === "suspended") {
        return { error: "الحساب غير نشط" as const };
      }

      db.items.unshift(newItem);

      // Photos
      const photoUrls =
        data.photoUrls && data.photoUrls.length > 0
          ? data.photoUrls
          : [`/images/item-${data.category === "documents" ? "id" : data.category === "other" ? "glasses" : data.category}.png`];

      photoUrls.slice(0, 4).forEach((url, idx) => {
        db.itemPhotos.push({
          id: `photo-${itemId}-${idx + 1}`,
          itemId,
          url,
          isPrimary: idx === 0,
          order: idx + 1,
        });
      });

      // Security questions (always ensure 2 hashed questions)
      const questionsInput =
        data.securityQuestions && data.securityQuestions.length > 0
          ? data.securityQuestions
          : [
              {
                question: "ما اللون الأساسي للغرض؟",
                answer: newItem.color || "أسود",
              },
              {
                question: newItem.marks
                  ? "اذكر علامة مميزة موجودة على الغرض"
                  : "ما المنطقة التي فُقد فيها الغرض؟",
                answer: newItem.marks || newItem.locationText,
              },
            ];

      const sqRecords: SecurityQuestionRecord[] = questionsInput
        .slice(0, 2)
        .map((sq, idx) => ({
          id: `sq-${itemId}-${idx + 1}`,
          itemId,
          question: sq.question,
          answerHash: hashSecurityAnswer(sq.answer),
          order: idx + 1,
        }));
      db.securityQuestions.push(...sqRecords);

      // Run weighted matching against opposite-type items
      const matches = findMatchesForItem(
        newItem,
        db.items,
        MATCH_NOTIFY_THRESHOLD
      );

      if (matches.length > 0) {
        newItem.status = "matched";
        for (const match of matches.slice(0, 5)) {
          if (match.item.status === "lost" || match.item.status === "found") {
            match.item.status = "matched";
          }

          const notifyUserId =
            itemType === "found" ? match.item.ownerId : newItem.ownerId;
          const targetItemLink =
            itemType === "found" ? `/items/${newItem.id}` : `/items/${match.item.id}`;
          const message = `تطابق بنسبة ${match.breakdown.score}% بين "${newItem.title}" و"${match.item.title}" في ${match.item.locationText}`;

          db.notifications.unshift({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            userId: notifyUserId,
            type: "match",
            title: "تم العثور على مطابقة محتملة",
            message,
            link: targetItemLink,
            read: false,
            createdAt: nowIso,
          });

          const targetUser = db.users.find((u) => u.id === notifyUserId);
          if (targetUser) {
            emailQueue.push({
              to: targetUser.email,
              subject: "دوّر - تم العثور على مطابقة محتملة لبلاغك",
              text: message,
            });
          }
        }
      }

      return { item: newItem, matchCount: matches.length };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }

    // Fire-and-forget Phase 2 email alerts
    await Promise.all(emailQueue.map((mail) => sendEmailNotification(mail)));

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء حفظ البلاغ" },
      { status: 500 }
    );
  }
}
