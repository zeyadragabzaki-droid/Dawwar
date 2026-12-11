import { NextRequest, NextResponse } from "next/server";
import { buildCookieOptions, AUTH_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { mutateDb } from "@/lib/db";
import { checkRateLimit, hashPassword, toSafeUser } from "@/lib/security";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `محاولات كثيرة، يرجى المحاولة بعد ${rl.retryAfterSec} ثانية.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التسجيل غير صالحة" },
        { status: 400 }
      );
    }

    const { name, email, phone, password, location } = parsed.data;
    const passwordHash = await hashPassword(password);

    const created = await mutateDb((db) => {
      const exists = db.users.find((u) => u.email === email);
      if (exists) {
        return { error: "البريد الإلكتروني مسجّل بالفعل" as const };
      }
      const user = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        email,
        phone,
        passwordHash,
        role: "owner" as const,
        status: "active" as const,
        location: location || "القاهرة، مصر",
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      db.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: user.id,
        type: "welcome",
        title: "مرحباً بك في دوّر",
        message: "يمكنك الآن الإبلاغ عن المفقودات أو تسجيل أغراض عثرت عليها بأمان.",
        link: "/account",
        read: false,
        createdAt: new Date().toISOString(),
      });
      return { user };
    });

    if ("error" in created) {
      return NextResponse.json({ error: created.error }, { status: 409 });
    }

    const token = await signSessionToken({
      sub: created.user.id,
      email: created.user.email,
      name: created.user.name,
      role: created.user.role,
    });

    const res = NextResponse.json(
      { user: toSafeUser(created.user) },
      { status: 201 }
    );
    res.cookies.set(AUTH_COOKIE_NAME, token, buildCookieOptions());
    return res;
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب" },
      { status: 500 }
    );
  }
}
