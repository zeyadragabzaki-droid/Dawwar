"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, Mail, MapPin, Phone, Send } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState("شراكة نقطة استلام");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm md:col-span-7 sm:p-8">
            <h1 className="text-[26px] font-bold text-[#131B2E]">
              تواصل مع فريق دوّر
            </h1>
            <p className="mt-1 text-[14px] text-[#464553]">
              للاستفسارات، الدعم الفني، أو طلبات الانضمام كشريك نقطة استلام
            </p>

            {sent ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-[12px] border border-[#16A34A]/30 bg-[#DCFCE7]/50 p-6 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#16A34A]" />
                <h2 className="text-[18px] font-bold text-[#131B2E]">
                  تم استلام رسالتك بنجاح
                </h2>
                <p className="text-[14px] text-[#464553]">
                  سيتواصل معك فريق الدعم والشركاء في أقرب وقت ممكن.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    الاسم / اسم المؤسسة
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مول القاهرة الجديدة"
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@organization.eg"
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    نوع الطلب
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full rounded-[12px] border border-[#C8C4D5] bg-white px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  >
                    <option>شراكة نقطة استلام</option>
                    <option>دعم فني لبلاغ</option>
                    <option>استفسار عام</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                    الرسالة
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="اكتب تفاصيل استفسارك هنا..."
                    className="w-full rounded-[12px] border border-[#C8C4D5] px-4 py-3 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[#1F108E]"
                >
                  <Send className="h-4 w-4" />
                  <span>إرسال الرسالة</span>
                </button>
              </form>
            )}
          </div>

          <div className="flex flex-col gap-4 md:col-span-5">
            <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-[18px] font-semibold text-[#131B2E]">
                بيانات التواصل المباشر
              </h2>
              <div className="flex flex-col gap-3 text-[14px] text-[#464553]">
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#3730A3]" />
                  <span>الخط الساخن: 19876</span>
                </span>
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#3730A3]" />
                  <span>support@dawwar.eg</span>
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#3730A3]" />
                  <span>القاهرة الكبرى، جمهورية مصر العربية</span>
                </span>
              </div>
            </div>
            <div className="rounded-[12px] border border-[#C8C4D5] bg-[#3730A3] p-6 text-white shadow-sm">
              <Building2 className="mb-2 h-7 w-7 text-[#FEA619]" />
              <h3 className="text-[18px] font-semibold">بوابة الشركاء</h3>
              <p className="mt-1 text-[13px] leading-6 text-[#E2DFFF]">
                انضم كمحطة مترو، مول تجاري، أو جامعة لتوفير نقطة استلام موثوقة
                وإدارة المفقودات رقميًا.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
