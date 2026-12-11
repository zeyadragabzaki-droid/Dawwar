import Link from "next/link";
import { MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-[#C8C4D5] bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-6 py-8 md:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/" className="flex items-baseline gap-1.5">
            <span className="text-[20px] font-bold text-[#1F108E]">دوّر</span>
            <span className="text-[12px] font-semibold text-[#464553]">Dawwar</span>
          </Link>
          <span className="text-[12px] text-[#464553]">
            © 2025 دوّر (Dawwar) - جميع الحقوق محفوظة
          </span>
        </div>

        <nav
          className="flex flex-wrap items-center justify-center gap-6 text-[14px] text-[#464553]"
          aria-label="روابط التذييل"
        >
          <Link href="/about" className="hover:text-[#1F108E]">
            عن دوّر
          </Link>
          <Link href="/terms" className="hover:text-[#1F108E]">
            الشروط والأحكام
          </Link>
          <Link href="/privacy" className="hover:text-[#1F108E]">
            سياسة الخصوصية
          </Link>
          <Link href="/contact" className="hover:text-[#1F108E]">
            تواصل معنا
          </Link>
        </nav>

        <div className="flex items-center gap-4 text-[12px] text-[#464553]">
          <span className="flex items-center gap-1">
            <Phone className="h-4 w-4 text-[#3730A3]" />
            <span>19876</span>
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4 text-[#3730A3]" />
            <span>القاهرة، مصر</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
