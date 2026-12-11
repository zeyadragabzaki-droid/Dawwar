"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  Package,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ItemStatus } from "@/lib/constants";

interface AccountData {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    location: string;
    memberSince: string;
  };
  lostItems: Array<{
    id: string;
    referenceCode: string;
    title: string;
    locationText: string;
    dateFormatted: string;
    status: ItemStatus;
    photoUrl: string;
  }>;
  foundItems: Array<{
    id: string;
    referenceCode: string;
    title: string;
    locationText: string;
    dateFormatted: string;
    status: ItemStatus;
    photoUrl: string;
  }>;
  claims: Array<{
    id: string;
    itemId: string;
    itemTitle: string;
    itemReferenceCode: string;
    locationText: string;
    createdFormatted: string;
    status: "pending" | "approved" | "rejected";
    photoUrl: string;
    pickupCode: string | null;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    link?: string;
    read: boolean;
    dateFormatted: string;
    timeFormatted: string;
  }>;
}

const TIMELINE_STEPS: Array<{ key: string; label: string }> = [
  { key: "reported", label: "تم البلاغ" },
  { key: "matched", label: "مطابقة محتملة" },
  { key: "pending_verification", label: "قيد التحقق" },
  { key: "returned", label: "تم التسليم" },
];

function getStepIndex(status: ItemStatus): number {
  if (status === "returned") return 3;
  if (status === "pending_verification") return 2;
  if (status === "matched") return 1;
  return 0;
}

