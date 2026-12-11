import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { adminModerationSchema } from "@/lib/validation";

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
    const parsed = adminModerationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "بيانات الإجراء غير صالحة" },
        { status: 400 }
      );
    }

    const { action, itemId, reportId } = parsed.data;

    await mutateDb((db) => {
      const item = db.items.find((i) => i.id === itemId);
      if (item) {
        if (action === "remove") {
          item.status = "rejected";
        } else if (action === "approve" && item.status === "rejected") {
          item.status = item.type;
        }
      }

      for (const r of db.fraudReports) {
        if (reportId ? r.id === reportId : r.itemId === itemId) {
          r.status = action === "remove" ? "resolved" : "dismissed";
          r.reviewedBy = session!.sub;
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "تعذر تنفيذ قرار المراجعة" },
      { status: 500 }
    );
  }
}
