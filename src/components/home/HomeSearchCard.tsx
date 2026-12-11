"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Search, Shapes } from "lucide-react";

export function HomeSearchCard() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (location.trim()) params.set("location", location.trim());
    if (date.trim()) params.set("date", date.trim());
    router.push(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-[12px] border border-[#C8C4D5] bg-white p-5 shadow-[0px_4px_6px_-1px_#0000001a,0px_2px_4px_-2px_#0000001a] sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-4">
          <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
            نوع الغرض
          </label>
          <div className="relative">
            <Shapes className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="محفظة، هاتف، مفاتيح..."
              className="w-full rounded-[12px] border border-[#C8C4D5] bg-white py-3 pl-4 pr-10 text-[14px] text-[#131B2E] placeholder:text-[#777584] focus:border-[#3730A3] focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
            مكان الفقد
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="المترو، مول، جامعة..."
              className="w-full rounded-[12px] border border-[#C8C4D5] bg-white py-3 pl-4 pr-10 text-[14px] text-[#131B2E] placeholder:text-[#777584] focus:border-[#3730A3] focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="mb-1.5 block text-[14px] font-semibold text-[#131B2E]">
            تاريخ الفقد
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#777584]" />
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="w-full rounded-[12px] border border-[#C8C4D5] bg-white py-3 pl-4 pr-10 text-[14px] text-[#131B2E] placeholder:text-[#777584] focus:border-[#3730A3] focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#FEA619] px-4 text-[14px] font-bold text-[#2A1700] shadow-sm transition hover:bg-[#F59E0B] md:h-[68px] md:flex-col md:gap-0.5"
          >
            <Search className="h-5 w-5" />
            <span>ابحث الآن</span>
          </button>
        </div>
      </div>
    </form>
  );
}
