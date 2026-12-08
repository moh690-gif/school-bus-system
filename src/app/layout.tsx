import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { SchoolBusProvider } from "@/context/SchoolBusContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "مدارس الإبداع في التطوير (CDS) | منظومة إدارة النقل المدرسي",
  description:
    "منصة النقل المدرسي المعتمدة لمدارس الإبداع في التطوير — إدارة الاشتراكات، توثيق المواقع، متابعة الرحلات، وبوابة ولي الأمر والسائق.",
  icons: {
    icon: [
      { url: "/logo.png?v=2", type: "image/png" },
    ],
    shortcut: "/logo.png?v=2",
    apple: "/logo.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F4F5F7] text-[#111827] flex flex-col text-right selection:bg-[#1B5DA6]/15 selection:text-[#111827]">
        <LanguageProvider>
          <SchoolBusProvider>
            {/* Subtle Institutional Watermark */}
            <div
              aria-hidden="true"
              className="fixed inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.02]"
            >
              <BrandLogo className="w-80 md:w-[460px] h-auto" alt="" />
            </div>

            <SiteHeader />

            <main className="relative z-10 flex-1">
              <ErrorBoundary>{children}</ErrorBoundary>
            </main>

            <SiteFooter />
          </SchoolBusProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
