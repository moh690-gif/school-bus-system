"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, ArrowUpLeft, ArrowUpRight, Globe, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { useLanguage } from "@/context/LanguageContext";

const PortalLoginModal = dynamic(
  () =>
    import("@/components/PortalLoginModal").then((m) => m.PortalLoginModal),
  { ssr: false }
);

export function SiteHeader() {
  const pathname = usePathname();
  const { siteContent, storageWarning, clearStorageWarning } = useSchoolBus();
  const { lang, toggleLang } = useLanguage();
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {storageWarning && (
        <div className="relative z-50 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{storageWarning}</span>
            </span>
            <button
              type="button"
              onClick={clearStorageWarning}
              className="rounded-full px-2 py-0.5 text-[11px] font-bold hover:bg-amber-200/50"
            >
              {lang === "ar" ? "إخفاء" : "Dismiss"}
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-[#F4F5F7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center">
            <BrandLogo className="h-16 sm:h-20 w-auto" />
          </Link>

          {/* Center: Dynamic CMS Navigation Links */}
          <nav
            aria-label={lang === "ar" ? "التنقل الرئيسي" : "Main Navigation"}
            className="hidden items-center gap-1 rounded-full border border-slate-200 bg-white p-1.5 md:flex"
          >
            {siteContent.navLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`relative rounded-full px-5 py-2 text-xs font-bold transition-colors ${
                    isActive
                      ? "text-white"
                      : "text-slate-600 hover:text-[#111827]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="header-studio-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#111827]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Actions: Language Toggle + Pill Portal Button + Action Circle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#111827] transition-colors hover:border-[#1B5DA6] hover:text-[#1B5DA6]"
            >
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
              <Globe className="h-3.5 w-3.5 text-[#1B5DA6]" />
            </button>

            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#111827] transition-colors hover:border-[#1B5DA6] hover:text-[#1B5DA6]"
            >
              {siteContent.headerPortalBtnText}
            </button>

            <Link
              href={siteContent.headerActionHref || "/subscribe"}
              aria-label={lang === "ar" ? "انتقال سريع" : "Quick Subscribe"}
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-[#E85D2A] text-white transition-colors hover:bg-[#D14B1A]"
            >
              {lang === "ar" ? (
                <ArrowUpLeft className="h-4 w-4" />
              ) : (
                <ArrowUpRight className="h-4 w-4" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2.5 text-[#111827] md:hidden"
              aria-label={lang === "ar" ? "قائمة التنقل" : "Navigation Menu"}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Clean Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-slate-200 bg-white md:hidden"
            >
              <nav className="flex flex-col divide-y divide-slate-100 px-4 py-2">
                {siteContent.navLinks.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`py-3.5 text-sm font-bold ${
                        isActive ? "text-[#1B5DA6]" : "text-slate-700"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {loginOpen && (
        <PortalLoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      )}
    </>
  );
}
