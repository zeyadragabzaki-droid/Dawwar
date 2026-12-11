"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Filter,
  LayoutGrid,
  List as ListIcon,
  MapPin,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ItemCard } from "@/components/items/ItemCard";
import {
  EGYPT_LOCATIONS,
  ITEM_CATEGORIES,
  type ItemStatus,
} from "@/lib/constants";

interface SearchItem {
  id: string;
  title: string;
  locationText: string;
  dateFormatted: string;
  status: ItemStatus;
  handoverMode: string;
  collectionPointName: string | null;
  photos: Array<{ url: string }>;
}

interface MatchCandidate {
  itemId: string;
  title: string;
  locationText: string;
  score: number;
}

const STATUS_FILTERS: Array<{ id: ItemStatus; label: string }> = [
  { id: "lost", label: "مفقود" },
  { id: "found", label: "تم العثور عليه" },
  { id: "matched", label: "مطابقة محتملة" },
  { id: "pending_verification", label: "قيد التحقق" },
  { id: "returned", label: "تم التسليم" },
];

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const initialType = searchParams.get("type") || "all";
  const initialLoc = searchParams.get("location") || "";
  const initialDate = searchParams.get("date") || "";

  const [q, setQ] = useState(initialQ);
  const [typeFilter, setTypeFilter] = useState(initialType);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>(
    initialLoc ? [initialLoc] : []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<string>("all");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<SearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [matches, setMatches] = useState<MatchCandidate[]>([]);
  const [sourceLostTitle, setSourceLostTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (selectedCategories.length > 0)
        params.set("category", selectedCategories.join(","));
      if (selectedLocations.length > 0)
        params.set("location", selectedLocations.join(","));
      if (selectedStatuses.length > 0)
        params.set("status", selectedStatuses.join(","));
      if (dateRange !== "all") params.set("dateRange", dateRange);
      if (initialDate) params.set("date", initialDate);
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", "6");

      const res = await fetch(`/api/items?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setItems(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setMatches(data.potentialMatches || []);
      setSourceLostTitle(data.sourceLostTitle || null);
    } finally {
      setLoading(false);
    }
  }, [
    q,
    typeFilter,
    selectedCategories,
    selectedLocations,
    selectedStatuses,
    dateRange,
    initialDate,
    sort,
    page,
  ]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  function resetFilters() {
    setQ("");
    setTypeFilter("all");
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedStatuses([]);
    setDateRange("all");
    setPage(1);
  }

  function toggleInList(
    value: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) {
    setPage(1);
    setter(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
    );
  }

  const filterPanelBody = (
    <div className="flex flex-col gap-5">
      {/* Type */}
      <div>
        <h3 className="mb-2.5 text-[14px] font-semibold text-[#131B2E]">
          تصنيف البلاغ
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "الكل" },
            { id: "found", label: "معثورات" },
            { id: "lost", label: "مفقودات" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTypeFilter(t.id);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                typeFilter === t.id
                  ? "bg-[#3730A3] text-white"
                  : "border border-[#C8C4D5] bg-[#F2F3FF] text-[#464553]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="border-t border-[#C8C4D5] pt-4">
        <h3 className="mb-2.5 text-[14px] font-semibold text-[#131B2E]">النوع</h3>
        <div className="flex flex-col gap-2">
          {ITEM_CATEGORIES.map((cat) => (
            <label
              key={cat.id}
              className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#464553]"
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.id)}
                onChange={() =>
                  toggleInList(cat.id, selectedCategories, setSelectedCategories)
                }
                className="h-4 w-4 rounded accent-[#3730A3]"
              />
              <span>{cat.pluralLabel}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="border-t border-[#C8C4D5] pt-4">
        <h3 className="mb-2.5 text-[14px] font-semibold text-[#131B2E]">
          المكان
        </h3>
        <div className="flex flex-col gap-2">
          {EGYPT_LOCATIONS.map((loc) => (
            <label
              key={loc.name}
              className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#464553]"
            >
              <input
                type="checkbox"
                checked={selectedLocations.includes(loc.name)}
                onChange={() =>
                  toggleInList(loc.name, selectedLocations, setSelectedLocations)
                }
                className="h-4 w-4 rounded accent-[#3730A3]"
              />
              <span>{loc.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Date Range */}
      <div className="border-t border-[#C8C4D5] pt-4">
        <h3 className="mb-2.5 text-[14px] font-semibold text-[#131B2E]">
          الفترة الزمنية
        </h3>
        <div className="flex flex-col gap-2">
          {[
            { id: "all", label: "كل الأوقات" },
            { id: "24h", label: "آخر 24 ساعة" },
            { id: "7d", label: "آخر 7 أيام" },
            { id: "30d", label: "آخر 30 يوم" },
          ].map((opt) => (
            <label
              key={opt.id}
              className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#464553]"
            >
              <input
                type="radio"
                name="dateRange"
                checked={dateRange === opt.id}
                onChange={() => {
                  setDateRange(opt.id);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[#3730A3]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Status */}
      <div className="border-t border-[#C8C4D5] pt-4">
        <h3 className="mb-2.5 text-[14px] font-semibold text-[#131B2E]">
          الحالة
        </h3>
        <div className="flex flex-col gap-2">
          {STATUS_FILTERS.map((st) => (
            <label
              key={st.id}
              className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#464553]"
            >
              <input
                type="checkbox"
                checked={selectedStatuses.includes(st.id)}
                onChange={() =>
                  toggleInList(st.id, selectedStatuses, setSelectedStatuses)
                }
                className="h-4 w-4 rounded accent-[#3730A3]"
              />
              <span>{st.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div>
        <div className="mb-1 flex items-center gap-2 text-[12px] text-[#464553]">
          <Link href="/" className="hover:text-[#1F108E]">
            الرئيسية
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#131B2E]">نتائج البحث</span>
        </div>
        <h1 className="text-[28px] font-bold text-[#131B2E] sm:text-[32px]">
          نتائج البحث
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Desktop Filter Sidebar (3 cols) */}
        <aside className="hidden rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-sm lg:col-span-3 lg:block lg:self-start">
          <div className="mb-4 flex items-center justify-between border-b border-[#C8C4D5] pb-4">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-[#3730A3]" />
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                تصفية النتائج
              </h2>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-[12px] font-semibold text-[#1F108E] hover:underline"
            >
              إعادة ضبط
            </button>
          </div>
          {filterPanelBody}
        </aside>

        {/* Main Results Column (9 cols) */}
        <div className="flex flex-col gap-6 lg:col-span-9">
          {/* Search Bar & Controls */}
          <div className="flex flex-col gap-4 rounded-[12px] border border-[#C8C4D5] bg-white p-4 shadow-sm">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                fetchResults();
              }}
              className="flex gap-3"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="ابحث بالوصف، النوع، أو رقم البلاغ..."
                  className="w-full rounded-[12px] border border-[#C8C4D5] py-3 pl-4 pr-11 text-[14px] focus:border-[#3730A3] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-[12px] bg-[#FEA619] px-6 py-3 text-[14px] font-semibold text-[#2A1700] hover:bg-[#F59E0B]"
              >
                <Search className="h-4 w-4" />
                <span>بحث</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C8C4D5] pt-3">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-[#131B2E]">
                  {total} نتيجة
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#E2DFFF] px-3 py-1.5 text-[12px] font-semibold text-[#0F0069] lg:hidden"
                >
                  <Filter className="h-4 w-4" />
                  <span>تصفية</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-[#464553]">ترتيب حسب:</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="rounded-[10px] border border-[#C8C4D5] bg-white px-3 py-1.5 text-[13px] text-[#131B2E]"
                  >
                    <option value="newest">الأحدث</option>
                    <option value="oldest">الأقدم</option>
                  </select>
                </div>

                <div className="hidden items-center rounded-[10px] border border-[#C8C4D5] bg-[#F2F3FF] p-1 sm:flex">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label="عرض شبكي"
                    className={`rounded-[8px] p-1.5 ${
                      viewMode === "grid"
                        ? "bg-white text-[#3730A3] shadow-sm"
                        : "text-[#464553]"
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-label="عرض قائمة"
                    className={`rounded-[8px] p-1.5 ${
                      viewMode === "list"
                        ? "bg-white text-[#3730A3] shadow-sm"
                        : "text-[#464553]"
                    }`}
                  >
                    <ListIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Possible Matches Banner */}
          {matches.length > 0 && (
            <section className="flex flex-col gap-4 rounded-[12px] border border-[#E2DFFF] bg-[#F2F3FF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#3730A3] text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#131B2E]">
                      مطابقات محتملة لبلاغك
                    </h2>
                    <p className="text-[12px] text-[#464553]">
                      بناءً على الفئة والمكان والتاريخ والكلمات المشتركة
                      {sourceLostTitle ? ` (${sourceLostTitle})` : ""}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#FFDDB8] px-3 py-1 text-[12px] font-semibold text-[#2A1700]">
                  {matches.length} مطابقات
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {matches.map((m) => (
                  <Link
                    key={m.itemId}
                    href={`/items/${m.itemId}`}
                    className="flex flex-col gap-2 rounded-[12px] border border-[#C8C4D5] bg-white p-4 shadow-sm transition hover:border-[#3730A3]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-[#131B2E]">
                        {m.title}
                      </span>
                      <span
                        className={`text-[14px] font-bold ${
                          m.score >= 75 ? "text-[#1F108E]" : "text-[#855300]"
                        }`}
                      >
                        {m.score}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAEDFF]">
                      <div
                        className={`h-full rounded-full ${
                          m.score >= 75 ? "bg-[#3730A3]" : "bg-[#FEA619]"
                        }`}
                        style={{ width: `${m.score}%` }}
                      />
                    </div>
                    <span className="flex items-center gap-1 text-[12px] text-[#464553]">
                      <MapPin className="h-3.5 w-3.5 text-[#3730A3]" />
                      <span className="truncate">{m.locationText}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Results Grid / Empty State */}
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-[310px] animate-pulse rounded-[12px] border border-[#C8C4D5] bg-white"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[12px] border border-[#C8C4D5] bg-white p-10 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F2F3FF]">
                <Search className="h-7 w-7 text-[#3730A3]" />
              </div>
              <h3 className="text-[20px] font-semibold text-[#131B2E]">
                لا توجد نتائج مطابقة، جرّب تعديل البحث
              </h3>
              <p className="max-w-[448px] text-[14px] text-[#464553]">
                تأكد من كتابة الكلمات بشكل صحيح أو جرّب إزالة بعض الفلاتر لتوسيع
                نطاق البحث.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 rounded-[12px] border border-[#C8C4D5] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#131B2E] hover:bg-[#F2F3FF]"
              >
                مسح جميع الفلاتر
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-4"
              }
            >
              {items.map((item) => (
                <ItemCard
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  locationText={item.locationText}
                  dateFormatted={item.dateFormatted}
                  status={item.status}
                  photoUrl={item.photos[0]?.url || "/images/item-wallet.png"}
                  collectionPointName={item.collectionPointName}
                  handoverMode={item.handoverMode}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="ترقيم الصفحات"
              className="flex items-center justify-center gap-2 pt-2"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-10 items-center justify-center rounded-[12px] border border-[#C8C4D5] bg-white px-3 text-[13px] font-semibold text-[#131B2E] disabled:opacity-40"
              >
                السابق
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`flex h-10 w-10 items-center justify-center rounded-[12px] text-[14px] font-semibold ${
                    n === page
                      ? "bg-[#3730A3] text-white"
                      : "border border-[#C8C4D5] bg-white text-[#131B2E]"
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-10 items-center justify-center rounded-[12px] border border-[#C8C4D5] bg-white px-3 text-[13px] font-semibold text-[#131B2E] disabled:opacity-40"
              >
                التالي
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-[#131B2E]/40 lg:hidden">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-[16px] bg-white p-5 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#C8C4D5]" />
            <div className="mb-4 flex items-center justify-between border-b border-[#C8C4D5] pb-3">
              <h2 className="text-[18px] font-semibold text-[#131B2E]">
                تصفية النتائج
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[12px] font-semibold text-[#464553]"
                >
                  إعادة ضبط
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="إغلاق"
                  className="rounded-full p-1 text-[#464553]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            {filterPanelBody}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-5 w-full rounded-[12px] bg-[#3730A3] py-3 text-[14px] font-semibold text-white"
            >
              تطبيق الفلاتر
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function SearchPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8FF]">
      <Navbar />
      <Suspense fallback={<div className="flex-1" />}>
        <SearchContent />
      </Suspense>
      <Footer />
    </div>
  );
}
