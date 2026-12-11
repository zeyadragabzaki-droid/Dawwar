import Link from "next/link";
import { Building2, CheckCircle2, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-12 sm:px-6">
        <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
            <ShieldCheck className="h-4 w-4" />
            <span>عن منصة دوّر</span>
          </div>
          <h1 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
            ما هي منصة دوّر (Dawwar)؟
          </h1>
          <p className="mt-4 text-[15px] leading-8 text-[#464553]">
            دوّر هي منصة مصرية متكاملة لإدارة المفقودات والمعثورات في الأماكن
            العامة مثل محطات المترو، المولات التجارية، الجامعات، والمطارات. تهدف
            المنصة إلى ربط أصحاب المفقودات بمن عثروا عليها بطريقة منظمة وآمنة،
            بدلاً من المنشورات المتفرقة على شبكات التواصل الاجتماعي.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF]/60 p-5">
              <h2 className="mb-2 flex items-center gap-2 text-[18px] font-semibold text-[#131B2E]">
                <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                <span>تحقق ذكي من الملكية</span>
              </h2>
              <p className="text-[14px] leading-6 text-[#464553]">
                تظل العلامات المميزة والتفاصيل الدقيقة مخفية حتى يجيب المطالب عن
                أسئلة الأمان بدقة، بحد أقصى 3 محاولات لضمان عدم انتحال الملكية.
              </p>
            </div>
            <div className="rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF]/60 p-5">
              <h2 className="mb-2 flex items-center gap-2 text-[18px] font-semibold text-[#131B2E]">
                <Building2 className="h-5 w-5 text-[#3730A3]" />
                <span>نقاط استلام معتمدة</span>
              </h2>
              <p className="text-[14px] leading-6 text-[#464553]">
                تتعاون المنصة مع نقاط استلام شريكة لحفظ الأغراض وتسليمها عبر رمز
                استجابة سريعة (QR) ورمز تحقق مكون من 6 أرقام.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/report-lost"
              className="rounded-[12px] bg-[#3730A3] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#1F108E]"
            >
              بلّغ عن غرض مفقود
            </Link>
            <Link
              href="/search"
              className="rounded-[12px] border border-[#C8C4D5] bg-white px-5 py-3 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
            >
              تصفح المعثورات
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
