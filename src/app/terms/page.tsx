import { FileText } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <main className="mx-auto w-full max-w-[900px] flex-1 px-4 py-12 sm:px-6">
        <article className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E2DFFF] px-3 py-1 text-[12px] font-semibold text-[#0F0069]">
            <FileText className="h-4 w-4" />
            <span>الشروط والأحكام</span>
          </div>
          <h1 className="text-[28px] font-bold text-[#131B2E]">
            الشروط والأحكام لاستخدام منصة دوّر
          </h1>

          <div className="mt-6 flex flex-col gap-5 text-[14px] leading-7 text-[#464553]">
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                1. دقة البلاغات
              </h2>
              <p>
                يلتزم المستخدم بإدخال بيانات صحيحة ودقيقة عند الإبلاغ عن غرض
                مفقود أو تسجيل غرض معثور عليه. يحق لإدارة المنصة حذف أي إعلان
                مخالف أو مكرر أو يشتبه في احتياله.
              </p>
            </section>
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                2. سياسة التحقق من الملكية
              </h2>
              <p>
                يتاح للمستخدم 3 محاولات كحد أقصى للإجابة عن أسئلة الأمان الخاصة
                بأي غرض. عند استنفاد المحاولات الثلاث يتم رفض الطلب وقفل
                المحاولة مؤقتًا لمدة 24 ساعة لهذا الحساب.
              </p>
            </section>
            <section>
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                3. الاستلام من نقاط الشركاء
              </h2>
              <p>
                عند استلام الغرض من نقطة استلام شريكة، يجب إحضار أصل بطاقة
                الرقم القومي السارية مع رمز الاستجابة السريعة (QR) أو رمز
                الاستلام المكون من 6 أرقام لتسليم الغرض لموظف النقطة.
              </p>
            </section>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
