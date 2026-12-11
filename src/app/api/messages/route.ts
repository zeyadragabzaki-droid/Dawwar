import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { mutateDb, readDb } from "@/lib/db";
import { formatTimeArabic } from "@/lib/format";
import { messageSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId") || "";
  const db = await readDb();

  const item = db.items.find((i) => i.id === itemId);
  if (!item) {
    return NextResponse.json({ error: "الغرض غير موجود" }, { status: 404 });
  }

  const approvedClaim = db.claims.find(
    (c) =>
      c.itemId === itemId &&
      c.status === "approved" &&
      (c.claimantId === session.sub || item.ownerId === session.sub)
  );

  const allowed =
    item.ownerId === session.sub ||
    Boolean(approvedClaim) ||
    session.role === "admin";
  if (!allowed) {
    return NextResponse.json(
      { error: "التواصل الآمن متاح بعد التحقق من الملكية فقط" },
      { status: 403 }
    );
  }

  const messages = db.messages
    .filter((m) => m.itemId === itemId)
    .map((m) => ({
      ...m,
      timeFormatted: formatTimeArabic(m.createdAt),
    }));

  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "الرسالة غير صالحة" },
        { status: 400 }
      );
    }

    const { itemId, claimId, body: msgBody } = parsed.data;
    const nowIso = new Date().toISOString();

    const outcome = await mutateDb((db) => {
      const item = db.items.find((i) => i.id === itemId);
      const claim = db.claims.find((c) => c.id === claimId);
      if (!item || !claim || claim.status !== "approved") {
        return {
          status: 403,
          error: "التواصل عبر المنصة متاح فقط بعد التحقق من الملكية",
        };
      }

      const isParticipant =
        session.sub === item.ownerId || session.sub === claim.claimantId;
      if (!isParticipant && session.role !== "admin") {
        return { status: 403, error: "غير مصرح لك بإرسال رسائل هنا" };
      }

      const sender = db.users.find((u) => u.id === session.sub);
      const record = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        itemId,
        claimId,
        senderId: session.sub,
        senderName: sender?.name || session.name,
        body: msgBody,
        createdAt: nowIso,
      };
      db.messages.push(record);

      const recipientId =
        session.sub === item.ownerId ? claim.claimantId : item.ownerId;
      db.notifications.unshift({
        id: `notif-${Date.now()}-msg`,
        userId: recipientId,
        type: "message",
        title: "رسالة جديدة حول تسليم غرض",
        message: `رسالة جديدة بخصوص "${item.title}" عبر المحادثة الآمنة.`,
        link: `/handover/${claim.id}`,
        read: false,
        createdAt: nowIso,
      });

      return { status: 201, message: record };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json(outcome, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "تعذر إرسال الرسالة" },
      { status: 500 }
    );
  }
}
