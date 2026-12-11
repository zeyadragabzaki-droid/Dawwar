"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, MapPin, Phone, User, UserPlus } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/components/providers/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("القاهرة، مصر");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, location, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إنشاء الحساب");
        return;
      }
      await refreshUser();
      router.push("/account");
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
              <UserPlus className="h-6 w-6 text-[#3730A3]" />
            </div>
            <h1 className="text-[24px] font-bold text-[#131B2E]">
              إنشاء حساب جديد في دوّر
            </h1>
            <p className="mt-1 text-[14px] text-[#464553]">
              حساب واحد يتيح لك الإبلاغ عن المفقودات أو تسجيل ما تعثر عليه
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-[12px] border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 py-3 text-[13px] font-semibold text-[#93000A]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                الاسم الكامل
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: أحمد محمود"
                  className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                  رقم الهاتف (مصر)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#464553]">
                  لا يُعرض رقمك للعامة مطلقًا
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                  المدينة / المحافظة
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 أحرف على الأقل"
                  className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#1F108E] disabled:opacity-60"
            >
              <span>{submitting ? "جارٍ إنشاء الحساب..." : "إنشاء الحساب"}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-[14px] text-[#464553]">
            لديك حساب بالفعل؟{" "}
            <Link href="/login" className="font-semibold text-[#1F108E] hover:underline">
              تسجيل الدخول
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
