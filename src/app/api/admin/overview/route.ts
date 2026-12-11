import { NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/format";
import { toSafeUser } from "@/lib/security";

export async function GET() {
  const session = await getCurrentSession();
  if (!hasRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "صلاحية مسؤول النظام مطلوبة" },
      { status: 403 }
    );
  }

  const db = await readDb();

  const totalItems = db.items.length;
  const returnedItems = db.items.filter((i) => i.status === "returned").length;
  const pendingItems = db.items.filter(
    (i) => i.status === "pending_verification" || i.status === "matched"
  ).length;
  const activePartners = db.partners.filter((p) => p.status === "active").length;

  const flaggedListings = db.fraudReports.map((report) => {
    const item = db.items.find((i) => i.id === report.itemId);
    const reporter = db.users.find((u) => u.id === report.reporterId);
    return {
      ...report,
      dateFormatted: formatDateDDMMYYYY(report.createdAt),
      itemTitle: item?.title ?? "غرض محذوف",
      itemLocation: item?.locationText ?? "-",
      itemStatus: item?.status ?? "rejected",
      reporterName: reporter?.name ?? "مستخدم",
    };
  });

  // Aggregate location counts dynamically + Egyptian demo baseline
  const locationMap = new Map<string, number>();
  for (const item of db.items) {
    locationMap.set(
      item.locationText,
      (locationMap.get(item.locationText) || 0) + 1
    );
  }

  const topLocationsChart = Array.from(locationMap.entries())
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const monthlyChart = [
    { month: "يناير", reported: 185, returned: 112 },
    { month: "فبراير", reported: 210, returned: 138 },
    { month: "مارس", reported: 245, returned: 159 },
    { month: "أبريل", reported: 278, returned: 182 },
    { month: "مايو", reported: 320 + totalItems, returned: 205 + returnedItems },
    { month: "يونيو", reported: 295, returned: 196 },
  ];

  const recoveryRate =
    totalItems > 0 ? Number(((returnedItems / totalItems) * 100).toFixed(1)) : 0;

  return NextResponse.json({
    kpis: {
      totalReports: totalItems,
      returnedCount: returnedItems,
      recoveryRate,
      pendingVerification: pendingItems,
      pendingFlaggedCount: db.fraudReports.filter((r) => r.status === "pending").length,
      activePartners,
      totalPartners: db.partners.length,
    },
    monthlyChart,
    topLocationsChart,
    flaggedListings,
    partners: db.partners,
    users: db.users.map((u) => ({
      ...toSafeUser(u),
      memberSince: formatDateDDMMYYYY(u.createdAt),
    })),
  });
}
