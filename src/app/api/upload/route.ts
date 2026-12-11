import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getActiveDataDriver } from "@/lib/db";
import { getAdminStorage } from "@/lib/firebase/admin";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "يجب تسجيل الدخول لرفع الصور" },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "يرجى اختيار ملف صورة صالح" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "يُسمح فقط برفع صور بصيغة JPG أو PNG أو WEBP" },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "حجم الصورة يجب أن لا يتجاوز 5 ميجابايت" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
        ? "webp"
        : "jpg";
    const fileName = `item-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

    if (getActiveDataDriver() === "firebase" && process.env.FIREBASE_STORAGE_BUCKET) {
      try {
        const bucket = getAdminStorage().bucket();
        const storageFile = bucket.file(`items/${session.sub}/${fileName}`);
        await storageFile.save(buffer, {
          metadata: { contentType: file.type },
          public: true,
        });
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/items/${session.sub}/${fileName}`;
        return NextResponse.json({ url: publicUrl });
      } catch {
        // Fall through to local or inline data URL fallback if Storage bucket is not provisioned
      }
    }

    // Local fallback in ./public/uploads (or inline data URL on read-only serverless hosts like Vercel)
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, fileName), buffer);
      return NextResponse.json({ url: `/uploads/${fileName}` });
    } catch {
      if (buffer.length <= 700 * 1024) {
        const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
        return NextResponse.json({ url: dataUrl });
      }
      return NextResponse.json(
        { error: "يرجى اختيار صورة بحجم أقل من 700 كيلوبايت في وضع الاستضافة المجاني" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "تعذر رفع الصورة، يرجى المحاولة مرة أخرى" },
      { status: 500 }
    );
  }
}
