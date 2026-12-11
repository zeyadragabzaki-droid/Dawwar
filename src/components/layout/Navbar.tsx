"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export function BrandLogo() {
  return (
    <Link href="/" className="flex items-center gap-3 shrink-0 group">
      <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#3730A3] shadow-sm transition-transform group-hover:scale-105">
        <img
          src="/icons/dawwar-logo.svg"
          alt="شعار دوّر"
          width={24}
          height={24}
          className="h-6 w-6"
        />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[24px] font-bold leading-9 tracking-[-0.6px] text-[#1F108E]">
          دوّر
        </span>
        <span className="text-[12px] font-semibold text-[#464553]">Dawwar</span>
      </div>
    </Link>
  );
}

export function Navbar({ variant = "default" }: { variant?: "default" | "amber" }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unreadNotifications, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "الرئيسية", active: pathname === "/" },
    {
      href: "/search?type=lost",
      label: "المفقودات",
      active: pathname === "/report-lost" || pathname.startsWith("/search"),
    },
    {
      href: "/report-found",
      label: "المعثورات",
      active: pathname === "/report-found",
    },
    { href: "/#how-it-works", label: "كيف يعمل", active: false },
  ];

  async function handleLogout() {
    await logout();
    setMobileOpen(false);
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#C8C4D5]/60 bg-white shadow-[0px_1px_1px_#0000000d]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3 sm:px-6">
        {/* Right in RTL: Brand Logo */}
        <BrandLogo />

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="التنقل الرئيسي">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`pb-1 text-[14px] transition-colors ${
                link.active
                  ? "border-b-2 border-[#1F108E] font-bold text-[#1F108E]"
                  : "font-semibold text-[#464553] hover:text-[#1F108E]"
              }`}
            >
              {link.label}
            </Link>
          ))}
          {user?.role === "staff" || user?.role === "admin" ? (
            <Link
              href="/staff"
              className={`flex items-center gap-1.5 pb-1 text-[14px] ${
                pathname.startsWith("/staff")
                  ? "border-b-2 border-[#1F108E] font-bold text-[#1F108E]"
                  : "font-semibold text-[#464553] hover:text-[#1F108E]"
              }`}
            >
              <Warehouse className="h-4 w-4" />
              <span>نقطة الاستلام</span>
            </Link>
          ) : null}
          {user?.role === "admin" ? (
            <Link
              href="/admin"
              className={`flex items-center gap-1.5 pb-1 text-[14px] ${
                pathname.startsWith("/admin")
                  ? "border-b-2 border-[#1F108E] font-bold text-[#1F108E]"
                  : "font-semibold text-[#464553] hover:text-[#1F108E]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>الإدارة</span>
            </Link>
          ) : null}
        </nav>

        {/* Left in RTL: Trailing Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link
                href="/account"
                className="relative hidden items-center gap-2 rounded-[12px] bg-[#F2F3FF] px-4 py-2.5 text-[14px] font-semibold text-[#1F108E] transition hover:bg-[#E2DFFF] sm:flex"
              >
                <User className="h-4 w-4" />
                <span>حسابي</span>
                {unreadNotifications > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FEA619] px-1.5 text-[11px] font-bold text-[#2A1700]">
                    {unreadNotifications}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="تسجيل الخروج"
                className="hidden items-center justify-center rounded-[12px] border border-[#C8C4D5] bg-white p-2.5 text-[#464553] transition hover:border-[#BA1A1A] hover:text-[#BA1A1A] md:flex"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-[12px] border border-[#C8C4D5] bg-white px-4 py-2 text-[14px] font-semibold text-[#131B2E] transition hover:bg-[#F2F3FF] sm:inline-flex"
            >
              تسجيل الدخول
            </Link>
          )}

          <Link
            href="/report-lost"
            className={`inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[14px] font-bold shadow-sm transition ${
              variant === "amber"
                ? "bg-[#FEA619] text-[#2A1700] hover:bg-[#F59E0B]"
                : "bg-[#3730A3] text-white hover:bg-[#1F108E]"
            }`}
          >
            <PlusCircle className="h-[18px] w-[18px]" />
            <span>بلّغ عن مفقود</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="فتح القائمة"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border border-[#C8C4D5] bg-white text-[#131B2E] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#C8C4D5] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/report-found"
              onClick={() => setMobileOpen(false)}
              className="rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[#1F108E] hover:bg-[#F2F3FF]"
            >
              سجّل غرضًا وجدته
            </Link>
            {user ? (
              <>
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-[12px] bg-[#F2F3FF] px-3 py-2.5 text-[14px] font-semibold text-[#1F108E]"
                >
                  <span className="flex items-center gap-2">
                    <Bell className="h-4 w-4" />
                    حسابي والإشعارات
                  </span>
                  {unreadNotifications > 0 && (
                    <span className="rounded-full bg-[#FEA619] px-2 py-0.5 text-xs font-bold text-[#2A1700]">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>
                {(user.role === "staff" || user.role === "admin") && (
                  <Link
                    href="/staff"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
                  >
                    لوحة موظف نقطة الاستلام
                  </Link>
                )}
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
                  >
                    لوحة تحكم الإدارة
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex items-center gap-2 rounded-[12px] border border-[#FFDAD6] bg-[#FFDAD6]/40 px-3 py-2.5 text-[14px] font-semibold text-[#BA1A1A]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-[12px] border border-[#C8C4D5] px-3 py-2.5 text-center text-[14px] font-semibold text-[#131B2E]"
              >
                تسجيل الدخول / إنشاء حساب
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
