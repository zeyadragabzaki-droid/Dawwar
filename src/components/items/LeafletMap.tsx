"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";

interface MarkerPin {
  lat: number;
  lng: number;
  label?: string;
}

interface LeafletMapInnerProps {
  lat: number;
  lng: number;
  label?: string;
  interactive?: boolean;
  extraPins?: MarkerPin[];
  onPick?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export default function LeafletMapInner({
  lat,
  lng,
  label,
  interactive = false,
  extraPins = [],
  onPick,
  heightClass = "h-[240px]",
}: LeafletMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center: [lat, lng],
        zoom: 13,
        zoomControl: true,
        scrollWheelZoom: interactive,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const primary = L.circleMarker([lat, lng], {
        radius: 10,
        color: "#FFFFFF",
        weight: 3,
        fillColor: "#3730A3",
        fillOpacity: 1,
      }).addTo(map);

      if (label) {
        primary.bindTooltip(label, { permanent: true, direction: "top", offset: [0, -8] });
      }
      markerRef.current = primary;

      extraPins.forEach((pin) => {
        const secondary = L.circleMarker([pin.lat, pin.lng], {
          radius: 7,
          color: "#3730A3",
          weight: 2,
          fillColor: "#FFFFFF",
          fillOpacity: 0.95,
        }).addTo(map);
        if (pin.label) {
          secondary.bindTooltip(pin.label, { direction: "top" });
        }
      });

      if (interactive && onPick) {
        map.on("click", (e: L.LeafletMouseEvent) => {
          const newLat = Number(e.latlng.lat.toFixed(5));
          const newLng = Number(e.latlng.lng.toFixed(5));
          primary.setLatLng([newLat, newLng]);
          onPick(newLat, newLng);
        });
      }

      mapRef.current = map;
    } else {
      mapRef.current.setView([lat, lng], mapRef.current.getZoom());
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        if (label) {
          markerRef.current.setTooltipContent(label);
        }
      }
    }
  }, [lat, lng, label, interactive, extraPins, onPick]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-[12px] border border-[#C8C4D5] bg-[#F2F3FF] ${heightClass}`}
    />
  );
}
