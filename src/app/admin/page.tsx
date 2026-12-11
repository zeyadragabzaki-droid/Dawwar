"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Users,
  Flag,
  BarChart3,
  Settings,
  LogOut,
  Download,
  FileText,
  CheckCircle2,
  ShieldAlert,
  Store,
  Plus,
  Check,
  Trash2,
  Ban,
  UserCheck,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandLogo } from "@/components/layout/Navbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ROLE_LABELS, type ItemStatus } from "@/lib/constants";
import type { PartnerRecord, SafeUser } from "@/lib/db/types";

interface AdminOverviewData {
  kpis: {
    totalReports: number;
    returnedCount: number;
    recoveryRate: number;
    pendingVerification: number;
    pendingFlaggedCount: number;
    activePartners: number;
    totalPartners: number;
  };
  monthlyChart: Array<{ month: string; reported: number; returned: number }>;
  topLocationsChart: Array<{ location: string; count: number }>;
  flaggedListings: Array<{
    id: string;
    itemId: string;
    reason: string;
    status: "pending" | "reviewed" | "dismissed";
    dateFormatted: string;
    itemTitle: string;
    itemLocation: string;
    itemStatus: ItemStatus;
    reporterName: string;
  }>;
  partners: PartnerRecord[];
  users: Array<SafeUser & { memberSince: string }>;
}

type AdminSection = "overview" | "partners" | "users" | "moderation" | "analytics" | "settings";

