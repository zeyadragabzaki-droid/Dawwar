import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { toSafeUser } from "@/lib/security";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null, unreadNotifications: 0 });
  }

  const db = await readDb();
  const user = db.users.find((u) => u.id === session.sub);
  if (!user || user.status === "suspended") {
    return NextResponse.json({ user: null, unreadNotifications: 0 });
  }

  const unreadNotifications = db.notifications.filter(
    (n) => n.userId === user.id && !n.read
  ).length;

  return NextResponse.json({
    user: toSafeUser(user),
    unreadNotifications,
  });
}
