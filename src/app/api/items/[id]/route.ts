import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/format";
import { findMatchesForItem } from "@/lib/matching";
import { redactSensitiveItem } from "@/lib/security";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getCurrentSession();
  const db = await readDb();

  const item = db.items.find((i) => i.id === id);
  if (!item || (item.status === "rejected" && session?.role !== "admin")) {
    return NextResponse.json(
      { error: "الغرض غير موجود أو تم حذفه" },
      { status: 404 }
    );
  }

  const photos = db.itemPhotos.filter((p) => p.itemId === item.id);
  const collectionPoint = item.collectionPointId
    ? db.collectionPoints.find((cp) => cp.id === item.collectionPointId) ?? null
    : null;

  const userClaim = session
    ? db.claims.find(
        (c) => c.itemId === item.id && c.claimantId === session.sub
      ) ?? null
    : null;

  const handover =
    userClaim && userClaim.status === "approved"
      ? db.handovers.find((h) => h.claimId === userClaim.id) ?? null
      : null;

  const isPrivileged =
    session?.sub === item.ownerId ||
    session?.role === "staff" ||
    session?.role === "admin";

  const canRevealSensitive = Boolean(
    isPrivileged || userClaim?.status === "approved"
  );

  // Never send answerHash to any client!
  const questions = db.securityQuestions
    .filter((sq) => sq.itemId === item.id)
    .sort((a, b) => a.order - b.order)
    .map((sq) => ({
      id: sq.id,
      question: sq.question,
      order: sq.order,
    }));

  const matches = findMatchesForItem(item, db.items, 60)
    .slice(0, 3)
    .map(({ item: m, breakdown }) => ({
      id: m.id,
      title: m.title,
      locationText: m.locationText,
      dateFormatted: formatDateDDMMYYYY(m.dateEvent),
      score: breakdown.score,
    }));

  return NextResponse.json({
    item: {
      ...redactSensitiveItem(item, photos, canRevealSensitive),
      dateFormatted: formatDateDDMMYYYY(item.dateEvent),
    },
    collectionPoint,
    securityQuestions: questions,
    claim: userClaim
      ? {
          id: userClaim.id,
          attempts: userClaim.attempts,
          lockedUntil: userClaim.lockedUntil,
          status: userClaim.status,
          verifiedAt: userClaim.verifiedAt,
        }
      : null,
    handoverId: handover?.id ?? null,
    matches,
  });
}
