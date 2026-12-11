import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { haversineKm } from "@/lib/format";

export async function GET(req: NextRequest) {
  const db = await readDb();
  const { searchParams } = new URL(req.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  const hasCoords =
    latParam !== null &&
    lngParam !== null &&
    !Number.isNaN(Number(latParam)) &&
    !Number.isNaN(Number(lngParam));

  const lat = hasCoords ? Number(latParam) : 30.0444;
  const lng = hasCoords ? Number(lngParam) : 31.2357;

  const points = db.collectionPoints
    .map((cp) => ({
      ...cp,
      distanceKm: haversineKm(lat, lng, cp.lat, cp.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return NextResponse.json({ collectionPoints: points });
}
