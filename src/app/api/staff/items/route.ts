import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { MATCH_NOTIFY_THRESHOLD } from "@/lib/constants";
import { mutateDb, readDb } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/format";
import { findMatchesForItem } from "@/lib/matching";
import { hashSecurityAnswer } from "@/lib/security";

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!hasRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "صلاحية موظف نقطة الاستلام مطلوبة" },
      { status: 403 }
    );
  }

  const db = await readDb();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const statusFilter = searchParams.get("status") || "all";

  const cpId = session?.collectionPointId || "cp-sadat";
  const collectionPoint =
    db.collectionPoints.find((cp) => cp.id === cpId) ??
    db.collectionPoints[0] ??
    null;

  const foundItems = db.items.filter(
    (item) =>
      item.type === "found" &&
      item.handoverMode === "collection_point" &&
      item.status !== "rejected"
  );

  const filtered = foundItems.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (q) {
      const hay = `${item.referenceCode} ${item.title} ${item.description} ${item.storageSlot || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const rows = filtered.map((item) => {
    const photo =
      db.itemPhotos.find((p) => p.itemId === item.id && p.isPrimary)?.url ||
      db.itemPhotos.find((p) => p.itemId === item.id)?.url ||
      "/images/item-wallet.png";
    const claim = db.claims.find(
      (c) => c.itemId === item.id && c.status === "approved"
    );
    const handover = claim
      ? db.handovers.find((h) => h.claimId === claim.id) ?? null
      : null;

    return {
      ...item,
      dateFormatted: formatDateDDMMYYYY(item.dateEvent),
      photoUrl: photo,
      claimId: claim?.id ?? null,
      pickupCode: handover?.pickupCode ?? null,
    };
  });

  const kpis = {
    storedCount: foundItems.filter((i) => i.status !== "returned").length,
    pendingVerificationCount: foundItems.filter(
      (i) => i.status === "pending_verification" || i.status === "matched"
    ).length,
    returnedCount: foundItems.filter((i) => i.status === "returned").length,
    avgReturnHours: 36,
  };

  return NextResponse.json({
    collectionPoint,
    kpis,
    items: rows,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!hasRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "صلاحية موظف نقطة الاستلام مطلوبة" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const storageSlot = String(body.storageSlot || "").trim();
    const title = String(body.title || "").trim() || description.slice(0, 48);
    const photoUrl = String(body.photoUrl || "").trim();
    const color = String(body.color || "أسود").trim();
    const securityQuestion = String(
      body.securityQuestion || "ما العلامة المميزة أو لون الغرض؟"
    ).trim();
    const securityAnswer = String(body.securityAnswer || color).trim();

    if (!category || description.length < 5 || !storageSlot) {
      return NextResponse.json(
        { error: "يرجى إدخال الفئة والوصف ومكان التخزين" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const itemId = `item-staff-${Date.now()}`;
    const referenceCode = `#DW-${Math.floor(4100 + Math.random() * 899)}`;

    const created = await mutateDb((db) => {
      const cpId = session?.collectionPointId || "cp-sadat";
      const cp =
        db.collectionPoints.find((c) => c.id === cpId) ?? db.collectionPoints[0];

      const newItem = {
        id: itemId,
        referenceCode,
        type: "found" as const,
        ownerId: session!.sub,
        title,
        category,
        description,
        color,
        marks: description,
        locationText: cp?.name || "نقطة مترو السادات",
        lat: cp?.lat ?? 30.0444,
        lng: cp?.lng ?? 31.2357,
        dateEvent: nowIso.slice(0, 10),
        timeEvent: nowIso.slice(11, 16),
        status: "found" as const,
        handoverMode: "collection_point" as const,
        collectionPointId: cp?.id ?? "cp-sadat",
        storageSlot,
        createdAt: nowIso,
      };

      db.items.unshift(newItem);
      db.itemPhotos.push({
        id: `photo-${itemId}-1`,
        itemId,
        url:
          photoUrl ||
          `/images/item-${category === "documents" ? "id" : category === "other" ? "glasses" : category}.png`,
        isPrimary: true,
        order: 1,
      });

      db.securityQuestions.push(
        {
          id: `sq-${itemId}-1`,
          itemId,
          question: securityQuestion,
          answerHash: hashSecurityAnswer(securityAnswer),
          order: 1,
        },
        {
          id: `sq-${itemId}-2`,
          itemId,
          question: "ما اللون الأساسي للغرض؟",
          answerHash: hashSecurityAnswer(color),
          order: 2,
        }
      );

      const matches = findMatchesForItem(newItem, db.items, MATCH_NOTIFY_THRESHOLD);
      for (const m of matches.slice(0, 3)) {
        if (m.item.status === "lost") m.item.status = "matched";
        db.notifications.unshift({
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          userId: m.item.ownerId,
          type: "match",
          title: "تم تسجيل غرض مطابق في نقطة الاستلام",
          message: `تطابق بنسبة ${m.breakdown.score}% للغرض "${newItem.title}" في ${newItem.locationText}`,
          link: `/items/${newItem.id}`,
          read: false,
          createdAt: nowIso,
        });
      }

      return newItem;
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "تعذر تسجيل الغرض في المخزن" },
      { status: 500 }
    );
  }
}
