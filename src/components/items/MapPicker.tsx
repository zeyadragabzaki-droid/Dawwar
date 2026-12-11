"use client";

import dynamic from "next/dynamic";

const LeafletMapInner = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[220px] w-full items-center justify-center rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] text-[13px] text-[#464553]">
      جارٍ تحميل الخريطة...
    </div>
  ),
});

export interface MapPickerProps {
  lat: number;
  lng: number;
  label?: string;
  interactive?: boolean;
  extraPins?: Array<{ lat: number; lng: number; label?: string }>;
  onPick?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export function MapPicker(props: MapPickerProps) {
  return <LeafletMapInner {...props} />;
}
