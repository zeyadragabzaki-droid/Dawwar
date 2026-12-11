import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { CLAIM_LOCK_HOURS, MAX_CLAIM_ATTEMPTS } from "@/lib/constants";
import { mutateDb } from "@/lib/db";
import { sendEmailNotification } from "@/lib/email";
import {
  checkRateLimit,
  generatePickupCode,
  generateQrToken,
  verifySecurityAnswer,
} from "@/lib/security";
import { claimAttemptSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "يجب تسجيل الدخول أولاً لإثبات الملكية والمطالبة بالغرض" },
      { status: 401 }
    );
  }

  const rl = checkRateLimit(`claim:${session.sub}`, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `محاولات متكررة بسرعة، يرجى الانتظار ${rl.retryAfterSec} ثانية.` },
      { status: 429 }
    );
  }

  try {
    const { id: itemId } = await context.params;
    const body = await req.json();
    const parsed = claimAttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "يرجى الإجابة عن أسئلة الأمان" },
        { status: 400 }
      );
    }

    const emailQueue: Array<{ to: string; subject: string; text: string }> = [];

    const outcome = await mutateDb((db) => {
      const user = db.users.find((u) => u.id === session.sub);
      if (!user || user.status === "suspended") {
        return { status: 403, error: "حسابك غير نشط حالياً" };
      }

      const item = db.items.find((i) => i.id === itemId);
      if (!item || item.status === "rejected") {
        return { status: 404, error: "الغرض غير موجود" };
      }
      if (item.status === "returned") {
        return { status: 400, error: "تم تسليم هذا الغرض لصاحبه بالفعل" };
      }
      if (item.ownerId === session.sub) {
        return {
          status: 400,
          error: "لا يمكنك تقديم طلب استلام لغرض قمت أنت بتسجيله",
        };
      }

      let claim = db.claims.find(
        (c) => c.itemId === itemId && c.claimantId === session.sub
      );

      // Check 24-hour lock if previously rejected
      if (claim?.lockedUntil) {
        const lockEnds = new Date(claim.lockedUntil).getTime();
        if (Date.now() < lockEnds) {
          return {
            status: 423,
            error:
              "تم استنفاد الحد الأقصى للمحاولات (3 محاولات). تم قفل المطالبة لهذا الغرض لمدة 24 ساعة.",
            lockedUntil: claim.lockedUntil,
            attempts: claim.attempts,
            claimStatus: claim.status,
          };
        } else {
          // 24h lock expired: reset attempts
          claim.attempts = 0;
          claim.lockedUntil = null;
          claim.status = "pending";
        }
      }

      if (claim?.status === "approved") {
        const existingHandover = db.handovers.find((h) => h.claimId === claim!.id);
        return {
          status: 200,
          approved: true,
          claim,
          handover: existingHandover ?? null,
        };
      }

      const questions = db.securityQuestions
        .filter((sq) => sq.itemId === itemId)
        .sort((a, b) => a.order - b.order);

      if (questions.length === 0) {
        return {
          status: 400,
          error: "لا توجد أسئلة أمان مسجلة لهذا الغرض",
        };
      }

      if (parsed.data.answers.length < questions.length) {
        return {
          status: 400,
          error: "يرجى الإجابة عن جميع أسئلة الأمان المطلوبة",
        };
      }

      const nowIso = new Date().toISOString();
      if (!claim) {
        claim = {
          id: `claim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemId,
          claimantId: session.sub,
          attempts: 0,
          lockedUntil: null,
          status: "pending",
          verifiedAt: null,
          createdAt: nowIso,
        };
        db.claims.push(claim);
      }

      const allCorrect = questions.every((sq, idx) =>
        verifySecurityAnswer(parsed.data.answers[idx] || "", sq.answerHash)
      );

      claim.attempts += 1;

      if (!allCorrect) {
        if (claim.attempts >= MAX_CLAIM_ATTEMPTS) {
          claim.status = "rejected";
          claim.lockedUntil = new Date(
            Date.now() + CLAIM_LOCK_HOURS * 60 * 60 * 1000
          ).toISOString();

          db.notifications.unshift({
            id: `notif-${Date.now()}-rej`,
            userId: session.sub,
            type: "claim_rejected",
            title: "تم رفض طلب التحقق مؤقتًا",
            message: `لم تتطابق الإجابات للغرض "${item.title}" بعد 3 محاولات. سيتم فتح المحاولة مجددًا بعد 24 ساعة.`,
            link: `/items/${item.id}`,
            read: false,
            createdAt: nowIso,
          });

          return {
            status: 403,
            approved: false,
            error:
              "لم تتطابق الإجابات بعد 3 محاولات. تم رفض الطلب وقفل الغرض لمدة 24 ساعة لحسابك.",
            attempts: claim.attempts,
            remainingAttempts: 0,
            lockedUntil: claim.lockedUntil,
            claimStatus: claim.status,
          };
        }

        const remaining = MAX_CLAIM_ATTEMPTS - claim.attempts;
        return {
          status: 400,
          approved: false,
          error: `الإجابات غير متطابقة. متبقي لك ${remaining} محاولة قبل القفل لمدة 24 ساعة.`,
          attempts: claim.attempts,
          remainingAttempts: remaining,
          claimStatus: "pending" as const,
        };
      }

      // Approved!
      claim.status = "approved";
      claim.verifiedAt = nowIso;
      item.status = "pending_verification";

      const handover = {
        id: `handover-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        claimId: claim.id,
        itemId: item.id,
        qrToken: generateQrToken(),
        pickupCode: generatePickupCode(),
        releasedBy: null,
        releasedAt: null,
        createdAt: nowIso,
      };
      db.handovers.push(handover);

      db.notifications.unshift({
        id: `notif-${Date.now()}-ok`,
        userId: session.sub,
        type: "claim_approved",
        title: "تم قبول طلبك والتحقق من الملكية",
        message: `تم التحقق بنجاح للغرض "${item.title}". رمز الاستلام الخاص بك: ${handover.pickupCode}`,
        link: `/handover/${claim.id}`,
        read: false,
        createdAt: nowIso,
      });

      db.notifications.unshift({
        id: `notif-${Date.now()}-finder`,
        userId: item.ownerId,
        type: "claim_approved_finder",
        title: "تم التحقق من مالك الغرض",
        message: `أثبت أحد المستخدمين ملكيته للغرض "${item.title}". يمكنك متابعة التسليم عبر المنصة.`,
        link: `/items/${item.id}`,
        read: false,
        createdAt: nowIso,
      });

      emailQueue.push({
        to: user.email,
        subject: `دوّر - تم قبول طلبك للغرض ${item.title}`,
        text: `رمز الاستلام المكون من 6 أرقام: ${handover.pickupCode}`,
      });

      return {
        status: 200,
        approved: true,
        claim,
        handover,
      };
    });

    await Promise.all(emailQueue.map((m) => sendEmailNotification(m)));

    if ("error" in outcome) {
      return NextResponse.json(outcome, { status: outcome.status });
    }

    return NextResponse.json(outcome);
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء التحقق من الإجابات" },
      { status: 500 }
    );
  }
}
