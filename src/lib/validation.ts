import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم يجب أن لا يقل عن حرفين").max(80),
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^(01[0125][0-9]{8}|(\+20)?1[0125][0-9]{8})$/, "رقم الهاتف المصري غير صحيح"),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").max(100),
  location: z.string().trim().min(2).max(120).optional().default("القاهرة، مصر"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").toLowerCase(),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const securityQuestionInputSchema = z.object({
  question: z.string().trim().min(5, "السؤال قصير جدًا").max(200),
  answer: z.string().trim().min(1, "الإجابة مطلوبة").max(120),
});

export const createLostItemSchema = z.object({
  category: z.string().trim().min(1, "الفئة مطلوبة"),
  title: z.string().trim().min(3, "اسم الغرض مطلوب").max(120),
  description: z.string().trim().min(10, "يرجى كتابة وصف واضح لا يقل عن 10 أحرف").max(1000),
  color: z.string().trim().min(1, "اللون مطلوب").max(40),
  marks: z.string().trim().max(300).optional().default(""),
  serialHint: z.string().trim().max(120).optional().default(""),
  locationText: z.string().trim().min(2, "مكان الفقد مطلوب").max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  dateEvent: z.string().trim().min(8, "التاريخ مطلوب"),
  timeEvent: z.string().trim().max(20).optional().default(""),
  photoUrls: z.array(z.string().trim()).max(4).optional().default([]),
  securityQuestions: z
    .array(securityQuestionInputSchema)
    .length(2, "يجب تحديد سؤالي أمان لحماية الملكية"),
});

export const createFoundItemSchema = z.object({
  category: z.string().trim().min(1, "الفئة مطلوبة"),
  title: z.string().trim().min(3, "اسم الغرض مطلوب").max(120),
  description: z.string().trim().min(8, "يرجى كتابة وصف مختصر للغرض").max(1000),
  color: z.string().trim().max(40).optional().default("غير محدد"),
  marks: z.string().trim().max(300).optional().default(""),
  serialHint: z.string().trim().max(120).optional().default(""),
  locationText: z.string().trim().min(2, "مكان العثور مطلوب").max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  dateEvent: z.string().trim().min(8, "التاريخ مطلوب"),
  timeEvent: z.string().trim().max(20).optional().default("12:00"),
  photoUrls: z.array(z.string().trim()).max(4).optional().default([]),
  handoverMode: z.enum(["collection_point", "keep_with_finder"]),
  collectionPointId: z.string().trim().nullable().optional(),
  storageSlot: z.string().trim().max(40).nullable().optional(),
  securityQuestions: z.array(securityQuestionInputSchema).max(2).optional().default([]),
});

export const claimAttemptSchema = z.object({
  answers: z.array(z.string().trim().min(1, "يرجى إدخال الإجابة")).min(1).max(2),
});

export const releaseHandoverSchema = z.object({
  codeOrToken: z.string().trim().min(4, "يرجى إدخال رمز الاستلام أو مسح QR"),
});

export const fraudReportSchema = z.object({
  itemId: z.string().trim().min(1),
  reason: z.string().trim().min(5, "يرجى توضيح سبب البلاغ").max(400),
});

export const messageSchema = z.object({
  itemId: z.string().trim().min(1),
  claimId: z.string().trim().min(1),
  body: z.string().trim().min(1, "الرسالة فارغة").max(800),
});

export const adminModerationSchema = z.object({
  action: z.enum(["approve", "remove", "dismiss_report"]),
  itemId: z.string().trim().min(1),
  reportId: z.string().trim().optional(),
});

export const adminUserActionSchema = z.object({
  userId: z.string().trim().min(1),
  status: z.enum(["active", "suspended"]),
});

export const adminPartnerCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.string().trim().min(2).max(80),
  plan: z.string().trim().min(2).max(120),
  address: z.string().trim().min(4).max(200),
  openingHours: z.string().trim().min(4).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
