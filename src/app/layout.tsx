import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";

export const metadata: Metadata = {
  title: "دوّر | منصة إدارة المفقودات والمعثورات في مصر",
  description:
    "منصة دوّر لإدارة المفقودات والمعثورات في مصر — بلّغ عن مفقوداتك، سجّل المعثورات، وتحقق من الملكية بأمان.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAF8FF] font-sans text-[#131B2E] antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
