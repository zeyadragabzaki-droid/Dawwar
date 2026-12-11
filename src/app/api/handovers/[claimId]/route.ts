import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getCurrentSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDateDDMMYYYY, formatTimeArabic } from "@/lib/format";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ claimId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const { claimId } = await context.params;
  const db = await readDb();

  const claim = db.claims.find((c) => c.id === claimId);
  if (!claim) {
    return NextResponse.json({ error: "طلب الاستلام غير موجود" }, { status: 404 });
  }

  const item = db.items.find((i) => i.id === claim.itemId);
  if (!item) {
    return NextResponse.json({ error: "الغرض غير موجود" }, { status: 404 });
  }

  const allowed =
    claim.claimantId === session.sub ||
    session.role === "staff" ||
    session.role === "admin";
  if (!allowed) {
    return NextResponse.json(
      { error: "غير مصرح لك بعرض بيانات الاستلام الآمن" },
      { status: 403 }
    );
  }

  const handover = db.handovers.find((h) => h.claimId === claim.id);
  if (!handover) {
    return NextResponse.json(
      { error: "لم يتم إصدار رمز استلام لهذا الطلب بعد" },
      { status: 404 }
    );
  }

  const collectionPoint = item.collectionPointId
    ? db.collectionPoints.find((cp) => cp.id === item.collectionPointId) ?? null
    : null;

  const qrDataUrl = await QRCode.toDataURL(handover.qrToken, {
    width: 240,
    margin: 1,
    color: {
      dark: "#131B2E",
      light: "#FFFFFF",
    },
  });

  const messages =
    item.handoverMode === "keep_with_finder"
      ? db.messages.filter((m) => m.itemId === item.id)
      : [];

  return NextResponse.json({
    claim: {
      ...claim,
      verifiedDateFormatted: claim.verifiedAt
        ? formatDateDDMMYYYY(claim.verifiedAt)
        : formatDateDDMMYYYY(claim.createdAt),
      verifiedTimeFormatted: claim.verifiedAt
        ? formatTimeArabic(claim.verifiedAt)
        : formatTimeArabic(claim.createdAt),
    },
    item: {
      id: item.id,
      referenceCode: item.referenceCode,
      title: item.title,
      status: item.status,
      handoverMode: item.handoverMode,
      locationText: item.locationText,
    },
    collectionPoint,
    handover: {
      ...handover,
      qrDataUrl,
      releasedDateFormatted: handover.releasedAt
        ? formatDateDDMMYYYY(handover.releasedAt)
        : null,
    },
    messages,
  });
}
