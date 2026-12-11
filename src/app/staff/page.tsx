"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Package,
  Clock,
  CheckCircle2,
  Timer,
  QrCode,
  PlusCircle,
  Search,
  LogOut,
  LayoutDashboard,
  Inbox,
  Archive,
  ShieldCheck,
  History,
  Settings,
  Camera,
  X,
  Upload,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandLogo } from "@/components/layout/Navbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ITEM_CATEGORIES, type ItemStatus } from "@/lib/constants";

interface StaffItemRow {
  id: string;
  referenceCode: string;
  title: string;
  category: string;
  description: string;
  dateFormatted: string;
  storageSlot: string;
  status: ItemStatus;
  photoUrl: string;
  claimId: string | null;
  pickupCode: string | null;
}

interface StaffData {
  collectionPoint: {
    id: string;
    name: string;
    address: string;
  } | null;
  kpis: {
    storedCount: number;
    pendingVerificationCount: number;
    returnedCount: number;
    avgReturnHours: number;
  };
  items: StaffItemRow[];
}

type SidebarTab = "overview" | "incoming" | "stored" | "pending" | "history" | "settings";

export default function StaffDashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const [data, setData] = useState<StaffData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<SidebarTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Quick release / QR scan state
  const [codeOrToken, setCodeOrToken] = useState("");
  const [releasing, setReleasing] = useState(false);
  const [releaseMessage, setReleaseMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const scannerRef = useRef<{ clear: () => Promise<void> } | null>(null);

  // Receive new item form state
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0].label);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("");
  const [storageSlot, setStorageSlot] = useState("رف A-14");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submittingItem, setSubmittingItem] = useState(false);
  const [intakeMessage, setIntakeMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/staff/items?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const json: StaffData = await res.json();
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    if (!authLoading && user && (user.role === "staff" || user.role === "admin")) {
      void loadData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, loadData]);

  // Manage QR camera scanner lifecycle
  useEffect(() => {
    if (!scannerOpen) {
      return;
    }

    let cancelled = false;
    async function startScanner() {
      const { Html5QrcodeScanner } = await import("html5-qrcode");
      if (cancelled) return;
      const scanner = new Html5QrcodeScanner(
        "dawwar-qr-reader",
        { fps: 10, qrbox: { width: 220, height: 220 } },
        false,
      );
      scanner.render(
        (decodedText: string) => {
          setCodeOrToken(decodedText);
          setScannerOpen(false);
          void scanner.clear().catch(() => {});
        },
        () => {
          // Ignore per-frame decode errors
        },
      );
      scannerRef.current = scanner;
    }

    void startScanner();

    return () => {
      cancelled = true;
      if (scannerRef.current) {
        void scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [scannerOpen]);

  async function handleRelease(e: React.FormEvent) {
    e.preventDefault();
    if (!codeOrToken.trim()) return;
    setReleasing(true);
    setReleaseMessage(null);
    try {
      const res = await fetch("/api/staff/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeOrToken: codeOrToken.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReleaseMessage({ type: "error", text: json.error || "تعذر إتمام عملية التسليم" });
      } else {
        setReleaseMessage({
          type: "success",
          text: `تم تسليم "${json.item.title}" (${json.item.referenceCode}) إلى ${json.claimantName} بنجاح`,
        });
        setCodeOrToken("");
        await loadData();
      }
    } catch {
      setReleaseMessage({ type: "error", text: "حدث خطأ في الاتصال بالخادم" });
    } finally {
      setReleasing(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setIntakeMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        setIntakeMessage({ type: "error", text: json.error || "فشل رفع الصورة" });
      } else {
        setPhotoUrl(json.url);
      }
    } catch {
      setIntakeMessage({ type: "error", text: "تعذر رفع الصورة" });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleIntakeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingItem(true);
    setIntakeMessage(null);
    try {
      const res = await fetch("/api/staff/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title: title.trim() || undefined,
          description: description.trim(),
          color: color.trim() || undefined,
          storageSlot: storageSlot.trim(),
          photoUrl: photoUrl || undefined,
          securityQuestion: securityQuestion.trim() || undefined,
          securityAnswer: securityAnswer.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setIntakeMessage({ type: "error", text: json.error || "تعذر تسجيل الغرض" });
      } else {
        setIntakeMessage({
          type: "success",
          text: `تم استلام الغرض وتسجيله في المخزن (${json.item.referenceCode})`,
        });
        setTitle("");
        setDescription("");
        setColor("");
        setSecurityQuestion("");
        setSecurityAnswer("");
        setPhotoUrl("");
        await loadData();
      }
    } catch {
      setIntakeMessage({ type: "error", text: "حدث خطأ أثناء حفظ الغرض" });
    } finally {
      setSubmittingItem(false);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-surface text-slate-600">
        جاري التحقق من صلاحيات الوصول...
      </div>
    );
  }

  if (!user || (user.role !== "staff" && user.role !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-surface px-4">
        <div className="max-w-md w-full bg-white rounded-card border border-slate-200 shadow-card p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-indigo-50 text-primary flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">بوابة موظفي نقاط الاستلام</h1>
          <p className="text-sm text-slate-600">
            هذه الصفحة مخصصة لموظفي نقاط الاستلام الشريكة ومسؤولي النظام فقط.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              تسجيل الدخول بحساب موظف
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

  const displayedItems = (data?.items || []).filter((item) => {
    if (activeTab === "pending") return item.status === "pending_verification" || item.status === "matched";
    if (activeTab === "history") return item.status === "returned";
    if (activeTab === "stored") return item.status !== "returned" && item.status !== "rejected";
    return true;
  });

  const navItems: Array<{ id: SidebarTab; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "نظرة عامة", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "incoming", label: "الأغراض الواردة", icon: <Inbox className="w-4 h-4" /> },
    { id: "stored", label: "الأغراض المخزّنة", icon: <Archive className="w-4 h-4" /> },
    { id: "pending", label: "طلبات تحتاج تحققًا", icon: <ShieldCheck className="w-4 h-4" /> },
    { id: "history", label: "سجل التسليم", icon: <History className="w-4 h-4" /> },
    { id: "settings", label: "الإعدادات", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-bg-surface flex flex-col lg:flex-row">
      {/* Right-docked 256px sidebar (RTL) */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-l border-slate-200 shrink-0 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between lg:block">
            <Link href="/" className="inline-flex items-center gap-2">
              <BrandLogo />
            </Link>
            <div className="mt-0 lg:mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-primary text-xs font-semibold">
              <span>بوابة الشركاء</span>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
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
            <p className="truncate">{data?.collectionPoint?.name || "نقطة استلام معتمدة"}</p>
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
            <h1 className="text-2xl font-bold text-slate-900">
              لوحة موظف نقطة الاستلام
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {data?.collectionPoint
                ? `${data.collectionPoint.name} — ${data.collectionPoint.address}`
                : "إدارة الأغراض المستلمة وتسليمها لأصحابها عبر رمز QR"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("incoming")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>استلام غرض جديد</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">أغراض في المخزن</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.storedCount ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-primary flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">طلبات في الانتظار</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.pendingVerificationCount ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">تم تسليمها هذا الشهر</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.returnedCount ?? 0}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-card border border-slate-200 p-5 shadow-card flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">متوسط وقت الاسترجاع</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {data?.kpis.avgReturnHours ?? 36} ساعة
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Timer className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Settings Tab */}
        {activeTab === "settings" ? (
          <div className="bg-white rounded-card border border-slate-200 shadow-card p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">إعدادات نقطة الاستلام</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-xs">اسم نقطة الاستلام</p>
                <p className="font-semibold text-slate-900 mt-1">
                  {data?.collectionPoint?.name || "غير محدد"}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-xs">العنوان</p>
                <p className="font-semibold text-slate-900 mt-1">
                  {data?.collectionPoint?.address || "غير محدد"}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-xs">الموظف المناوب</p>
                <p className="font-semibold text-slate-900 mt-1">{user.name}</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-xs">البريد الإلكتروني</p>
                <p className="font-semibold text-slate-900 mt-1">{user.email}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            {/* Left/Main 2 Columns: Stored Items Table */}
            <div className="xl:col-span-2 bg-white rounded-card border border-slate-200 shadow-card overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  {activeTab === "history"
                    ? "سجل الأغراض المُسلّمة"
                    : activeTab === "pending"
                      ? "طلبات تحتاج تحققًا أو تسليمًا"
                      : "الأغراض المسجّلة في نقطة الاستلام"}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="بحث برقم الغرض أو الوصف..."
                      className="pr-9 pl-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary w-52"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">كل الحالات</option>
                    <option value="found">تم العثور عليه</option>
                    <option value="pending_verification">قيد التحقق</option>
                    <option value="matched">تطابق محتمل</option>
                    <option value="returned">تم التسليم</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 font-semibold">الغرض</th>
                      <th className="py-3 px-4 font-semibold">رقم الغرض</th>
                      <th className="py-3 px-4 font-semibold">النوع</th>
                      <th className="py-3 px-4 font-semibold">تاريخ الاستلام</th>
                      <th className="py-3 px-4 font-semibold">مكان التخزين</th>
                      <th className="py-3 px-4 font-semibold">الحالة</th>
                      <th className="py-3 px-4 font-semibold">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500">
                          جاري تحميل السجلات...
                        </td>
                      </tr>
                    ) : displayedItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500">
                          لا توجد أغراض مطابقة في هذا القسم حاليًا.
                        </td>
                      </tr>
                    ) : (
                      displayedItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.photoUrl || "/images/item-wallet.png"}
                                alt={item.title}
                                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <span className="font-semibold text-slate-900 line-clamp-1">
                                {item.title}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600">
                            {item.referenceCode}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{item.category}</td>
                          <td className="py-3 px-4 text-slate-600">{item.dateFormatted}</td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                              {item.storageSlot}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/items/${item.id}`}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                عرض
                              </Link>
                              {item.pickupCode && item.status !== "returned" ? (
                                <button
                                  type="button"
                                  onClick={() => setCodeOrToken(item.pickupCode!)}
                                  className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded hover:bg-emerald-100"
                                >
                                  تعبئة الرمز
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Quick QR Release + Receive New Item */}
            <div className="space-y-6">
              {/* Quick Release Card */}
              <div className="bg-white rounded-card border border-slate-200 shadow-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">تسليم سريع</h3>
                      <p className="text-xs text-slate-500">امسح رمز QR لتسليم غرض</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScannerOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {scannerOpen ? <X className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                    <span>{scannerOpen ? "إغلاق الكاميرا" : "فتح الكاميرا"}</span>
                  </button>
                </div>

                {scannerOpen ? (
                  <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50 p-2">
                    <div id="dawwar-qr-reader" className="w-full" />
                  </div>
                ) : null}

                <form onSubmit={handleRelease} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      رمز الاستلام المكون من 6 أرقام أو رمز QR
                    </label>
                    <input
                      type="text"
                      value={codeOrToken}
                      onChange={(e) => setCodeOrToken(e.target.value)}
                      placeholder="مثال: 482915"
                      dir="ltr"
                      className="w-full px-3.5 py-2.5 text-center font-mono text-base tracking-widest border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={releasing || !codeOrToken.trim()}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    {releasing ? "جاري التحقق والتسليم..." : "تأكيد التسليم وإغلاق البلاغ"}
                  </button>
                </form>

                {releaseMessage ? (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium ${
                      releaseMessage.type === "success"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-800 border border-red-200"
                    }`}
                  >
                    {releaseMessage.text}
                  </div>
                ) : null}

                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>للتجربة السريعة مع البيانات الافتراضية: أدخل الرمز 482915</span>
                </p>
              </div>

              {/* Receive New Item Card */}
              <div className="bg-white rounded-card border border-slate-200 shadow-card p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">استلام غرض جديد</h3>
                    <p className="text-xs text-slate-500">تسجيل غرض مُسلّم مباشرة للنقطة</p>
                  </div>
                </div>

                <form onSubmit={handleIntakeSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      الفئة
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {ITEM_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.label}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      عنوان مختصر (اختياري)
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="مثال: محفظة جلد بنية"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      الوصف التفصيلي
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="اكتب مواصفات الغرض ومكان العثور عليه..."
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        اللون
                      </label>
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        placeholder="أسود"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        مكان التخزين
                      </label>
                      <input
                        type="text"
                        required
                        value={storageSlot}
                        onChange={(e) => setStorageSlot(e.target.value)}
                        placeholder="رف A-14"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 pt-1 border-t border-slate-100">
                    <label className="block text-xs font-semibold text-slate-700">
                      سؤال تحقق للمالك (اختياري)
                    </label>
                    <input
                      type="text"
                      value={securityQuestion}
                      onChange={(e) => setSecurityQuestion(e.target.value)}
                      placeholder="مثال: ما لون الحافظة الداخلية؟"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={securityAnswer}
                      onChange={(e) => setSecurityAnswer(e.target.value)}
                      placeholder="الإجابة المتوقعة"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      صورة الغرض
                    </label>
                    <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-600 cursor-pointer hover:bg-slate-100">
                      <Upload className="w-4 h-4" />
                      <span>{uploadingPhoto ? "جاري الرفع..." : photoUrl ? "تم رفع الصورة بنجاح" : "اختر صورة للغرض"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingItem || !description.trim()}
                    className="w-full py-2.5 px-4 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 transition-colors"
                  >
                    {submittingItem ? "جاري الحفظ..." : "تسجيل الغرض في المخزن"}
                  </button>
                </form>

                {intakeMessage ? (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium ${
                      intakeMessage.type === "success"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-800 border border-red-200"
                    }`}
                  >
                    {intakeMessage.text}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
