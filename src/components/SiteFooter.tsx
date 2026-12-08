"use client";

import React from "react";
import Link from "next/link";
import { Phone, MessageCircle, MapPin } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  InstagramSocialIcon,
  SnapchatSocialIcon,
  TikTokSocialIcon,
  XSocialIcon,
} from "@/components/SocialIcons";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { NAJRAN_NEIGHBORHOODS } from "@/data/seedData";

export function SiteFooter() {
  const { settings, siteContent } = useSchoolBus();

  return (
    <footer className="relative z-10 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-7 md:gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Official CDS Logo, Brief & Professional Social Icons */}
          <div className="space-y-3 md:space-y-4">
            <BrandLogo className="h-20 md:h-28 w-auto" />
            <p className="text-xs md:text-sm leading-relaxed text-slate-600">
              منظومة النقل المدرسي لـ {settings.schoolName}. تغطية متكاملة لجميع المراحل من KG1 حتى الثالث الثانوي.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={settings.social.x}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="حساب X"
                title="X"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] transition-colors hover:border-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
              >
                <XSocialIcon className="h-4 w-4" />
              </a>
              <a
                href={settings.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="حساب إنستغرام"
                title="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] transition-colors hover:border-[#E85D2A] hover:bg-[#E85D2A] hover:text-white"
              >
                <InstagramSocialIcon className="h-4 w-4" />
              </a>
              <a
                href={settings.social.snapchat}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="حساب سناب شات"
                title="Snapchat"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] transition-colors hover:border-[#E85D2A] hover:bg-[#E85D2A] hover:text-white"
              >
                <SnapchatSocialIcon className="h-4 w-4" />
              </a>
              <a
                href={settings.social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="حساب تيك توك"
                title="TikTok"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] transition-colors hover:border-[#111827] hover:bg-[#111827] hover:text-white"
              >
                <TikTokSocialIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Column 2: Dynamic Page Links — Hidden on Mobile ONLY to keep mobile footer compact */}
          <div className="hidden md:block">
            <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
              صفحات المنصة
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {siteContent.navLinks.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-[#1B5DA6]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Served Najran Neighborhoods & Trip Hours */}
          <div>
            <h3 className="border-b border-slate-200 pb-2.5 md:pb-3 text-sm font-bold text-[#111827]">
              أحياء نجران ومواعيد الحركة
            </h3>
            <div className="mt-3 md:mt-4 space-y-2.5 md:space-y-3 text-xs md:text-sm text-slate-600">
              <p className="leading-relaxed">
                {NAJRAN_NEIGHBORHOODS.slice(0, 8).join(" • ")}
              </p>
              <div className="border-t border-slate-200 pt-2.5 md:pt-3 text-xs space-y-1.5 tabular-nums">
                <p className="flex items-center justify-between">
                  <span className="text-slate-500">الرحلة الصباحية:</span>
                  <span className="font-bold text-[#111827]">
                    {settings.morningWindow}
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-500">رحلة العودة:</span>
                  <span className="font-bold text-[#111827]">
                    {settings.returnWindow}
                  </span>
                </p>
              </div>
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B5DA6] hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>موقع المدرسة على خرائط Google</span>
              </a>
            </div>
          </div>

          {/* Column 4: Direct Admin & Accounting Contact + WhatsApp */}
          <div>
            <h3 className="border-b border-slate-200 pb-2.5 md:pb-3 text-sm font-bold text-[#111827]">
              التواصل المباشر مع الإدارة والمحاسبة
            </h3>
            <div className="mt-3 md:mt-4 space-y-2.5 md:space-y-3 text-sm">
              <a
                href={`tel:${settings.fleetSupervisorPhone}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F4F5F7] px-4 py-2.5 text-[#111827] transition-colors hover:border-[#1B5DA6]"
              >
                <span className="text-xs text-slate-500">رقم الإدارة</span>
                <span className="flex items-center gap-1.5 font-bold tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#1B5DA6]" />
                  <span dir="ltr">{settings.fleetSupervisorPhone}</span>
                </span>
              </a>

              <a
                href={`tel:${settings.accountingPhone}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F4F5F7] px-4 py-2.5 text-[#111827] transition-colors hover:border-[#1B5DA6]"
              >
                <span className="text-xs text-slate-500">رقم المحاسب</span>
                <span className="flex items-center gap-1.5 font-bold tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#1B5DA6]" />
                  <span dir="ltr">{settings.accountingPhone}</span>
                </span>
              </a>

              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D14B1A]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>تواصل عبر واتساب الإدارة</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-7 md:mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 md:pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} {settings.schoolName}. جميع الحقوق محفوظة.</p>
          <p className="tabular-nums">Creativity in Development International Schools — نجران</p>
        </div>
      </div>
    </footer>
  );
}
