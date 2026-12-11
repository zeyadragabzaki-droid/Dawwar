import { Lock } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <main className="mx-auto w-full max-w-[900px] flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
            <Lock className="h-4 w-4" />
            <span>الخصوصية والأمان</span>
          </div>
          <h1 className="text-[28px] font-bold text-[#131B2E]">
            سياسة الخصوصية — منصة دوّر
          </h1>
          <p className="mt-2 text-[13px] text-[#777584]">
            آخر تحديث: 14/05/2025
          </p>

          <div className="mt-6 flex flex-col gap-5 text-[14px] leading-7 text-[#464553]">
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                1. البيانات التي نجمعها
              </h2>
              <p>
                نجمع الحد الأدنى من البيانات اللازمة لتشغيل خدمة المفقودات
                والمعثورات: الاسم، البريد الإلكتروني، رقم الهاتف المصري،
                ومعلومات الغرض المفقود أو المعثور عليه (الفئة، الوصف العام،
                الموقع التقريبي، والتاريخ).
              </p>
            </section>
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                2. حماية البيانات الشخصية والتفاصيل الحساسة
              </h2>
              <p>
                لا يتم عرض أرقام الهواتف أو البريد الإلكتروني للجمهور مطلقًا. كما
                تبقى التفاصيل الحساسة (مثل العلامات المميزة، الأرقام التسلسلية،
                والصور الإضافية) مخفية عن العامة ولا تظهر إلا بعد التحقق من
                الملكية.
              </p>
            </section>
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                3. تشفير كلمات المرور وأسئلة الأمان
              </h2>
              <p>
                تُحفظ كلمات المرور باستخدام خوارزمية تشفير أحادية الاتجاه
                (bcrypt)، كما تُشفّر إجابات أسئلة الأمان بعد توحيد صيغتها ولا
                تُرسل إلى المتصفح تحت أي ظرف.
              </p>
            </section>
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                4. التواصل الآمن
              </h2>
              <p>
                في حالة اختيار الواجد الاحتفاظ بالغرض لحين تواصل صاحبه، يتم
                التنسيق حصريًا عبر نظام الرسائل الداخلي بعد اجتياز التحقق من
                الملكية دون كشف أرقام الهواتف.
              </p>
            </section>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
