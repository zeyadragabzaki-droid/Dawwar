import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { fraudReportSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "يجب تسجيل الدخول للإبلاغ عن إعلان" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = fraudReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البيانات غير صالحة" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const report = await mutateDb((db) => {
      const item = db.items.find((i) => i.id === parsed.data.itemId);
      if (!item) return null;

      const record = {
        id: `fraud-${Date.now()}`,
        itemId: item.id,
        reporterId: session.sub,
        reason: parsed.data.reason,
        status: "pending" as const,
        reviewedBy: null,
        createdAt: nowIso,
      };
      db.fraudReports.unshift(record);
      return record;
    });

    if (!report) {
      return NextResponse.json({ error: "الغرض غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ report }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء إرسال البلاغ" },
      { status: 500 }
    );
  }
}
