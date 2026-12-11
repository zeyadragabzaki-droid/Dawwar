"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronLeft,
  Lock,
  MapPin,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MapPicker } from "@/components/items/MapPicker";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  CATEGORY_LABEL_MAP,
  EGYPT_LOCATIONS,
  ITEM_CATEGORIES,
  ITEM_COLORS,
} from "@/lib/constants";
import { formatDateDDMMYYYY } from "@/lib/format";

const STEPS = [
  { num: 1, title: "بيانات الغرض", subtitle: "الخطوة الحالية" },
  { num: 2, title: "المكان والتاريخ", subtitle: "موقع الفقدان" },
  { num: 3, title: "أسئلة الأمان", subtitle: "حماية الملكية" },
  { num: 4, title: "المراجعة والإرسال", subtitle: "تأكيد البلاغ" },
];

export default function ReportLostPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState("phone");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("أسود");
  const [marks, setMarks] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [locationText, setLocationText] = useState("محطة مترو السادات");
  const [lat, setLat] = useState(30.0444);
  const [lng, setLng] = useState(31.2357);
  const [dateEvent, setDateEvent] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [timeEvent, setTimeEvent] = useState("14:30");

  const [q1, setQ1] = useState("");
  const [a1, setA1] = useState("");
  const [q2, setQ2] = useState("");
  const [a2, setA2] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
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
      setPhotoUrls([data.url]);
    } catch {
      setError("تعذر رفع الصورة");
    } finally {
      setUploading(false);
    }
  }

  function validateStep(current: number): boolean {
    setError("");
    if (current === 1) {
      if (title.trim().length < 3) {
        setError("يرجى إدخال اسم واضح للغرض (3 أحرف على الأقل).");
        return false;
      }
      if (description.trim().length < 10) {
        setError("يرجى كتابة وصف تفصيلي للغرض (10 أحرف على الأقل).");
        return false;
      }
    }
    if (current === 2) {
      if (!locationText.trim() || !dateEvent) {
        setError("يرجى تحديد مكان وتاريخ الفقد.");
        return false;
      }
    }
    if (current === 3) {
      if (q1.trim().length < 5 || !a1.trim() || q2.trim().length < 5 || !a2.trim()) {
        setError("يرجى كتابة سؤالي أمان وإجابتيهما بدقة لحماية ملكية الغرض.");
        return false;
      }
    }
    return true;
  }

  function nextStep() {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  }

  function prevStep() {
    setError("");
    setStep((s) => Math.max(1, s - 1));
  }

  async function handleSubmit() {
    if (!validateStep(3)) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lost",
          category,
          title,
          description,
          color,
          marks,
          locationText,
          lat,
          lng,
          dateEvent,
          timeEvent,
          photoUrls,
          securityQuestions: [
            { question: q1, answer: a1 },
            { question: q2, answer: a2 },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال البلاغ");
        return;
      }
      router.push(`/account?created=${encodeURIComponent(data.item.referenceCode)}&matches=${data.matchCount || 0}`);
    } catch {
      setError("حدث خطأ أثناء إرسال البلاغ");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-8 pb-24 sm:px-6 md:pb-12">
        {/* Page Header & Breadcrumb */}
        <div className="flex flex-col gap-2">
          <nav className="flex items-center gap-2 text-[12px] text-[#464553]">
            <Link href="/" className="hover:text-[#1F108E]">
              الرئيسية
            </Link>
            <ChevronLeft className="h-3.5 w-3.5" />
            <Link href="/search?type=lost" className="hover:text-[#1F108E]">
              المفقودات
            </Link>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="font-semibold text-[#1F108E]">
              بلّغ عن غرض مفقود
            </span>
          </nav>

          <h1 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
            بلّغ عن غرض مفقود
          </h1>
          <p className="text-[15px] text-[#464553]">
            أدخل تفاصيل الغرض المفقود بدقة لنساعدك في مطابقته مع المعثورات
            المسجلة وإعادته إليك بأمان.
          </p>
        </div>

        {!authLoading && !user && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#FEA619] bg-[#FFDDB8]/40 p-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#2A1700]">
              <Lock className="h-5 w-5 text-[#653E00]" />
              <span>يجب تسجيل الدخول أولاً لتتمكن من حفظ البلاغ ومتابعة المطابقات.</span>
            </div>
            <Link
              href="/login?next=/report-lost"
              className="rounded-[12px] bg-[#3730A3] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#1F108E]"
            >
              تسجيل الدخول الآن
            </Link>
          </div>
        )}

        {/* 4-Step RTL Stepper */}
        <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-4 shadow-sm sm:p-6">
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {STEPS.map((s) => {
              const isActive = s.num === step;
              const isDone = s.num < step;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num < step) setStep(s.num);
                  }}
                  className={`flex flex-col items-center gap-2 text-center sm:flex-row sm:text-right ${
                    !isActive && !isDone ? "opacity-60" : ""
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold sm:h-10 sm:w-10 ${
                      isActive
                        ? "bg-[#3730A3] text-white shadow-sm"
                        : isDone
                        ? "bg-[#E2DFFF] text-[#1F108E] border border-[#3730A3]/30"
                        : "bg-[#EAEDFF] text-[#464553] border border-[#C8C4D5]"
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-5 w-5" /> : s.num}
                  </div>
                  <div className="flex flex-col">
                    <span
                      className={`text-[12px] font-semibold sm:text-[14px] ${
                        isActive ? "text-[#1F108E]" : "text-[#464553]"
                      }`}
                    >
                      {s.title}
                    </span>
                    <span className="hidden text-[11px] text-[#777584] sm:block">
                      {isActive ? "الخطوة الحالية" : s.subtitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 12-Col Grid: 8 cols Form + 4 cols Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-8">
            {error && (
              <div className="flex items-center gap-2 rounded-[12px] border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 py-3 text-[13px] font-semibold text-[#93000A]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Item Details */}
            {step === 1 && (
              <section className="flex flex-col gap-6 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
                  <h2 className="text-[20px] font-semibold text-[#131B2E]">
                    1. بيانات الغرض
                  </h2>
                  <span className="rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#3B35A7]">
                    مطلوب
                  </span>
                </div>

                {/* Category Chips */}
                <div>
                  <label className="mb-3 block text-[14px] font-semibold text-[#131B2E]">
                    فئة الغرض المفقود <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {ITEM_CATEGORIES.map((cat) => {
                      const active = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`rounded-full px-4 py-2 text-[14px] transition ${
                            active
                              ? "border-2 border-[#3730A3] bg-[#E2DFFF] font-semibold text-[#3B35A7]"
                              : "border border-[#C8C4D5] bg-white text-[#464553] hover:bg-[#F2F3FF]"
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Item Name */}
                <div>
                  <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                    اسم الغرض <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: هاتف آيفون 14 برو"
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] text-[#131B2E] focus:border-[#3730A3] focus:outline-none"
                  />
                  {title.trim().length >= 3 && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#16A34A]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>ممتاز! الاسم واضح ويساعد في سرعة المطابقة.</span>
                    </p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                    وصف تفصيلي للغرض <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="هاتف آيفون 14 برو سعة 256 جيجابايت، داخل جراب شفاف، الشاشة بها واقي زجاجي..."
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] text-[#131B2E] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>

                {/* Color & Marks */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                      اللون الأساسي
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ITEM_COLORS.map((c) => {
                        const active = color === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setColor(c.id)}
                            className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-[13px] transition ${
                              active
                                ? "border-2 border-[#3730A3] bg-[#E2DFFF] font-semibold text-[#3B35A7]"
                                : "border border-[#C8C4D5] bg-white text-[#464553]"
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-[#C8C4D5]"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{c.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                      علامات مميزة
                    </label>
                    <input
                      type="text"
                      value={marks}
                      onChange={(e) => setMarks(e.target.value)}
                      placeholder="خدش بسيط في الزاوية العلوية اليسرى"
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#777584]">
                      تُحفظ العلامات المميزة بسرية ولا تظهر للعامة
                    </p>
                  </div>
                </div>

                {/* Optional Photo Upload */}
                <div>
                  <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                    صورة للغرض (اختياري)
                  </label>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-[#C8C4D5] bg-[#F2F3FF] p-6 text-center transition hover:border-[#3730A3]">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                      <Upload className="h-5 w-5 text-[#3730A3]" />
                    </div>
                    <span className="text-[14px] font-semibold text-[#131B2E]">
                      {uploading
                        ? "جارٍ رفع الصورة..."
                        : photoUrls.length > 0
                        ? "تم إرفاق الصورة بنجاح (اضغط للتغيير)"
                        : "اسحب الصورة وأفلتها هنا، أو اضغط للاختيار"}
                    </span>
                    <span className="text-[12px] text-[#464553]">
                      PNG, JPG بحد أقصى 5 ميجابايت
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {photoUrls[0] && (
                    <img
                      src={photoUrls[0]}
                      alt="معاينة الغرض"
                      className="mt-3 h-24 w-24 rounded-[10px] border border-[#C8C4D5] object-cover"
                    />
                  )}
                </div>
              </section>
            )}

            {/* Step 2: Location & Date */}
            {step === 2 && (
              <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
                  <h2 className="text-[20px] font-semibold text-[#131B2E]">
                    2. المكان والتاريخ
                  </h2>
                  <span className="rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#3B35A7]">
                    موقع الفقدان
                  </span>
                </div>

                <div>
                  <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                    اختر موقعًا شائعًا أو اكتب العنوان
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
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3730A3]" />
                    <input
                      type="text"
                      value={locationText}
                      onChange={(e) => setLocationText(e.target.value)}
                      placeholder="مثال: محطة مترو السادات، ميدان التحرير"
                      className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[13px] text-[#464553]">
                    اضغط على الخريطة لتحديد الموقع الدقيق:
                  </p>
                  <MapPicker
                    lat={lat}
                    lng={lng}
                    label={locationText}
                    interactive
                    onPick={(newLat, newLng) => {
                      setLat(newLat);
                      setLng(newLng);
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                      تاريخ الفقد (DD/MM/YYYY)
                    </label>
                    <input
                      type="date"
                      value={dateEvent}
                      onChange={(e) => setDateEvent(e.target.value)}
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-[14px] font-semibold text-[#131B2E]">
                      الوقت التقريبي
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
            )}

            {/* Step 3: Security Questions */}
            {step === 3 && (
              <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFDDB8]">
                      <ShieldCheck className="h-5 w-5 text-[#653E00]" />
                    </div>
                    <h2 className="text-[20px] font-semibold text-[#131B2E]">
                      3. أسئلة الأمان
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#FFDDB8] px-3 py-1 text-[12px] font-semibold text-[#653E00]">
                    حماية الملكية
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] p-4">
                  <Lock className="h-5 w-5 shrink-0 text-[#3730A3]" />
                  <p className="text-[14px] font-semibold text-[#131B2E]">
                    أسئلة الأمان تحمي غرضك، فلن يستلمه إلا من يعرف إجاباتها
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#C8C4D5] p-4">
                  <div>
                    <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                      سؤال الأمان الأول <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={q1}
                      onChange={(e) => setQ1(e.target.value)}
                      placeholder="مثال: ما صورة خلفية شاشة هاتفك؟"
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                      إجابة السؤال الأول <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={a1}
                      onChange={(e) => setA1(e.target.value)}
                      placeholder="تُحفظ الإجابة مشفرة تماماً"
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#C8C4D5] p-4">
                  <div>
                    <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                      سؤال الأمان الثاني <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={q2}
                      onChange={(e) => setQ2(e.target.value)}
                      placeholder="مثال: ما آخر 4 أرقام من الرقم التسلسلي أو اسم الشبكة المحفوظة؟"
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                      إجابة السؤال الثاني <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={a2}
                      onChange={(e) => setA2(e.target.value)}
                      placeholder="تُحفظ الإجابة مشفرة تماماً"
                      className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Step 4: Review & Submit */}
            {step === 4 && (
              <section className="flex flex-col gap-5 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
                  <h2 className="text-[20px] font-semibold text-[#131B2E]">
                    4. المراجعة والإرسال
                  </h2>
                  <span className="rounded-full bg-[#DCFCE7] px-3 py-1 text-[12px] font-semibold text-[#166534]">
                    جاهز للإرسال
                  </span>
                </div>

                <dl className="grid grid-cols-1 gap-4 text-[14px] sm:grid-cols-2">
                  <div className="rounded-[10px] bg-[#F2F3FF] p-3">
                    <dt className="text-[12px] text-[#464553]">الفئة</dt>
                    <dd className="font-semibold text-[#131B2E]">
                      {CATEGORY_LABEL_MAP[category] || category}
                    </dd>
                  </div>
                  <div className="rounded-[10px] bg-[#F2F3FF] p-3">
                    <dt className="text-[12px] text-[#464553]">اسم الغرض</dt>
                    <dd className="font-semibold text-[#131B2E]">{title}</dd>
                  </div>
                  <div className="rounded-[10px] bg-[#F2F3FF] p-3">
                    <dt className="text-[12px] text-[#464553]">المكان</dt>
                    <dd className="font-semibold text-[#131B2E]">{locationText}</dd>
                  </div>
                  <div className="rounded-[10px] bg-[#F2F3FF] p-3">
                    <dt className="text-[12px] text-[#464553]">تاريخ الفقد</dt>
                    <dd className="font-semibold text-[#131B2E]">
                      {formatDateDDMMYYYY(dateEvent)}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-[10px] border border-[#C8C4D5] p-4 text-[14px]">
                  <p className="font-semibold text-[#131B2E]">الوصف:</p>
                  <p className="mt-1 text-[#464553]">{description}</p>
                </div>

                <div className="rounded-[10px] border border-[#C8C4D5] bg-[#FAF8FF] p-4 text-[13px] text-[#464553]">
                  <p className="font-semibold text-[#131B2E]">أسئلة الأمان المحددة:</p>
                  <ul className="mt-2 list-disc space-y-1 pr-5">
                    <li>{q1}</li>
                    <li>{q2}</li>
                  </ul>
                </div>
              </section>
            )}

            {/* Desktop Action Buttons */}
            <div className="hidden items-center justify-between pt-2 md:flex">
              {step < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex items-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white shadow-sm hover:bg-[#1F108E]"
                >
                  <span>التالي</span>
                  <ArrowLeft className="h-[18px] w-[18px]" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || !user}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 rounded-[12px] bg-[#3730A3] px-8 py-3 text-[14px] font-semibold text-white shadow-sm hover:bg-[#1F108E] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-[18px] w-[18px]" />
                  <span>{submitting ? "جارٍ إرسال البلاغ..." : "إرسال البلاغ"}</span>
                </button>
              )}

              <button
                type="button"
                disabled={step === 1}
                onClick={prevStep}
                className="inline-flex items-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-white px-6 py-3 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF] disabled:opacity-40"
              >
                <ArrowRight className="h-[18px] w-[18px]" />
                <span>السابق</span>
              </button>
            </div>
          </div>

          {/* 4-Col Sticky Summary Sidebar */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
                <h3 className="text-[20px] font-semibold text-[#131B2E]">
                  ملخص البلاغ
                </h3>
                <span className="rounded-full bg-[#FFDAD6] px-3 py-1 text-[12px] font-semibold text-[#93000A]">
                  مفقود
                </span>
              </div>

              <div className="mt-4 flex flex-col divide-y divide-[#C8C4D5]/50 text-[14px]">
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#464553]">الفئة</span>
                  <span className="font-semibold text-[#131B2E]">
                    {CATEGORY_LABEL_MAP[category] || category}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-[#464553]">اسم الغرض</span>
                  <span className="truncate font-semibold text-[#131B2E]">
                    {title || "لم يُحدد بعد"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#464553]">اللون</span>
                  <span className="font-semibold text-[#131B2E]">{color}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#464553]">المكان</span>
                  <span className="font-semibold text-[#131B2E]">
                    {locationText}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#464553]">تاريخ الفقد</span>
                  <span className="font-semibold text-[#131B2E]">
                    {formatDateDDMMYYYY(dateEvent)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#464553]">حالة الأمان</span>
                  <span className="rounded-full bg-[#FFDDB8] px-2.5 py-0.5 text-[12px] font-semibold text-[#653E00]">
                    {q1 && q2 ? "سؤالان مكتملان" : "سؤالان مطلوبان"}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] p-4">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[#3730A3]" />
                <p className="text-[12px] leading-5 text-[#464553]">
                  سيتم إشعارك فورًا داخل المنصة وعبر البريد الإلكتروني عند العثور
                  على أي غرض مطابق بنسبة 60% أو أكثر.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar (44px touch targets) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center gap-3 border-t border-[#C8C4D5] bg-white px-4 py-3 shadow-[0px_-4px_8px_#131b2e14] md:hidden">
        {step < 4 ? (
          <button
            type="button"
            onClick={nextStep}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-4 text-[14px] font-semibold text-white"
          >
            <span>التالي</span>
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting || !user}
            onClick={handleSubmit}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-4 text-[14px] font-semibold text-white disabled:opacity-60"
          >
            <span>{submitting ? "جارٍ الإرسال..." : "إرسال البلاغ"}</span>
          </button>
        )}

        <button
          type="button"
          disabled={step === 1}
          onClick={prevStep}
          className="flex min-h-[44px] min-w-[110px] items-center justify-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-white px-4 text-[14px] font-semibold text-[#131B2E] disabled:opacity-40"
        >
          <ArrowRight className="h-5 w-5" />
          <span>السابق</span>
        </button>
      </div>

      <Footer />
    </div>
  );
}
