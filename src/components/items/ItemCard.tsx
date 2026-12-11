import Link from "next/link";
import { Calendar, MapPin, ShieldCheck } from "lucide-react";
import type { ItemStatus } from "@/lib/constants";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface ItemCardProps {
  id: string;
  title: string;
  locationText: string;
  dateFormatted: string;
  status: ItemStatus;
  photoUrl: string;
  collectionPointName?: string | null;
  handoverMode?: string;
}

export function ItemCard({
  id,
  title,
  locationText,
  dateFormatted,
  status,
  photoUrl,
  collectionPointName,
  handoverMode,
}: ItemCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[12px] border border-[#C8C4D5] bg-white shadow-[0px_4px_16px_0px_#0F172A14] transition hover:-translate-y-0.5 hover:border-[#3730A3]/50">
      <div className="relative h-[180px] w-full overflow-hidden bg-[#F2F3FF]">
        <img
          src={photoUrl || "/images/item-wallet.png"}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute right-3 top-3">
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="flex flex-col gap-2">
          <h3 className="line-clamp-1 text-[18px] font-semibold leading-7 text-[#131B2E]">
            {title}
          </h3>
          <div className="flex flex-col gap-1.5 text-[13px] text-[#464553]">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-[#3730A3]" />
              <span className="truncate">{locationText}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 shrink-0 text-[#777584]" />
              <span>{dateFormatted}</span>
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#C8C4D5] pt-3">
          <span className="flex items-center gap-1 text-[12px] text-[#464553]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
            <span className="truncate max-w-[140px]">
              {collectionPointName
                ? "في نقطة استلام"
                : handoverMode === "keep_with_finder"
                ? "بحوزة الواجد"
                : "بلاغ مسجل"}
            </span>
          </span>
          <Link
            href={`/items/${id}`}
            className="text-[14px] font-semibold text-[#1F108E] hover:underline"
          >
            عرض التفاصيل
          </Link>
        </div>
      </div>
    </article>
  );
}
