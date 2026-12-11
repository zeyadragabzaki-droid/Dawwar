import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDateDDMMYYYY, formatTimeArabic } from "@/lib/format";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولاً" }, { status: 401 });
  }

  const db = await readDb();
  const user = db.users.find((u) => u.id === session.sub);
  if (!user) {
    return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
  }

  const mapItem = (item: (typeof db.items)[number]) => {
    const primaryPhoto =
      db.itemPhotos.find((p) => p.itemId === item.id && p.isPrimary)?.url ||
      db.itemPhotos.find((p) => p.itemId === item.id)?.url ||
      "/images/item-wallet.png";
    const approvedClaim = db.claims.find(
      (c) => c.itemId === item.id && c.status === "approved"
    );
    return {
      ...item,
      dateFormatted: formatDateDDMMYYYY(item.dateEvent),
      photoUrl: primaryPhoto,
      approvedClaimId: approvedClaim?.id ?? null,
    };
  };

  const lostItems = db.items
    .filter((i) => i.ownerId === user.id && i.type === "lost")
    .map(mapItem);

  const foundItems = db.items
    .filter((i) => i.ownerId === user.id && i.type === "found")
    .map(mapItem);

  const claims = db.claims
    .filter((c) => c.claimantId === user.id)
    .map((c) => {
      const item = db.items.find((i) => i.id === c.itemId);
      const handover = db.handovers.find((h) => h.claimId === c.id);
      const primaryPhoto = item
        ? db.itemPhotos.find((p) => p.itemId === item.id)?.url ||
          "/images/item-phone.png"
        : "/images/item-phone.png";
      return {
        ...c,
        createdFormatted: formatDateDDMMYYYY(c.createdAt),
        itemTitle: item?.title ?? "غرض",
        itemReferenceCode: item?.referenceCode ?? "",
        itemStatus: item?.status ?? "found",
        locationText: item?.locationText ?? "",
        photoUrl: primaryPhoto,
        pickupCode: handover?.pickupCode ?? null,
      };
    });

  const notifications = db.notifications
    .filter((n) => n.userId === user.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .map((n) => ({
      ...n,
      dateFormatted: formatDateDDMMYYYY(n.createdAt),
      timeFormatted: formatTimeArabic(n.createdAt),
    }));

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location,
      memberSince: formatDateDDMMYYYY(user.createdAt),
    },
    lostItems,
    foundItems,
    claims,
    notifications,
  });
}