function AccountContent() {
  const searchParams = useSearchParams();
  const createdRef = searchParams.get("created");
  const createdMatches = searchParams.get("matches");

  const [tab, setTab] = useState<"lost" | "found" | "claims" | "notifications">("lost");
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      } else {
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await loadAccount();
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-12">
        <div className="h-[360px] animate-pulse rounded-[12px] border border-[#C8C4D5] bg-white" />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-[24px] font-bold text-[#131B2E]">
          يرجى تسجيل الدخول لعرض حسابك
        </h1>
        <Link
          href="/login?next=/account"
          className="rounded-[12px] bg-[#3730A3] px-6 py-3 text-[14px] font-semibold text-white"
        >
          تسجيل الدخول
        </Link>
      </main>
    );
  }

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      {createdRef && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#16A34A]/30 bg-[#DCFCE7] px-5 py-4 text-[14px] text-[#166534]">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            <span>
              تم تسجيل بلاغك بنجاح برقم مرجعي {createdRef}.{" "}
              {Number(createdMatches) > 0
                ? `وجد النظام ${createdMatches} مطابقة محتملة وتم إشعارك!`
                : "سيتم إشعارك فور ظهور أي مطابقة."}
            </span>
          </div>
          <Link href="/search" className="font-bold underline">
            عرض المطابقات
          </Link>
        </div>
      )}

      {/* User Profile Header Card */}
      <section className="flex flex-col justify-between gap-6 rounded-[12px] border border-[#C8C4D5] bg-white p-6 shadow-sm md:flex-row md:items-center">
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            <img
              src="/images/avatar-user.png"
              alt={data.user.name}
              className="h-20 w-20 rounded-full border-2 border-[#E2DFFF] object-cover"
            />
            <span className="absolute bottom-0 left-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#3730A3] text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold text-[#131B2E]">
                {data.user.name}
              </h1>
              <span className="rounded-full bg-[#E2DFFF] px-3 py-0.5 text-[12px] font-semibold text-[#3B35A7]">
                حساب موثق
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[14px] text-[#464553]">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#3730A3]" />
                <span>{data.user.location}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#3730A3]" />
                <span>عضو منذ {data.user.memberSince}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#C8C4D5] border-t border-[#C8C4D5] pt-4 md:border-r md:border-t-0 md:pr-6 md:pt-0">
          <div className="px-4 text-center">
            <p className="text-[24px] font-semibold text-[#1F108E]">
              {data.lostItems.length}
            </p>
            <p className="text-[12px] text-[#464553]">بلاغات مفقودة</p>
          </div>
          <div className="px-4 text-center">
            <p className="text-[24px] font-semibold text-[#1F108E]">
              {data.foundItems.length}
            </p>
            <p className="text-[12px] text-[#464553]">أغراض مسجّلة</p>
          </div>
          <div className="px-4 text-center">
            <p className="text-[24px] font-semibold text-[#855300]">
              {unreadCount}
            </p>
            <p className="text-[12px] text-[#464553]">إشعارات جديدة</p>
          </div>
        </div>
      </section>

      {/* 2-Column Workspace: Main Tabs + Notifications Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          {/* RTL Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-[#C8C4D5] bg-white p-1.5 shadow-sm sm:grid-cols-4">
            {[
              { id: "lost" as const, label: "بلاغاتي", icon: FileText },
              { id: "found" as const, label: "أغراض سجّلتها", icon: Package },
              { id: "claims" as const, label: "طلباتي", icon: ShieldCheck },
              {
                id: "notifications" as const,
                label: "الإشعارات",
                icon: Bell,
                badge: unreadCount,
              },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-center gap-2 rounded-[8px] px-3 py-2.5 text-[13px] font-semibold transition ${
                    active
                      ? "bg-[#3730A3] text-white"
                      : "text-[#464553] hover:bg-[#F2F3FF]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                  {t.badge ? (
                    <span className="rounded-full bg-[#FEA619] px-2 py-0.5 text-[11px] font-bold text-[#2A1700]">
                      {t.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Tab Panel: Lost or Found Items */}
          {(tab === "lost" || tab === "found") && (
            <div className="flex flex-col gap-4">
              {(tab === "lost" ? data.lostItems : data.foundItems).length === 0 ? (
                <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-8 text-center text-[14px] text-[#464553]">
                  لا توجد بلاغات مسجلة في هذا القسم حتى الآن.
                </div>
              ) : (
                (tab === "lost" ? data.lostItems : data.foundItems).map((item) => {
                  const activeIdx = getStepIndex(item.status);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm sm:flex-row"
                    >
                      <img
                        src={item.photoUrl}
                        alt={item.title}
                        className="h-28 w-28 shrink-0 rounded-[12px] border border-[#C8C4D5] object-cover"
                      />
                      <div className="flex flex-1 flex-col justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-[20px] font-semibold text-[#131B2E]">
                              {item.title}
                            </h2>
                            <StatusBadge status={item.status} />
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[13px] text-[#464553]">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4 text-[#3730A3]" />
                              <span>{item.locationText}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4 text-[#3730A3]" />
                              <span>{item.dateFormatted}</span>
                            </span>
                          </div>
                        </div>

                        {/* 4-Stage Progress Timeline */}
                        <div>
                          <div className="mb-2 grid grid-cols-4 text-center text-[11px] sm:text-[12px]">
                            {TIMELINE_STEPS.map((st, idx) => (
                              <span
                                key={st.key}
                                className={
                                  idx <= activeIdx
                                    ? "font-semibold text-[#1F108E]"
                                    : "text-[#464553]"
                                }
                              >
                                {st.label}
                              </span>
                            ))}
                          </div>
                          <div className="relative flex items-center justify-between px-4">
                            <div className="absolute left-6 right-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#E2E7FF]" />
                            <div
                              className="absolute right-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#3730A3]"
                              style={{ width: `${(activeIdx / 3) * 85}%` }}
                            />
                            {TIMELINE_STEPS.map((st, idx) => (
                              <span
                                key={st.key}
                                className={`relative z-10 h-3.5 w-3.5 rounded-full ${
                                  idx < activeIdx
                                    ? "bg-[#3730A3]"
                                    : idx === activeIdx
                                    ? "bg-[#FEA619] ring-4 ring-[#FFDDB8]"
                                    : "bg-[#C8C4D5]"
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end border-t border-[#C8C4D5] pt-3">
                          <Link
                            href={
                              item.status === "matched"
                                ? "/search"
                                : `/items/${item.id}`
                            }
                            className={`rounded-[12px] px-5 py-2 text-[13px] font-semibold ${
                              item.status === "matched"
                                ? "bg-[#3730A3] text-white"
                                : "border border-[#C8C4D5] bg-white text-[#131B2E]"
                            }`}
                          >
                            {item.status === "matched"
                              ? "مراجعة المطابقة"
                              : "عرض تفاصيل البلاغ"}
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* Tab Panel: My Claims */}
          {tab === "claims" && (
            <div className="flex flex-col gap-4">
              {data.claims.length === 0 ? (
                <div className="rounded-[12px] border border-[#C8C4D5] bg-white p-8 text-center text-[14px] text-[#464553]">
                  لم تقدّم أي طلبات استلام بعد.
                </div>
              ) : (
                data.claims.map((claim) => (
                  <article
                    key={claim.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={claim.photoUrl}
                        alt={claim.itemTitle}
                        className="h-16 w-16 rounded-[10px] border border-[#C8C4D5] object-cover"
                      />
                      <div>
                        <h3 className="text-[17px] font-semibold text-[#131B2E]">
                          {claim.itemTitle}
                        </h3>
                        <p className="text-[13px] text-[#464553]">
                          {claim.locationText} • {claim.createdFormatted}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                          claim.status === "approved"
                            ? "bg-[#DCFCE7] text-[#166534]"
                            : claim.status === "rejected"
                            ? "bg-[#FFDAD6] text-[#93000A]"
                            : "bg-[#FFDDB8] text-[#653E00]"
                        }`}
                      >
                        {claim.status === "approved"
                          ? "تم التحقق"
                          : claim.status === "rejected"
                          ? "مرفوض"
                          : "قيد التحقق"}
                      </span>
                      {claim.status === "approved" ? (
                        <Link
                          href={`/handover/${claim.id}`}
                          className="rounded-[12px] bg-[#3730A3] px-4 py-2 text-[13px] font-semibold text-white"
                        >
                          عرض إيصال التسليم
                        </Link>
                      ) : (
                        <Link
                          href={`/items/${claim.itemId}`}
                          className="rounded-[12px] border border-[#C8C4D5] px-4 py-2 text-[13px] font-semibold text-[#131B2E]"
                        >
                          عرض التفاصيل
                        </Link>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* Tab Panel: Notifications (Mobile/Tab view) */}
          {tab === "notifications" && (
            <div className="flex flex-col divide-y divide-[#C8C4D5] rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3">
                <h2 className="text-[18px] font-semibold text-[#131B2E]">
                  جميع الإشعارات
                </h2>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-[12px] font-semibold text-[#1F108E] hover:underline"
                >
                  تحديد الكل كمقروء
                </button>
              </div>
              {data.notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.link || "/account"}
                  className="flex items-start justify-between gap-3 py-3.5 hover:bg-[#FAF8FF]"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[#131B2E]">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#464553]">
                      {n.message}
                    </p>
                    <p className="mt-1 text-[11px] text-[#777584]">
                      {n.dateFormatted} • {n.timeFormatted}
                    </p>
                  </div>
                  {!n.read && (
                    <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FEA619]" />
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Aside Notifications Panel (4 cols) */}
        <aside className="rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm lg:col-span-4 lg:self-start">
          <div className="flex items-center justify-between border-b border-[#C8C4D5] pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#3730A3]" />
              <h2 className="text-[20px] font-semibold text-[#131B2E]">
                الإشعارات
              </h2>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              className="text-[12px] font-semibold text-[#1F108E] hover:underline"
            >
              تحديد الكل كمقروء
            </button>
          </div>

          <div className="mt-2 flex flex-col divide-y divide-[#C8C4D5]">
            {data.notifications.slice(0, 6).map((n) => (
              <Link
                key={n.id}
                href={n.link || "/account"}
                className="flex items-start justify-between gap-3 py-3.5 transition hover:bg-[#FAF8FF]"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[#131B2E]">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-5 text-[#464553]">
                    {n.message}
                  </p>
                  <span className="mt-1 block text-[11px] text-[#777584]">
                    {n.timeFormatted}
                  </span>
                </div>
                {!n.read && (
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#FEA619]" />
                )}
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}

export default function AccountPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <Suspense fallback={<div className="flex-1" />}>
        <AccountContent />
      </Suspense>
      <Footer />
    </div>
  );
}
