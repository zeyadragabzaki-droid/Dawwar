"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Headphones,
  Lock,
  MapPin,
  PackageCheck,
  QrCode,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MapPicker } from "@/components/items/MapPicker";

interface HandoverResponse {
  claim: {
    id: string;
    status: string;
    verifiedDateFormatted: string;
    verifiedTimeFormatted: string;
  };
  item: {
    id: string;
    referenceCode: string;
    title: string;
    status: string;
    handoverMode: "collection_point" | "keep_with_finder";
    locationText: string;
  };
  collectionPoint: {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    openingHours: string;
  } | null;
  handover: {
    id: string;
    qrToken: string;
    pickupCode: string;
    qrDataUrl: string;
    releasedAt: string | null;
    releasedDateFormatted: string | null;
  };
  messages: Array<{
    id: string;
    senderName: string;
    body: string;
    createdAt: string;
  }>;
}

export default function SafeHandoverPage() {
  const params = useParams<{ claimId: string }>();
  const [data, setData] = useState<HandoverResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const loadHandover = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/handovers/${params.claimId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "تعذر تحميل بيانات الاستلام الآمن");
        return;
      }
      setData(json);
    } catch {
      setError("حدث خطأ أثناء التحميل");
    } finally {
      setLoading(false);
    }
  }, [params.claimId]);

  useEffect(() => {
    loadHandover();
  }, [loadHandover]);

  async function copyPickupCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!data || !msgText.trim()) return;
    setSendingMsg(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: data.item.id,
          claimId: data.claim.id,
          body: msgText.trim(),
        }),
      });
      if (res.ok) {
        setMsgText("");
        await loadHandover();
      }
    } finally {
      setSendingMsg(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
        <Navbar />
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-12">
          <div className="h-[420px] animate-pulse rounded-[12px] border border-[#C8C4D5] bg-white" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-[22px] font-bold text-[#131B2E]">
            {error || "تعذر عرض الصفحة"}
          </h1>
          <Link
            href="/account"
            className="rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white"
          >
            العودة لحسابي
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const isReturned =
    data.item.status === "returned" || Boolean(data.handover.releasedAt);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {/* Success Banner */}
        <section className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E2DFFF]">
              <CheckCircle2 className="h-8 w-8 text-[#1F108E]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[24px] font-bold text-[#131B2E] sm:text-[30px]">
                  {isReturned ? "تم استلام الغرض بنجاح" : "تم قبول طلبك"}
                </h1>
                <span className="rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
                  تم التحقق بنجاح
                </span>
              </div>
              <p className="mt-1 text-[15px] text-[#464553]">
                تمت مطابقة بيانات الملكية الخاصة بك للغرض ({data.item.title}).
                {data.item.handoverMode === "collection_point"
                  ? " غرضك محفوظ بأمان وجاهز للاستلام من نقطة الاستلام المحددة أدناه."
                  : " يمكنك التنسيق مع واجد الغرض عبر المحادثة الآمنة أدناه."}
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-[12px] bg-[#F2F3FF] px-5 py-3">
            <span className="block text-[12px] text-[#464553]">
              رقم البلاغ المرجعي
            </span>
            <span className="block text-[20px] font-bold text-[#1F108E]">
              {data.item.referenceCode}
            </span>
            <span className="block text-[12px] text-[#464553]">
              {data.claim.verifiedDateFormatted}
            </span>
          </div>
        </section>

        {/* Status Timeline (RTL) */}
        <section className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#3730A3] text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#131B2E]">
                  تم قبول الطلب
                </p>
                <p className="text-[12px] text-[#464553]">
                  {data.claim.verifiedDateFormatted} -{" "}
                  {data.claim.verifiedTimeFormatted}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  isReturned
                    ? "bg-[#3730A3] text-white"
                    : "bg-[#FEA619] text-[#2A1700] ring-4 ring-[#FFDDB8]"
                }`}
              >
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#1F108E]">
                  {data.item.handoverMode === "collection_point"
                    ? "الغرض في نقطة الاستلام"
                    : "التنسيق عبر المنصة"}
                </p>
                <p className="text-[12px] text-[#464553]">
                  {isReturned ? "تم التسليم" : "جاهز للاستلام الآن"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  isReturned
                    ? "bg-[#16A34A] text-white ring-4 ring-[#DCFCE7]"
                    : "bg-[#EAEDFF] text-[#464553]"
                }`}
              >
                <PackageCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#464553]">
                  تم الاستلام
                </p>
                <p className="text-[12px] text-[#777584]">
                  {isReturned
                    ? `تم التسليم في ${data.handover.releasedDateFormatted}`
                    : "بانتظار حضورك وتأكيد الهوية"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid: 7 cols Collection Point / Checklist + 5 cols QR Code */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            {data.collectionPoint ? (
              <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#F2F3FF]">
                      <MapPin className="h-5 w-5 text-[#3730A3]" />
                    </div>
                    <div>
                      <span className="text-[12px] text-[#464553]">
                        موقع الاستلام المعتمد
                      </span>
                      <h2 className="text-[20px] font-semibold text-[#131B2E]">
                        {data.collectionPoint.name}
                      </h2>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
                    <span className="h-2 w-2 rounded-full bg-[#1F108E]" />
                    <span>مفتوح الآن</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-[#C8C4D5] pt-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#3730A3]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[#131B2E]">
                        العنوان الكامل
                      </p>
                      <p className="text-[13px] text-[#464553]">
                        {data.collectionPoint.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#3730A3]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[#131B2E]">
                        ساعات العمل
                      </p>
                      <p className="text-[13px] text-[#464553]">
                        {data.collectionPoint.openingHours}
                      </p>
                    </div>
                  </div>
                </div>

                <MapPicker
                  lat={data.collectionPoint.lat}
                  lng={data.collectionPoint.lng}
                  label={data.collectionPoint.name}
                  heightClass="h-[240px]"
                />
              </section>
            ) : (
              /* Safe In-App Messaging when finder kept the item */
              <section className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-3">
                  <h2 className="text-[18px] font-semibold text-[#131B2E]">
                    التواصل الآمن مع واجد الغرض
                  </h2>
                  <span className="rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
                    خصوصية محمية
                  </span>
                </div>
                <p className="text-[13px] text-[#464553]">
                  الغرض بحوزة الواجد ({data.item.locationText}). نسّق موعد
                  التسليم هنا بأمان دون مشاركة أرقام الهواتف.
                </p>
                <div className="flex max-h-[240px] flex-col gap-2 overflow-y-auto rounded-[10px] bg-[#FAF8FF] p-3">
                  {data.messages.length === 0 ? (
                    <p className="py-4 text-center text-[13px] text-[#777584]">
                      ابدأ المحادثة لتحديد موعد ومكان التسليم المناسب.
                    </p>
                  ) : (
                    data.messages.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-[10px] border border-[#C8C4D5] bg-white p-3 text-[13px]"
                      >
                        <p className="font-semibold text-[#1F108E]">
                          {m.senderName}
                        </p>
                        <p className="mt-0.5 text-[#131B2E]">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="اكتب رسالتك لتنسيق التسليم..."
                    className="flex-1 rounded-[12px] border border-[#C8C4D5] px-4 py-2.5 text-[14px]"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#3730A3] px-4 py-2.5 text-[14px] font-semibold text-white"
                  >
                    <Send className="h-4 w-4" />
                    <span>إرسال</span>
                  </button>
                </form>
              </section>
            )}

            {/* Checklist Card */}
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F2F3FF]">
                  <ShieldCheck className="h-5 w-5 text-[#3730A3]" />
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#131B2E]">
                    ما يجب إحضاره
                  </h2>
                  <p className="text-[12px] text-[#464553]">
                    يرجى تجهيز المستندات التالية لتسليم الغرض بأمان
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#C8C4D5]">
                <div className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-[#3730A3]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[#131B2E]">
                        بطاقة الرقم القومي
                      </p>
                      <p className="text-[12px] text-[#464553]">
                        أصل البطاقة سارية المفعول لمطابقة الهوية
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FFDAD6] px-2.5 py-1 text-[12px] font-semibold text-[#93000A]">
                    إلزامي
                  </span>
                </div>

                <div className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <QrCode className="h-5 w-5 text-[#3730A3]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[#131B2E]">
                        رمز الاستلام أو رمز الاستجابة السريعة (QR)
                      </p>
                      <p className="text-[12px] text-[#464553]">
                        يُعرض لموظف نقطة الاستلام عند الوصول
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#E2DFFF] px-2.5 py-1 text-[12px] font-semibold text-[#0F0069]">
                    مطلوب
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Left Column (5 cols): QR Code Card & Secondary Actions */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <section className="flex flex-col items-center rounded-[12px] border border-[#C8C4D5] bg-white p-6 text-center shadow-sm">
              <h2 className="text-[20px] font-semibold text-[#131B2E]">
                رمز الاستلام الآمن
              </h2>
              <p className="mt-1 text-[14px] text-[#464553]">
                قدّم هذا الرمز لموظف نقطة الاستلام لإتمام عملية التسليم
              </p>

              <div className="mt-5 rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] p-5">
                <div className="rounded-[8px] border border-[#C8C4D5] bg-white p-3">
                  <img
                    src={data.handover.qrDataUrl}
                    alt="رمز الاستجابة السريعة للاستلام"
                    className="h-[180px] w-[180px]"
                  />
                </div>
              </div>

              <div className="mt-5 flex w-full flex-col items-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] p-4">
                <span className="text-[12px] text-[#464553]">
                  رمز الاستلام المكون من 6 أرقام
                </span>
                <div className="flex items-center gap-3">
                  <span
                    dir="ltr"
                    className="text-[32px] font-bold tracking-[4px] text-[#1F108E]"
                  >
                    {data.handover.pickupCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyPickupCode(data.handover.pickupCode)}
                    aria-label="نسخ الرمز"
                    className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#C8C4D5] bg-white text-[#3730A3] hover:bg-[#E2DFFF]"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                {copied && (
                  <span className="text-[12px] font-semibold text-[#16A34A]">
                    تم نسخ الرمز بنجاح
                  </span>
                )}
              </div>

              <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#C8C4D5] bg-[#FAF8FF] px-4 py-3 text-[12px] text-[#464553]">
                <Lock className="h-4 w-4 shrink-0 text-[#3730A3]" />
                <span>لا تشارك هذا الرمز إلا مع موظف نقطة الاستلام المعتمد</span>
              </div>
            </section>

            <section className="flex flex-col gap-3 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <h3 className="text-[14px] font-semibold text-[#131B2E]">
                خيارات إضافية
              </h3>
              <Link
                href="/contact"
                className="flex items-center justify-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-white px-5 py-3 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
              >
                <Headphones className="h-5 w-5 text-[#3730A3]" />
                <span>تواصل مع الدعم</span>
              </Link>
              <Link
                href="/account"
                className="flex items-center justify-center gap-2 rounded-[12px] bg-[#F2F3FF] px-5 py-3 text-[14px] font-semibold text-[#1F108E] hover:bg-[#E2DFFF]"
              >
                <span>العودة إلى حسابي</span>
              </Link>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
