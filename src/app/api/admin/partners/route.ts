import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { adminPartnerCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!hasRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "صلاحية مسؤول النظام مطلوبة" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = adminPartnerCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الشريك غير مكتملة" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const partnerId = `partner-${Date.now()}`;
    const cpId = `cp-${Date.now()}`;

    const created = await mutateDb((db) => {
      const partner = {
        id: partnerId,
        name: parsed.data.name,
        type: parsed.data.type,
        plan: parsed.data.plan,
        processedCount: 0,
        status: "active" as const,
        createdAt: nowIso,
      };
      const cp = {
        id: cpId,
        name: parsed.data.name,
        address: parsed.data.address,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        openingHours: parsed.data.openingHours,
        partnerId,
      };
      db.partners.unshift(partner);
      db.collectionPoints.push(cp);
      return { partner, collectionPoint: cp };
    });

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "تعذر إضافة الشريك الجديد" },
      { status: 500 }
    );
  }
}
