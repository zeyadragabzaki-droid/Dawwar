"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MapPicker } from "@/components/items/MapPicker";
import { useAuth } from "@/components/providers/AuthProvider";
import { EGYPT_LOCATIONS, ITEM_CATEGORIES, ITEM_COLORS } from "@/lib/constants";
import { formatDistanceArabic } from "@/lib/format";

interface NearbyPoint {
  id: string;
  name: string;
  address: string;
  openingHours: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export default function ReportFoundPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [category, setCategory] = useState("wallet");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("أسود");
  const [marks, setMarks] = useState("");

  const [locationText, setLocationText] = useState("محطة مترو السادات");
  const [lat, setLat] = useState(30.0444);
  const [lng, setLng] = useState(31.2357);
  const [dateEvent, setDateEvent] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [timeEvent, setTimeEvent] = useState("14:30");

  const [handoverMode, setHandoverMode] = useState<
    "collection_point" | "keep_with_finder"
  >("collection_point");
  const [collectionPointId, setCollectionPointId] = useState<string>("cp-sadat");
  const [nearbyPoints, setNearbyPoints] = useState<NearbyPoint[]>([]);

  const [q1, setQ1] = useState("");
  const [a1, setA1] = useState("");
  const [q2, setQ2] = useState("");
  const [a2, setA2] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/collection-points?lat=${lat}&lng=${lng}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.collectionPoints)) {
          setNearbyPoints(data.collectionPoints);
          if (data.collectionPoints[0] && !collectionPointId) {
            setCollectionPointId(data.collectionPoints[0].id);
          }
        }
      })
      .catch(() => {});
  }, [lat, lng, collectionPointId]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoUrls.length >= 4) {
      setError("الحد الأقصى 4 صور للغرض.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر رفع الصورة");
        return;
      }
      setPhotoUrls((prev) => [...prev, data.url].slice(0, 4));
    } catch {
      setError("تعذر رفع الصورة");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (description.trim().length < 8) {
      setError("يرجى كتابة وصف مختصر للغرض (8 أحرف على الأقل).");
      return;
    }

    const derivedTitle =
      title.trim() || description.trim().split(/\s+/).slice(0, 4).join(" ");

    const securityQuestions =
      q1.trim() && a1.trim() && q2.trim() && a2.trim()
        ? [
            { question: q1.trim(), answer: a1.trim() },
            { question: q2.trim(), answer: a2.trim() },
          ]
        : [];

    setSubmitting(true);
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "found",
          category,
          title: derivedTitle,
          description,
          color,
          marks,
          locationText,
          lat,
          lng,
          dateEvent,
          timeEvent,
          photoUrls,
          handoverMode,
          collectionPointId:
            handoverMode === "collection_point" ? collectionPointId : null,
          securityQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر نشر بلاغ العثور");
        return;
      }
      setCreatedRef(data.item.referenceCode);
      setTimeout(() => {
        router.push(`/items/${data.item.id}`);
      }, 1400);
    } catch {
      setError("حدث خطأ أثناء نشر البلاغ");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
              <Sparkles className="h-4 w-4 text-[#3730A3]" />
              <span>مساهمة في إعادة المفقودات</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
              سجّل غرضًا وجدته
            </h1>
            <p className="text-[15px] text-[#464553]">
              أضف تفاصيل الغرض الذي عثرت عليه لمساعدة صاحبه في الوصول إليه بأمان
              وسرعة.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[14px] text-[#464553]">
            <Clock className="h-4 w-4 text-[#3730A3]" />
            <span>يستغرق التسجيل أقل من دقيقتين</span>
          </div>
        </div>

        {!authLoading && !user && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#FEA619] bg-[#FFDDB8]/40 p-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#2A1700]">
              <Lock className="h-5 w-5 text-[#653E00]" />
              <span>يجب تسجيل الدخول أولاً لنشر غرض عثرت عليه.</span>
            </div>
            <Link
              href="/login?next=/report-found"
              className="rounded-[12px] bg-[#3730A3] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1F108E]"
            >
              تسجيل الدخول الآن
            </Link>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Right Column (8 cols): Form Sections */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            {error && (
              <div className="flex items-center gap-2 rounded-[12px] border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 py-3 text-[13px] font-semibold text-[#93000A]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Section 1: Photos (up to 4) */}
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E2DFFF] text-[14px] font-semibold text-[#0F0069]">
                    1
                  </span>
                  <h2 className="text-[20px] font-semibold text-[#131B2E]">
                    صور الغرض
                  </h2>
                </div>
                <span className="text-[12px] text-[#464553]">حتى 4 صور واضحة</span>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-[#C8C4D5] bg-[#F2F3FF]/60 p-6 text-center transition hover:border-[#3730A3]">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C8C4D5] bg-white shadow-sm">
                  <Upload className="h-5 w-5 text-[#3730A3]" />
                </div>
                <span className="text-[14px] font-semibold text-[#131B2E]">
                  {uploading
                    ? "جارٍ رفع الصورة..."
                    : "اسحب الصور وأفلتها هنا، أو اضغط للاختيار"}
                </span>
                <span className="text-[12px] text-[#464553]">
                  يدعم PNG, JPG بحد أقصى 5 ميجابايت للصورة
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((slot) => {
                  const url = photoUrls[slot];
                  if (url) {
                    return (
                      <div
                        key={slot}
                        className="relative aspect-square overflow-hidden rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF]"
                      >
                        <img
                          src={url}
                          alt={`صورة ${slot + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoUrls((prev) => prev.filter((_, i) => i !== slot))
                          }
                          aria-label="حذف الصورة"
                          className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#BA1A1A] shadow-sm hover:bg-white"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        {slot === 0 && (
                          <span className="absolute bottom-2 right-2 rounded-full bg-[#131B2E]/75 px-2 py-0.5 text-[11px] text-white">
                            الصورة الرئيسية
                          </span>
                        )}
                      </div>
                    );
                  }
                  return (
                    <label
                      key={slot}
                      className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-[#C8C4D5] bg-[#F2F3FF]/40 text-[#464553] transition hover:border-[#3730A3]"
                    >
                      <Plus className="h-5 w-5" />
                      <span className="text-[12px]">إضافة صورة</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Category & Description */}
            <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E2DFFF] text-[14px] font-semibold text-[#0F0069]">
                  2
                </span>
                <h2 className="text-[20px] font-semibold text-[#131B2E]">
                  التصنيف والوصف
                </h2>
              </div>

              <div>
                <label className="mb-3 block text-[14px] font-semibold text-[#131B2E]">
                  اختر فئة الغرض
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {ITEM_CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex items-center justify-center rounded-[12px] px-4 py-3.5 text-[14px] font-semibold transition ${
                          active
                            ? "border-2 border-[#1F108E] bg-[#E2DFFF]/40 text-[#1F108E]"
                            : "border border-[#C8C4D5] bg-white text-[#131B2E] hover:bg-[#F2F3FF]"
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    اسم مختصر للغرض
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: محفظة جلد بنية"
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    اللون
                  </label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full rounded-[12px] border border-[#C8C4D5] bg-white px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  >
                    {ITEM_COLORS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                  وصف مختصر للغرض <span className="text-[#BA1A1A]">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثال: محفظة جلدية بنية اللون، وُجدت بالقرب من بوابة الخروج..."
                  className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
                <p className="mt-1.5 text-[12px] text-[#464553]">
                  تجنّب كتابة أرقام الهوية أو تفاصيل حساسة ظاهرة؛ سنطلبها من
                  المالك للتحقق.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                  علامة مميزة سرية (للتحقق فقط، لا تظهر للعامة)
                </label>
                <input
                  type="text"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder="مثال: رقم أو ملصق داخلي لا يعرفه إلا المالك"
                  className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
              </div>
            </section>

            {/* Section 3: Location Map Picker & Date/Time */}
            <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E2DFFF] text-[14px] font-semibold text-[#0F0069]">
                  3
                </span>
                <h2 className="text-[20px] font-semibold text-[#131B2E]">
                  مكان وزمان العثور
                </h2>
              </div>

              <div>
                <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                  حدد الموقع على الخريطة
                </label>
                <div className="mb-3 flex flex-wrap gap-2">
                  {EGYPT_LOCATIONS.map((loc) => (
                    <button
                      key={loc.name}
                      type="button"
                      onClick={() => {
                        setLocationText(loc.name);
                        setLat(loc.lat);
                        setLng(loc.lng);
                      }}
                      className={`rounded-full px-3 py-1.5 text-[12px] transition ${
                        locationText === loc.name
                          ? "bg-[#3730A3] font-semibold text-white"
                          : "border border-[#C8C4D5] bg-[#F2F3FF] text-[#464553]"
                      }`}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>
                <div className="relative mb-3">
                  <MapPin className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3730A3]" />
                  <input
                    type="text"
                    value={locationText}
                    onChange={(e) => setLocationText(e.target.value)}
                    placeholder="محطة مترو السادات، ميدان التحرير، القاهرة"
                    className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <MapPicker
                  lat={lat}
                  lng={lng}
                  label={locationText}
                  interactive
                  extraPins={EGYPT_LOCATIONS.map((l) => ({
                    lat: l.lat,
                    lng: l.lng,
                    label: l.name,
                  }))}
                  onPick={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                  heightClass="h-[260px]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#131B2E]">
                    <Calendar className="h-4 w-4 text-[#3730A3]" />
                    <span>تاريخ العثور (DD/MM/YYYY)</span>
                  </label>
                  <input
                    type="date"
                    value={dateEvent}
                    onChange={(e) => setDateEvent(e.target.value)}
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#131B2E]">
                    <Clock className="h-4 w-4 text-[#3730A3]" />
                    <span>الوقت التقريبي</span>
                  </label>
                  <input
                    type="time"
                    value={timeEvent}
                    onChange={(e) => setTimeEvent(e.target.value)}
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Section 4: Handover Choice Radio Cards */}
            <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E2DFFF] text-[14px] font-semibold text-[#0F0069]">
                  4
                </span>
                <h2 className="text-[20px] font-semibold text-[#131B2E]">
                  طريقة تسليم الغرض
                </h2>
              </div>

              <div className="flex flex-col gap-4">
                {/* Option 1: Partner Drop-off */}
                <div
                  onClick={() => setHandoverMode("collection_point")}
                  className={`cursor-pointer rounded-[12px] p-5 transition ${
                    handoverMode === "collection_point"
                      ? "border-2 border-[#1F108E] bg-[#E2DFFF]/20"
                      : "border border-[#C8C4D5] bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={handoverMode === "collection_point"}
                        onChange={() => setHandoverMode("collection_point")}
                        className="h-4 w-4 accent-[#1F108E]"
                      />
                      <span className="text-[14px] font-semibold text-[#131B2E]">
                        سلّمه لنقطة استلام شريكة
                      </span>
                    </div>
                    <span className="rounded-full bg-[#E2DFFF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F0069]">
                      الأكثر أمانًا
                    </span>
                  </div>
                  <p className="mt-1.5 pr-6 text-[13px] text-[#464553]">
                    سلّم الغرض لأقرب نقطة معتمدة لتتولى حفظه والتحقق من صاحبه.
                  </p>

                  {handoverMode === "collection_point" && (
                    <div className="mt-4 flex flex-col gap-2.5 border-t border-[#C8C4D5]/70 pt-4">
                      {nearbyPoints.slice(0, 3).map((cp) => {
                        const selected = collectionPointId === cp.id;
                        return (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setCollectionPointId(cp.id);
                            }}
                            className={`flex items-center justify-between rounded-[8px] border p-3 text-right transition ${
                              selected
                                ? "border-[#1F108E] bg-white shadow-sm"
                                : "border-[#C8C4D5] bg-white/80 hover:border-[#3730A3]"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <MapPin
                                className={`h-5 w-5 shrink-0 ${
                                  selected ? "text-[#1F108E]" : "text-[#777584]"
                                }`}
                              />
                              <div>
                                <div className="text-[14px] font-semibold text-[#131B2E]">
                                  {cp.name}
                                </div>
                                <div className="text-[12px] text-[#464553]">
                                  {cp.openingHours}
                                </div>
                              </div>
                            </div>
                            <span className="rounded-full bg-[#F2F3FF] px-2.5 py-1 text-[12px] font-semibold text-[#1F108E]">
                              {formatDistanceArabic(cp.distanceKm)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Option 2: Keep Until Contacted */}
                <div
                  onClick={() => setHandoverMode("keep_with_finder")}
                  className={`cursor-pointer rounded-[12px] p-5 transition ${
                    handoverMode === "keep_with_finder"
                      ? "border-2 border-[#1F108E] bg-[#E2DFFF]/20"
                      : "border border-[#C8C4D5] bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={handoverMode === "keep_with_finder"}
                      onChange={() => setHandoverMode("keep_with_finder")}
                      className="h-4 w-4 accent-[#1F108E]"
                    />
                    <span className="text-[14px] font-semibold text-[#131B2E]">
                      سأحتفظ به حتى يتواصل صاحبه
                    </span>
                  </div>
                  <p className="mt-1.5 pr-6 text-[13px] text-[#464553]">
                    سيتواصل معك المالك عبر نظام المراسلة الآمن في دوّر بعد
                    التحقق من الملكية، دون مشاركة رقم هاتفك للعامة.
                  </p>
                </div>
              </div>
            </section>

            {/* Optional Security Questions for Finder */}
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <h3 className="text-[16px] font-semibold text-[#131B2E]">
                أسئلة التحقق للمالك (اختياري — يُوصى بإضافتها)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={q1}
                  onChange={(e) => setQ1(e.target.value)}
                  placeholder="سؤال 1 (مثال: ما لون الجراب؟)"
                  className="rounded-[12px] border border-[#C8C4D5] px-4 py-2.5 text-[13px]"
                />
                <input
                  type="text"
                  value={a1}
                  onChange={(e) => setA1(e.target.value)}
                  placeholder="إجابة السؤال 1"
                  className="rounded-[12px] border border-[#C8C4D5] px-4 py-2.5 text-[13px]"
                />
                <input
                  type="text"
                  value={q2}
                  onChange={(e) => setQ2(e.target.value)}
                  placeholder="سؤال 2 (مثال: ما البطاقة الموجودة بالداخل؟)"
                  className="rounded-[12px] border border-[#C8C4D5] px-4 py-2.5 text-[13px]"
                />
                <input
                  type="text"
                  value={a2}
                  onChange={(e) => setA2(e.target.value)}
                  placeholder="إجابة السؤال 2"
                  className="rounded-[12px] border border-[#C8C4D5] px-4 py-2.5 text-[13px]"
                />
              </div>
            </section>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting || !user}
                className="inline-flex items-center gap-2 rounded-[12px] bg-[#3730A3] px-8 py-3.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#1F108E] disabled:opacity-60"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>{submitting ? "جارٍ النشر..." : "نشر بلاغ العثور"}</span>
              </button>
            </div>
          </div>

          {/* Left Column (4 cols): Privacy Note & Success Preview */}
          <aside className="flex flex-col gap-6 lg:col-span-4">
            <div className="rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                  <ShieldCheck className="h-5 w-5 text-[#3730A3]" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-[#131B2E]">
                    حماية الخصوصية والأمان
                  </h3>
                  <p className="mt-1 text-[13px] leading-5 text-[#464553]">
                    نخفي التفاصيل الدقيقة حتى يتم التحقق من الملكية
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[12px] text-[#464553]">
                  {createdRef ? "تم النشر بنجاح" : "معاينة حالة النجاح"}
                </span>
                <span className="rounded-full bg-[#E2DFFF] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F0069]">
                  {createdRef ? "مسجّل" : "جاهز"}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF]/70 p-5 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#3730A3] text-white shadow-sm">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-1 text-[20px] font-semibold text-[#131B2E]">
                  شكرًا لأمانتك
                </h3>
                <p className="text-[13px] leading-5 text-[#464553]">
                  تم تسجيل الغرض بنجاح. سنقوم بإشعارك فور مطابقته مع بلاغ مفقود.
                </p>
                <div className="mt-2 flex w-full items-center justify-between border-t border-[#C8C4D5]/60 pt-3 text-[13px]">
                  <span className="text-[#464553]">رقم المرجع:</span>
                  <span className="font-semibold text-[#1F108E]">
                    {createdRef || "#DW-2025-NEW"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </form>
      </main>

      <Footer />
    </div>
  );
}
