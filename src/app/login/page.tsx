"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/components/providers/AuthProvider";

const DEMO_ACCOUNTS = [
  { label: "صاحب غرض / مستخدم", email: "owner@dawwar.eg", role: "owner" },
  { label: "واجد غرض", email: "finder@dawwar.eg", role: "finder" },
  { label: "موظف نقطة استلام", email: "staff@dawwar.eg", role: "staff" },
  { label: "مسؤول النظام", email: "admin@dawwar.eg", role: "admin" },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const nextUrl = searchParams.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر تسجيل الدخول");
        return;
      }
      await refreshUser();
      if (nextUrl) {
        router.push(nextUrl);
      } else if (data.user.role === "admin") {
        router.push("/admin");
      } else if (data.user.role === "staff") {
        router.push("/staff");
      } else {
        router.push("/account");
      }
    } catch {
      setError("حدث خطأ في الاتصال بالخادم");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitCredentials(email, password);
  }

  return (
    <main className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center px-4 py-12">
      <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#E2DFFF]">
            <ShieldCheck className="h-6 w-6 text-[#3730A3]" />
          </div>
          <h1 className="text-[24px] font-bold text-[#131B2E]">
            تسجيل الدخول إلى دوّر
          </h1>
          <p className="mt-1 text-[14px] text-[#464553]">
            سجّل الدخول للإبلاغ عن المفقودات أو متابعة طلبات الاستلام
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

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
              كلمة المرور
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-10 text-[14px] focus:border-[#3730A3] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#3730A3] px-6 py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#1F108E] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            <span>{submitting ? "جارٍ الدخول..." : "تسجيل الدخول"}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[#C8C4D5] pt-5">
          <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-[#1F108E]">
            <UserCheck className="h-4 w-4" />
            <span>حسابات تجريبية سريعة (كلمة المرور: Dawwar@2025)</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Dawwar@2025");
                  submitCredentials(acc.email, "Dawwar@2025");
                }}
                className="flex flex-col items-start rounded-[10px] border border-[#C8C4D5] bg-[#F2F3FF]/70 px-3 py-2 text-right transition hover:border-[#3730A3] hover:bg-[#E2DFFF]"
              >
                <span className="text-[13px] font-semibold text-[#131B2E]">
                  {acc.label}
                </span>
                <span className="text-[11px] text-[#464553]">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-[14px] text-[#464553]">
          ليس لديك حساب؟{" "}
          <Link href="/register" className="font-semibold text-[#1F108E] hover:underline">
            إنشاء حساب جديد
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <Suspense fallback={<div className="flex-1" />}>
        <LoginContent />
      </Suspense>
      <Footer />
    </div>
  );
}
