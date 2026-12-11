"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Flag,
  Image as ImageIcon,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  Unlock,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MapPicker } from "@/components/items/MapPicker";
import { useAuth } from "@/components/providers/AuthProvider";
import { CATEGORY_LABEL_MAP, type ItemStatus } from "@/lib/constants";

interface ItemDetailsResponse {
  item: {
    id: string;
    referenceCode: string;
    type: "lost" | "found";
    ownerId: string;
    title: string;
    category: string;
    description: string;
    color: string;
    marks: string;
    serialHint?: string;
    locationText: string;
    lat: number;
    lng: number;
    dateFormatted: string;
    status: ItemStatus;
    handoverMode: string;
    sensitiveUnlocked: boolean;
    photos: Array<{ id: string; url: string }>;
    totalPhotoCount?: number;
  };
  collectionPoint: {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    openingHours: string;
  } | null;
  securityQuestions: Array<{ id: string; question: string; order: number }>;
  claim: {
    id: string;
    attempts: number;
    lockedUntil: string | null;
    status: "pending" | "approved" | "rejected";
    verifiedAt: string | null;
  } | null;
  handoverId: string | null;
}

export default function ItemDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [data, setData] = useState<ItemDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const [answers, setAnswers] = useState<string[]>(["", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [claimSuccess, setClaimSuccess] = useState("");

  const [fraudOpen, setFraudOpen] = useState(false);
  const [fraudReason, setFraudReason] = useState("");
  const [fraudSent, setFraudSent] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/items/${params.id}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as ItemDetailsResponse;
        setData(json);
      } else {
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push(`/login?next=/items/${params.id}`);
      return;
    }
    setClaimError("");
    setClaimSuccess("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/items/${params.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const json = await res.json();
      if (!res.ok) {
        setClaimError(json.error || "لم تتطابق الإجابات");
        await loadItem();
        return;
      }
      setClaimSuccess("تم التحقق من ملكيتك بنجاح! جارٍ نقلك إلى صفحة الاستلام الآمن...");
      await loadItem();
      if (json.claim?.id) {
        setTimeout(() => {
          router.push(`/handover/${json.claim.id}`);
        }, 1000);
      }
    } catch {
      setClaimError("حدث خطأ أثناء التحقق");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFraudSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push(`/login?next=/items/${params.id}`);
      return;
    }
    const res = await fetch("/api/fraud-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: params.id, reason: fraudReason }),
    });
    if (res.ok) {
      setFraudSent(true);
      setTimeout(() => {
        setFraudOpen(false);
        setFraudSent(false);
        setFraudReason("");
      }, 1200);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
        <Navbar />
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-12">
          <div className="h-[460px] animate-pulse rounded-[12px] border border-[#C8C4D5] bg-white" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
        <Navbar />
        <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-[24px] font-bold text-[#131B2E]">
            الغرض غير موجود
          </h1>
          <Link
            href="/search"
            className="rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white"
          >
            العودة لنتائج البحث
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const { item, collectionPoint, securityQuestions, claim } = data;
  const isLocked =
    claim?.lockedUntil && new Date(claim.lockedUntil).getTime() > Date.now();
  const remainingAttempts = Math.max(0, 3 - (claim?.attempts ?? 0));
  const photos = item.photos.length > 0 ? item.photos : [{ id: "0", url: "/images/item-wallet.png" }];
  const activePhoto = photos[activePhotoIdx] ?? photos[0];
  const totalPhotosCount = item.totalPhotoCount ?? photos.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-[14px] text-[#464553]">
          <Link href="/" className="hover:text-[#1F108E]">
            الرئيسية
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <Link href="/search?type=found" className="hover:text-[#1F108E]">
            المعثورات
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span className="font-semibold text-[#131B2E]">{item.title}</span>
        </nav>

        {/* Primary 2-Column Asymmetric Grid */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Right Column in RTL: Photo Gallery (7 cols) */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-[#C8C4D5] bg-white shadow-sm">
              <img
                src={activePhoto.url}
                alt={item.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-[#C8C4D5] bg-white/90 px-3 py-1.5 text-[12px] font-semibold text-[#131B2E] backdrop-blur-sm">
                <ImageIcon className="h-4 w-4 text-[#3730A3]" />
                <span>{totalPhotosCount} صور متاحة</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {[0, 1, 2].map((idx) => {
                const p = photos[idx];
                if (p) {
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`aspect-[4/3] overflow-hidden rounded-[12px] bg-white transition ${
                        activePhotoIdx === idx
                          ? "border-2 border-[#1F108E] ring-2 ring-[#1F108E]/20"
                          : "border border-[#C8C4D5]"
                      }`}
                    >
                      <img
                        src={p.url}
                        alt={`صورة ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                }
                return (
                  <div
                    key={idx}
                    className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-[#C8C4D5] bg-[#F2F3FF]/70 text-center text-[12px] text-[#464553]"
                  >
                    <Lock className="h-4 w-4 text-[#777584]" />
                    <span>مخفية حتى التحقق</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Left Column in RTL: Item Details & Claim (5 cols) */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* Main Info Card */}
            <div className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={item.status} />
                <span className="text-[12px] text-[#464553]">
                  رقم البلاغ: {item.referenceCode}
                </span>
              </div>

              <h1 className="text-[28px] font-bold leading-tight text-[#131B2E]">
                {item.title}
              </h1>

              {/* Metadata Grid */}
              <div className="grid grid-cols-3 gap-3 border-t border-[#C8C4D5] pt-4">
                <div className="rounded-[8px] bg-[#F2F3FF] p-3">
                  <div className="flex items-center gap-1 text-[12px] text-[#464553]">
                    <Tag className="h-3.5 w-3.5 text-[#3730A3]" />
                    <span>الفئة</span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold text-[#131B2E]">
                    {CATEGORY_LABEL_MAP[item.category] || item.category}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F2F3FF] p-3">
                  <div className="flex items-center gap-1 text-[12px] text-[#464553]">
                    <MapPin className="h-3.5 w-3.5 text-[#3730A3]" />
                    <span>الموقع</span>
                  </div>
                  <p className="mt-1 truncate text-[13px] font-semibold text-[#131B2E]">
                    {item.locationText}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F2F3FF] p-3">
                  <div className="flex items-center gap-1 text-[12px] text-[#464553]">
                    <Calendar className="h-3.5 w-3.5 text-[#3730A3]" />
                    <span>التاريخ</span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold text-[#131B2E]">
                    {item.dateFormatted}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="mb-1.5 text-[14px] font-semibold text-[#131B2E]">
                  الوصف العام
                </h2>
                <p className="text-[14px] leading-6 text-[#464553]">
                  {item.description}
                </p>
              </div>

              {claim?.status === "approved" ? (
                <Link
                  href={`/handover/${claim.id}`}
                  className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#16A34A] px-6 py-3.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#15803D]"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>عرض رمز الاستلام الآمن (QR)</span>
                </Link>
              ) : item.status === "returned" ? (
                <div className="rounded-[12px] bg-[#DCFCE7] px-4 py-3 text-center text-[14px] font-semibold text-[#166534]">
                  تم تسليم هذا الغرض لصاحبه بنجاح
                </div>
              ) : (
                <a
                  href="#verification-panel"
                  className="flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#1F108E]"
                >
                  <ShieldCheck className="h-5 w-5" />
                  <span>هذا الغرض لي</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setFraudOpen(true)}
                className="flex items-center justify-center gap-1.5 text-[12px] text-[#777584] hover:text-[#BA1A1A]"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>الإبلاغ عن إعلان مشبوه أو مخالف</span>
              </button>
            </div>

            {/* Collection Point & Small Map Card */}
            <div className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#1F108E]">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {collectionPoint
                      ? "نقطة الاستلام المعتمدة"
                      : "موقع الاحتفاظ بالغرض"}
                  </span>
                </div>
                <p className="text-[14px] font-semibold text-[#131B2E]">
                  {collectionPoint
                    ? collectionPoint.name
                    : "بحوزة واجد الغرض (تواصل آمن عبر المنصة)"}
                </p>
                <p className="text-[12px] text-[#464553]">
                  {collectionPoint
                    ? `${collectionPoint.address} • ${collectionPoint.openingHours}`
                    : "يتم التنسيق عبر نظام المراسلة الداخلي بعد التحقق من الملكية"}
                </p>
              </div>
              <MapPicker
                lat={collectionPoint?.lat ?? item.lat}
                lng={collectionPoint?.lng ?? item.lng}
                label={collectionPoint?.name ?? item.locationText}
                heightClass="h-[150px]"
              />
            </div>

            {/* Sensitive Details Section */}
            <div className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#131B2E]">
                  {item.sensitiveUnlocked ? (
                    <Unlock className="h-4 w-4 text-[#16A34A]" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#3730A3]" />
                  )}
                  <span>التفاصيل الحساسة</span>
                </div>
                <span className="rounded-full bg-[#F2F3FF] px-2.5 py-1 text-[12px] text-[#464553]">
                  {item.sensitiveUnlocked
                    ? "تم فتح التفاصيل"
                    : "تظهر بعد التحقق من الملكية"}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between rounded-[8px] border border-[#C8C4D5]/60 bg-[#F2F3FF] px-3.5 py-3 text-[13px]">
                  <span className="text-[#464553]">علامة مميزة</span>
                  <span
                    className={
                      item.sensitiveUnlocked
                        ? "font-semibold text-[#131B2E]"
                        : "select-none blur-[5px] opacity-70"
                    }
                  >
                    {item.sensitiveUnlocked
                      ? item.marks || "لا توجد علامات إضافية"
                      : "خدش بسيط في الزاوية العلوية"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[8px] border border-[#C8C4D5]/60 bg-[#F2F3FF] px-3.5 py-3 text-[13px]">
                  <span className="text-[#464553]">معرّف / رقم تسلسلي</span>
                  <span
                    className={
                      item.sensitiveUnlocked
                        ? "font-semibold text-[#131B2E]"
                        : "select-none blur-[5px] opacity-70"
                    }
                  >
                    {item.sensitiveUnlocked
                      ? item.serialHint || "غير مسجل"
                      : "358492019485721"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ownership Verification Modal / Panel Section */}
        {item.status !== "returned" && claim?.status !== "approved" && (
          <section
            id="verification-panel"
            className="flex flex-col gap-6 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C8C4D5] pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-6 w-6 text-[#3730A3]" />
                  <h2 className="text-[22px] font-semibold text-[#131B2E] sm:text-[24px]">
                    التحقق من ملكية الغرض
                  </h2>
                </div>
                <p className="mt-1 text-[14px] text-[#464553]">
                  أجب عن الأسئلة الأمنية التالية بدقة لإثبات ملكيتك واستلام
                  الغرض.
                </p>
              </div>

              <div className="w-full max-w-[240px]">
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#1F108E]">
                    الخطوة 1 من 2
                  </span>
                  <span className="text-[#464553]">50% مكتمل</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E7FF]">
                  <div className="h-full w-1/2 rounded-full bg-[#3730A3]" />
                </div>
              </div>
            </div>

            {claimError && (
              <div className="flex items-center gap-2 rounded-[12px] border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 py-3 text-[13px] font-semibold text-[#93000A]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{claimError}</span>
              </div>
            )}

            {claimSuccess && (
              <div className="flex items-center gap-2 rounded-[12px] border border-[#16A34A]/30 bg-[#DCFCE7] px-4 py-3 text-[13px] font-semibold text-[#166534]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{claimSuccess}</span>
              </div>
            )}

            {isLocked ? (
              <div className="rounded-[12px] border border-[#BA1A1A]/40 bg-[#FFDAD6]/60 p-5 text-[14px] text-[#93000A]">
                <p className="font-bold">
                  تم قفل المطالبة لهذا الغرض مؤقتًا لمدة 24 ساعة
                </p>
                <p className="mt-1">
                  لقد استنفدت الحد الأقصى للمحاولات (3 محاولات). يرجى المحاولة
                  مجددًا بعد انتهاء فترة القفل أو التواصل مع الدعم.
                </p>
              </div>
            ) : (
              <form onSubmit={handleClaimSubmit} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {securityQuestions.map((sq, idx) => (
                    <div key={sq.id}>
                      <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                        {idx + 1}. {sq.question}
                      </label>
                      <input
                        type="text"
                        required
                        value={answers[idx] || ""}
                        onChange={(e) => {
                          const next = [...answers];
                          next[idx] = e.target.value;
                          setAnswers(next);
                        }}
                        placeholder="اكتب إجابتك بدقة..."
                        className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="inline-flex items-center gap-2 rounded-[12px] border border-[#855300]/20 bg-[#FFDDB8]/50 px-4 py-2.5 text-[13px] text-[#2A1700]">
                    <AlertTriangle className="h-4 w-4 text-[#855300]" />
                    <span>
                      لديك {remainingAttempts} محاولات متبقية من أصل 3 للإجابة
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#3730A3] px-8 py-3.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#1F108E] disabled:opacity-60"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{submitting ? "جارٍ التحقق..." : "إرسال الطلب"}</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Three Verification Status States Showcase */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold text-[#131B2E]">
              حالات طلب التحقق
            </h2>
            <span className="text-[12px] text-[#464553]">
              توضيح لحالات الطلب المختلفة
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#FFDDB8]">
                <Clock className="h-5 w-5 text-[#653E00]" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FFDDB8] px-2.5 py-0.5 text-[12px] font-semibold text-[#653E00]">
                  قيد التحقق
                </span>
                <p className="mt-2 text-[13px] leading-6 text-[#464553]">
                  تم استلام إجاباتك وجارٍ مراجعتها للتحقق من تطابقها مع بيانات
                  الغرض.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                <CheckCircle2 className="h-5 w-5 text-[#3B35A7]" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#E2DFFF] px-2.5 py-0.5 text-[12px] font-semibold text-[#3B35A7]">
                  تم التحقق
                </span>
                <p className="mt-2 text-[13px] leading-6 text-[#464553]">
                  تطابقت إجاباتك بنجاح! يمكنك التوجه لنقطة الاستلام مع بطاقة
                  الهوية ورمز QR.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#FFDAD6]">
                <XCircle className="h-5 w-5 text-[#93000A]" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FFDAD6] px-2.5 py-0.5 text-[12px] font-semibold text-[#93000A]">
                  تم الرفض
                </span>
                <p className="mt-2 text-[13px] leading-6 text-[#464553]">
                  لم تتطابق الإجابات مع مواصفات الغرض. بعد 3 محاولات يتم القفل
                  لمدة 24 ساعة.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Fraud Report Modal */}
      {fraudOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#131B2E]/50 p-4">
          <div className="w-full max-w-[460px] rounded-[12px] bg-white p-6 shadow-xl">
            <h3 className="text-[18px] font-bold text-[#131B2E]">
              الإبلاغ عن إعلان مشبوه
            </h3>
            <p className="mt-1 text-[13px] text-[#464553]">
              أخبرنا بسبب البلاغ ليقوم فريق الإدارة بمراجعته فوراً.
            </p>
            {fraudSent ? (
              <div className="mt-4 rounded-[10px] bg-[#DCFCE7] p-4 text-center text-[14px] font-semibold text-[#166534]">
                تم استلام بلاغك بنجاح، شكرًا لمساهمتك.
              </div>
            ) : (
              <form onSubmit={handleFraudSubmit} className="mt-4 flex flex-col gap-3">
                <textarea
                  required
                  rows={3}
                  value={fraudReason}
                  onChange={(e) => setFraudReason(e.target.value)}
                  placeholder="مثال: اشتباه في تكرار الإعلان أو معلومات مضللة..."
                  className="w-full rounded-[12px] border border-[#C8C4D5] p-3 text-[14px]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setFraudOpen(false)}
                    className="rounded-[10px] border border-[#C8C4D5] px-4 py-2 text-[13px] font-semibold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="rounded-[10px] bg-[#BA1A1A] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    إرسال البلاغ
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