export default function AdminDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add partner modal state
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [partnerName, setPartnerName] = useState("");
  const [partnerType, setPartnerType] = useState("مركز تجاري");
  const [partnerPlan, setPartnerPlan] = useState("باقة المؤسسات");
  const [partnerAddress, setPartnerAddress] = useState("");
  const [partnerHours, setPartnerHours] = useState("يومياً 10:00 ص - 10:00 م");
  const [savingPartner, setSavingPartner] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json: AdminOverviewData = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "admin") {
      void loadOverview();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, loadOverview]);

  async function handleModerate(action: "approve" | "remove" | "dismiss_report", itemId: string, reportId?: string) {
    setFeedback(null);
    const res = await fetch("/api/admin/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, itemId, reportId }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback({ type: "success", text: "تم تنفيذ الإجراء وتحديث الحالة بنجاح" });
      await loadOverview();
    } else {
      setFeedback({ type: "error", text: json.error || "تعذر تنفيذ الإجراء" });
    }
  }

  async function handleToggleUserStatus(targetUser: SafeUser) {
    setFeedback(null);
    const nextStatus = targetUser.status === "active" ? "suspended" : "active";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: targetUser.id, status: nextStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback({
        type: "success",
        text: nextStatus === "suspended" ? `تم إيقاف حساب ${targetUser.name}` : `تم تفعيل حساب ${targetUser.name}`,
      });
      await loadOverview();
    } else {
      setFeedback({ type: "error", text: json.error || "تعذر تحديث حالة المستخدم" });
    }
  }

  async function handleCreatePartner(e: React.FormEvent) {
    e.preventDefault();
    setSavingPartner(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: partnerName.trim(),
          type: partnerType,
          plan: partnerPlan,
          address: partnerAddress.trim(),
          openingHours: partnerHours.trim(),
          lat: 30.0444,
          lng: 31.2357,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setPartnerModalOpen(false);
        setPartnerName("");
        setPartnerAddress("");
        setFeedback({ type: "success", text: "تمت إضافة الشريك ونقطة الاستلام بنجاح" });
        await loadOverview();
      } else {
        setFeedback({ type: "error", text: json.error || "تعذر إضافة الشريك" });
      }
    } finally {
      setSavingPartner(false);
    }
  }

  function handleExportCsv() {
    if (!data) return;
    const rows = [
      ["المؤشر", "القيمة"],
      ["إجمالي البلاغات المسجلة", String(data.kpis.totalReports)],
      ["الأغراض المُرجعة بنجاح", String(data.kpis.returnedCount)],
      ["نسبة الاسترجاع (%)", String(data.kpis.recoveryRate)],
      ["بلاغات قيد التحقق", String(data.kpis.pendingVerification)],
      ["الشركاء النشطون", String(data.kpis.activePartners)],
      [],
      ["أعلى المواقع", "عدد البلاغات"],
      ...data.topLocationsChart.map((loc) => [loc.location, String(loc.count)]),
    ];
    const csvContent = "\uFEFF" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dawwar-admin-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-surface text-slate-600">
        جاري التحقق من صلاحيات المسؤول...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-surface px-4">
        <div className="max-w-md w-full bg-white rounded-card border border-slate-200 shadow-card p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-indigo-50 text-primary flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">لوحة إدارة منصة دوّر</h1>
          <p className="text-sm text-slate-600">
            هذه اللوحة مخصصة لمسؤول النظام فقط لإدارة الشركاء، المستخدمين، وبلاغات الاحتيال.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              تسجيل الدخول بحساب مسؤول
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "لوحة التحكم", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "partners", label: "الشركاء", icon: <Building2 className="w-4 h-4" /> },
    { id: "users", label: "المستخدمون", icon: <Users className="w-4 h-4" /> },
    { id: "moderation", label: "مراجعة الإعلانات وبلاغات الاحتيال", icon: <Flag className="w-4 h-4" /> },
    { id: "analytics", label: "التحليلات", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "settings", label: "الإعدادات", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-bg-surface flex flex-col lg:flex-row">
      {/* Right-docked 256px sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-l border-slate-200 shrink-0 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between lg:block">
            <Link href="/" className="inline-flex items-center gap-2">
              <BrandLogo />
            </Link>
            <div className="mt-0 lg:mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-primary text-xs font-semibold">
              <span>لوحة الإدارة</span>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((nav) => {
              const active = activeSection === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveSection(nav.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-primary text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {nav.icon}
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-slate-200 hidden lg:block space-y-3">
          <div className="text-xs text-slate-500">
            <p className="font-semibold text-slate-800">{user.name}</p>
            <p className="truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1320px]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">لوحة تحكم مسؤول النظام</h1>
            <p className="text-sm text-slate-500 mt-1">
              متابعة الأداء العام، مراجعة البلاغات المبلّغ عنها، وإدارة الشركاء والمستخدمين
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPartnerModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة شريك</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!data}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>تصدير التقرير</span>
            </button>
          </div>
        </div>

        {feedback ? (
          <div
            className={`p-3.5 rounded-lg text-sm font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">إجمالي البلاغات المسجلة</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.totalReports ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-primary flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">الأغراض المُرجعة بنجاح</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.returnedCount ?? 0}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                معدل الاسترجاع: {data?.kpis.recoveryRate ?? 0}%
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">بلاغات قيد التحقق</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.pendingVerification ?? 0}
              </p>
              <p className="text-[11px] text-amber-600 font-semibold mt-0.5">
                بلاغات مخالفة معلّقة: {data?.kpis.pendingFlaggedCount ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">الشركاء النشطون</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.activePartners ?? 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                من إجمالي {data?.kpis.totalPartners ?? 0} شريك
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Charts Section */}
        {(activeSection === "overview" || activeSection === "analytics") && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-card border border-slate-200 shadow-card p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                البلاغات المسجلة مقابل الأغراض المُرجعة
              </h2>
              <div className="h-72 w-full" dir="ltr">
                {mounted && data ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthlyChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="reported"
                        name="البلاغات المسجلة"
                        stroke="#3730A3"
                        fill="#3730A3"
                        fillOpacity={0.15}
                      />
                      <Area
                        type="monotone"
                        dataKey="returned"
                        name="الأغراض المُرجعة"
                        stroke="#16A34A"
                        fill="#16A34A"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    جاري تحميل الرسم البياني...
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-card border border-slate-200 shadow-card p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                أعلى المواقع من حيث المفقودات
              </h2>
              <div className="h-72 w-full" dir="ltr">
                {mounted && data ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topLocationsChart} layout="vertical" margin={{ left: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" tick={{ fontSize: 12 }} />
                      <YAxis dataKey="location" type="category" width={130} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="عدد البلاغات" fill="#F59E0B" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    جاري تحميل الرسم البياني...
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Flagged Listings Moderation Table */}
        {(activeSection === "overview" || activeSection === "moderation") && (
          <div className="bg-white rounded-card border border-slate-200 shadow-card overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">مراجعة الإعلانات المبلغ عنها</h2>
              <span className="text-xs text-slate-500">
                {data?.flaggedListings.length ?? 0} بلاغ
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">الإعلان</th>
                    <th className="py-3 px-4 font-semibold">الموقع</th>
                    <th className="py-3 px-4 font-semibold">المُبلّغ</th>
                    <th className="py-3 px-4 font-semibold">سبب البلاغ</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                    <th className="py-3 px-4 font-semibold">التاريخ</th>
                    <th className="py-3 px-4 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        جاري التحميل...
                      </td>
                    </tr>
                  ) : !data?.flaggedListings.length ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        لا توجد بلاغات احتيال مسجلة حاليًا.
                      </td>
                    </tr>
                  ) : (
                    data.flaggedListings.map((report) => (
                      <tr key={report.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          <Link href={`/items/${report.itemId}`} className="hover:text-primary">
                            {report.itemTitle}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{report.itemLocation}</td>
                        <td className="py-3 px-4 text-slate-600">{report.reporterName}</td>
                        <td className="py-3 px-4 text-slate-700">{report.reason}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={report.itemStatus} />
                        </td>
                        <td className="py-3 px-4 text-slate-500">{report.dateFormatted}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleModerate("approve", report.itemId, report.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>قبول</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleModerate("remove", report.itemId, report.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Partners Table */}
        {(activeSection === "overview" || activeSection === "partners") && (
          <div className="bg-white rounded-card border border-slate-200 shadow-card overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">الشركاء وباقات الاشتراك</h2>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(true)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                + إضافة شريك جديد
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">اسم الشريك</th>
                    <th className="py-3 px-4 font-semibold">النوع</th>
                    <th className="py-3 px-4 font-semibold">الباقة</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.partners || []).map((partner) => (
                    <tr key={partner.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{partner.name}</td>
                      <td className="py-3 px-4 text-slate-600">{partner.type}</td>
                      <td className="py-3 px-4 text-slate-600">{partner.plan}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            partner.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {partner.status === "active" ? "نشط" : "متوقف"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Users Table */}
        {(activeSection === "overview" || activeSection === "users") && (
          <div className="bg-white rounded-card border border-slate-200 shadow-card overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">إدارة المستخدمين</h2>
              <span className="text-xs text-slate-500">{data?.users.length ?? 0} مستخدم</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">الاسم</th>
                    <th className="py-3 px-4 font-semibold">البريد الإلكتروني</th>
                    <th className="py-3 px-4 font-semibold">الدور</th>
                    <th className="py-3 px-4 font-semibold">تاريخ الانضمام</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                    <th className="py-3 px-4 font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.users || []).map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{u.name}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {ROLE_LABELS[u.role] || u.role}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{u.memberSince}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {u.status === "active" ? "نشط" : "موقوف"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {u.role !== "admin" ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleUserStatus(u)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                              u.status === "active"
                                ? "bg-red-50 text-red-700 hover:bg-red-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {u.status === "active" ? (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>تفعيل</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">مسؤول</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeSection === "settings" && (
          <div className="bg-white rounded-card border border-slate-200 shadow-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">إعدادات المنصة العامة</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">الحد الأدنى لنسبة التطابق التلقائي</p>
                <p className="font-bold text-slate-900 mt-1">60%</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">الحد الأقصى لمحاولات التحقق</p>
                <p className="font-bold text-slate-900 mt-1">3 محاولات (حظر 24 ساعة)</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">حالة نظام الإشعارات</p>
                <p className="font-bold text-emerald-700 mt-1">مفعّل (داخلي + بريد إلكتروني)</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Partner Modal */}
      {partnerModalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-card max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">إضافة شريك ونقطة استلام</h3>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePartner} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">اسم الشريك</label>
                <input
                  type="text"
                  required
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="مثال: مول العرب - بوابة 4"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">النوع</label>
                  <select
                    value={partnerType}
                    onChange={(e) => setPartnerType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="محطة مترو">محطة مترو</option>
                    <option value="مركز تجاري">مركز تجاري</option>
                    <option value="جامعة">جامعة</option>
                    <option value="مطار">مطار</option>
                    <option value="محطة قطار">محطة قطار</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الباقة</label>
                  <select
                    value={partnerPlan}
                    onChange={(e) => setPartnerPlan(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="الباقة الأساسية">الباقة الأساسية</option>
                    <option value="باقة المؤسسات">باقة المؤسسات</option>
                    <option value="شريك استراتيجي">شريك استراتيجي</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">عنوان نقطة الاستلام</label>
                <input
                  type="text"
                  required
                  value={partnerAddress}
                  onChange={(e) => setPartnerAddress(e.target.value)}
                  placeholder="العنوان التفصيلي في القاهرة أو الجيزة"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ساعات العمل</label>
                <input
                  type="text"
                  required
                  value={partnerHours}
                  onChange={(e) => setPartnerHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPartnerModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingPartner}
                  className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
                >
                  {savingPartner ? "جاري الحفظ..." : "حفظ الشريك"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
