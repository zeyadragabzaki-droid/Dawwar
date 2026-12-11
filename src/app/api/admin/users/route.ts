import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { adminUserActionSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!hasRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "صلاحية مسؤول النظام مطلوبة" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = adminUserActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }

    if (parsed.data.userId === session!.sub) {
      return NextResponse.json(
        { error: "لا يمكن تعليق حساب مسؤول النظام الحالي" },
        { status: 400 }
      );
    }

    await mutateDb((db) => {
      const target = db.users.find((u) => u.id === parsed.data.userId);
      if (target) {
        target.status = parsed.data.status;
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "تعذر تحديث حالة المستخدم" },
      { status: 500 }
    );
  }
}
