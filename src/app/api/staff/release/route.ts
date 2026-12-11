import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession, hasRole } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { releaseHandoverSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!hasRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "صلاحية موظف نقطة الاستلام مطلوبة لتسليم الغرض" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = releaseHandoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "الرمز غير صالح" },
        { status: 400 }
      );
    }

    const input = parsed.data.codeOrToken.trim();
    const nowIso = new Date().toISOString();

    const outcome = await mutateDb((db) => {
      const handover = db.handovers.find(
        (h) =>
          h.pickupCode === input ||
          h.qrToken.toLowerCase() === input.toLowerCase()
      );
      if (!handover) {
        return {
          status: 404,
          error: "لم يتم العثور على طلب تسليم مطابق لرمز QR أو الرقم السري",
        };
      }

      if (handover.releasedAt) {
        return {
          status: 400,
          error: "تم تسليم هذا الغرض وإغلاق الرمز مسبقاً",
        };
      }

      const item = db.items.find((i) => i.id === handover.itemId);
      const claim = db.claims.find((c) => c.id === handover.claimId);
      if (!item || !claim) {
        return { status: 404, error: "بيانات الغرض أو المطالبة غير مكتملة" };
      }

      if (claim.status !== "approved") {
        return { status: 400, error: "المطالبة لم تتم الموافقة عليها بعد" };
      }

      handover.releasedBy = session!.sub;
      handover.releasedAt = nowIso;
      item.status = "returned";

      // Increment partner processed count if linked to collection point
      if (item.collectionPointId) {
        const cp = db.collectionPoints.find(
          (c) => c.id === item.collectionPointId
        );
        const partner = cp
          ? db.partners.find((p) => p.id === cp.partnerId)
          : null;
        if (partner) {
          partner.processedCount += 1;
        }
      }

      const claimant = db.users.find((u) => u.id === claim.claimantId);

      db.notifications.unshift({
        id: `notif-${Date.now()}-rel`,
        userId: claim.claimantId,
        type: "handover_done",
        title: "تم تسليم الغرض بنجاح",
        message: `تم تسليم "${item.title}" (${item.referenceCode}) من نقطة الاستلام.`,
        link: `/handover/${claim.id}`,
        read: false,
        createdAt: nowIso,
      });

      return {
        status: 200,
        handover,
        item: {
          id: item.id,
          referenceCode: item.referenceCode,
          title: item.title,
          status: item.status,
          storageSlot: item.storageSlot,
        },
        claimantName: claimant?.name ?? "المالك",
      };
    });

    if ("error" in outcome) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json(outcome);
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء تأكيد تسليم الغرض" },
      { status: 500 }
    );
  }
}
