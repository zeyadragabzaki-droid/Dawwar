import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, buildCookieOptions, signSessionToken } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { checkRateLimit, toSafeUser, verifyPassword } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات الدخول غير صالحة" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const rl = checkRateLimit(`login:${ip}:${email}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `تم تجاوز حد محاولات الدخول. يرجى الانتظار ${rl.retryAfterSec} ثانية.` },
        { status: 429 }
      );
    }

    const db = await readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    if (user.status === "suspended") {
      return NextResponse.json(
        { error: "تم تعليق هذا الحساب من قبل إدارة المنصة" },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      collectionPointId: user.collectionPointId ?? null,
    });

    const res = NextResponse.json({ user: toSafeUser(user) });
    res.cookies.set(AUTH_COOKIE_NAME, token, buildCookieOptions());
    return res;
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء تسجيل الدخول" },
      { status: 500 }
    );
  }
}
