import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { mutateDb } from "@/lib/db";

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const notificationId = body?.notificationId as string | undefined;

  const updatedCount = await mutateDb((db) => {
    let count = 0;
    for (const n of db.notifications) {
      if (n.userId !== session.sub) continue;
      if (!notificationId || n.id === notificationId) {
        if (!n.read) {
          n.read = true;
          count += 1;
        }
      }
    }
    return count;
  });

  return NextResponse.json({ ok: true, updatedCount });
}
