import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  Building2,
  FileSearch,
  HandHeart,
  Lock,
  PackageCheck,
  PlusCircle,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HomeSearchCard } from "@/components/home/HomeSearchCard";
import { ItemCard } from "@/components/items/ItemCard";
import { readDb } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDb();

  const recentFound = db.items
    .filter((i) => i.type === "found" && i.status !== "rejected")
    .sort(
      (a, b) =>
        new Date(b.dateEvent || b.createdAt).getTime() -
        new Date(a.dateEvent || a.createdAt).getTime()
    )
    .slice(0, 6)
    .map((item) => {
      const primaryPhoto =
        db.itemPhotos.find((p) => p.itemId === item.id && p.isPrimary)?.url ||
        db.itemPhotos.find((p) => p.itemId === item.id)?.url ||
        "/images/item-wallet.png";
      const cp = item.collectionPointId
        ? db.collectionPoints.find((c) => c.id === item.collectionPointId)
        : null;
      return {
        ...item,
        photoUrl: primaryPhoto,
        dateFormatted: formatDateDDMMYYYY(item.dateEvent),
        collectionPointName: cp?.name ?? null,
      };
    });

  const howItWorksSteps = [
    {
      num: "01",
      title: "بلّغ",
      desc: "سجّل مواصفات الغرض المفقود ومكان وتاريخ فقده بدقة.",
      icon: FileSearch,
    },
    {
      num: "02",
      title: "استقبل ترشيحات",
      desc: "يقوم النظام بمطابقة بلاغك وإرسال إشعارات بالمعثورات المشابهة.",
      icon: BellRing,
    },
    {
      num: "03",
      title: "أثبت ملكيتك",
      desc: "أجب عن أسئلة الأمان المخصصة للتأكد من أنك المالك الحقيقي.",
      icon: UserCheck,
    },
    {
      num: "04",
      title: "استلم غرضك بأمان",
      desc: "توجّه إلى أقرب نقطة استلام شريكة لاستلام غرضك بسهولة.",
      icon: PackageCheck,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar variant="amber" />

      <main className="flex flex-1 flex-col gap-12 pb-12">
        {/* 2. Hero Section */}
        <section className="w-full bg-[#F2F3FF]/60 px-4 py-10 sm:px-8 lg:px-16 lg:py-14">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Right Column in RTL: Headline, Subtext & Search Card */}
            <div className="flex flex-col items-start gap-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E2DFFF] px-3.5 py-1.5 text-[12px] font-semibold text-[#0F0069]">
                <ShieldCheck className="h-4 w-4 text-[#3730A3]" />
                <span>منصة المفقودات والمعثورات الموثوقة في مصر</span>
              </div>

              <h1 className="text-[32px] font-bold leading-[44px] text-[#131B2E] sm:text-[40px] sm:leading-[56px]">
                ضاع منك شيء؟ خلّينا نلاقيه معاك.
              </h1>

              <p className="max-w-[672px] text-[16px] leading-7 text-[#464553]">
                ابحث بين آلاف الأغراض التي عثر عليها أشخاص في أماكن عامة، ونرتّب
                لك استلامها بأمان.
              </p>

              <HomeSearchCard />
            </div>

            {/* Left Column in RTL: Clean Illustration */}
            <div className="lg:col-span-5">
              <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-4 shadow-[0px_4px_6px_-1px_#0000001a,0px_2px_4px_-2px_#0000001a]">
                <div className="relative h-[260px] w-full overflow-hidden rounded-[8px] bg-[#F2F3FF] sm:h-[340px]">
                  <img
                    src="/images/hero-items.png"
                    alt="أغراض مفقودة شائعة: محفظة، هاتف، مفاتيح، حقيبة"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Two Large Action Cards */}
        <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Lost Something Card */}
            <div className="flex flex-col justify-between gap-6 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#FFDAD6]">
                  <SearchCheck className="h-7 w-7 text-[#93000A]" />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[22px] font-semibold text-[#131B2E] sm:text-[24px]">
                    فقدت شيئًا
                  </h2>
                  <p className="text-[14px] leading-6 text-[#464553]">
                    أضف تفاصيل الغرض المفقود ومكان وتاريخ الفقد، وسنبدأ فورًا في
                    مطابقته مع البلاغات المسجلة.
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Link
                  href="/report-lost"
                  className="inline-flex items-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#1F108E]"
                >
                  <PlusCircle className="h-[18px] w-[18px]" />
                  <span>سجّل بلاغ فقد الآن</span>
                </Link>
              </div>
            </div>

            {/* Found Something Card */}
            <div className="flex flex-col justify-between gap-6 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                  <HandHeart className="h-7 w-7 text-[#1F108E]" />
                </div>
                <div className="flex flex-col gap-2">
                  <h2 className="text-[22px] font-semibold text-[#131B2E] sm:text-[24px]">
                    وجدت شيئًا
                  </h2>
                  <p className="text-[14px] leading-6 text-[#464553]">
                    ساعد في إعادة الغرض لصاحبه بسهولة وأمان عبر تسجيله أو تسليمه
                    لأقرب نقطة شريكة معتمدة.
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Link
                  href="/report-found"
                  className="inline-flex items-center gap-2 rounded-[12px] border border-[#C8C4D5] bg-white px-6 py-3 text-[14px] font-semibold text-[#131B2E] transition hover:bg-[#F2F3FF]"
                >
                  <PlusCircle className="h-[18px] w-[18px] text-[#3730A3]" />
                  <span>أضف غرضًا معثورًا عليه</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Stats Strip */}
        <section className="w-full border-y border-[#C8C4D5] bg-[#F2F3FF] px-4 py-8 sm:px-16">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 divide-y divide-[#C8C4D5] md:grid-cols-3 md:divide-x md:divide-x-reverse md:divide-y-0">
            <div className="flex flex-col items-center gap-1 p-4 text-center">
              <span className="text-[32px] font-bold leading-[44px] text-[#1F108E]">
                12,450+
              </span>
              <span className="text-[14px] text-[#464553]">أغراض تم تسليمها</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-4 text-center">
              <span className="text-[32px] font-bold leading-[44px] text-[#1F108E]">
                {db.collectionPoints.length > 6 ? db.collectionPoints.length : 85}
              </span>
              <span className="text-[14px] text-[#464553]">نقاط استلام شريكة</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-4 text-center">
              <span className="text-[32px] font-bold leading-[44px] text-[#1F108E]">
                48 ساعة
              </span>
              <span className="text-[14px] text-[#464553]">متوسط وقت الاسترجاع</span>
            </div>
          </div>
        </section>

        {/* 5. How It Works (4 RTL Steps) */}
        <section
          id="how-it-works"
          className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-10 px-4 pt-4 sm:px-6"
        >
          <div className="max-w-[672px] text-center">
            <h2 className="text-[28px] font-bold leading-[40px] text-[#131B2E] sm:text-[32px]">
              كيف يعمل دوّر
            </h2>
            <p className="mt-2 text-[16px] leading-7 text-[#464553]">
              أربع خطوات بسيطة ومباشرة لاستعادة مفقوداتك بأعلى درجات الأمان
              والخصوصية.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                      <Icon className="h-6 w-6 text-[#3730A3]" />
                    </div>
                    <span className="text-[20px] font-semibold text-[#C8C4D5]">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-[20px] font-semibold text-[#131B2E]">
                    {step.title}
                  </h3>
                  <p className="text-[14px] leading-6 text-[#464553]">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Recently Found Items Grid */}
        <section className="w-full bg-[#F2F3FF]/50 px-4 py-16 sm:px-6">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
                  أغراض عُثر عليها مؤخرًا
                </h2>
                <p className="mt-1 text-[14px] text-[#464553]">
                  تصفح أحدث المعثورات المسجلة في مختلف أنحاء مصر
                </p>
              </div>
              <Link
                href="/search?type=found"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1F108E] hover:underline"
              >
                <span>عرض جميع المعثورات</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentFound.map((item) => (
                <ItemCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  locationText={item.locationText}
                  dateFormatted={item.dateFormatted}
                  status={item.status}
                  photoUrl={item.photoUrl}
                  collectionPointName={item.collectionPointName}
                  handoverMode={item.handoverMode}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 7. Trust Section */}
        <section className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-10 px-4 sm:px-6">
          <div className="max-w-[672px] text-center">
            <h2 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
              أمانك وثقتك أولويتنا
            </h2>
            <p className="mt-2 text-[16px] leading-7 text-[#464553]">
              نضمن لك تجربة موثوقة تحمي بياناتك وتؤكّد تسليم الأغراض لأصحابها
              الحقيقيين.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-3 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                <Sparkles className="h-6 w-6 text-[#3730A3]" />
              </div>
              <h3 className="text-[20px] font-semibold text-[#131B2E]">
                أسئلة أمان
              </h3>
              <p className="text-[14px] leading-6 text-[#464553]">
                نتحقق من ملكية الغرض عبر أسئلة دقيقة لا يعرف إجابتها سوى المالك
                الفعلي.
              </p>
            </div>

            <div className="flex flex-col gap-3 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                <Lock className="h-6 w-6 text-[#3730A3]" />
              </div>
              <h3 className="text-[20px] font-semibold text-[#131B2E]">
                خصوصية بياناتك
              </h3>
              <p className="text-[14px] leading-6 text-[#464553]">
                لا نعرض بياناتك الشخصية للعامة، ويتم التواصل والتنسيق عبر المنصة
                بأمان تام.
              </p>
            </div>

            <div className="flex flex-col gap-3 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
                <Building2 className="h-6 w-6 text-[#3730A3]" />
              </div>
              <h3 className="text-[20px] font-semibold text-[#131B2E]">
                تسليم في نقاط موثوقة
              </h3>
              <p className="text-[14px] leading-6 text-[#464553]">
                نقاط استلام معتمدة في المولات والمحطات والجامعات لضمان تسليم آمن
                ومنظم.
              </p>
            </div>
          </div>
        </section>

        {/* 8. Partners CTA */}
        <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[12px] bg-[#3730A3] p-8 shadow-md md:flex-row md:items-center md:p-12">
            <div className="flex flex-col gap-2">
              <h2 className="text-[22px] font-semibold text-white sm:text-[24px]">
                هل تدير مولًا أو محطة أو جامعة؟ انضم كشريك
              </h2>
              <p className="text-[14px] text-[#E2DFFF]">
                انضم إلى شبكة دوّر لإدارة المفقودات وتوفير نقطة استلام موثوقة
                لزوارك.
              </p>
            </div>
            <Link
              href="/contact?partner=1"
              className="inline-flex shrink-0 items-center gap-2 rounded-[12px] bg-[#FEA619] px-6 py-3.5 text-[14px] font-bold text-[#2A1700] transition hover:bg-[#F59E0B]"
            >
              <Building2 className="h-[18px] w-[18px]" />
              <span>سجّل كشريك الآن</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
