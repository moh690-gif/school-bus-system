"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, MapPin, MessageCircle, Phone } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import {
  InstagramSocialIcon,
  SnapchatSocialIcon,
  TikTokSocialIcon,
  XSocialIcon,
} from "@/components/SocialIcons";

export default function FaqPage() {
  const { settings, siteContent } = useSchoolBus();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-16 lg:px-8">
      <div className="border-b border-slate-200 pb-8">
        <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1B5DA6]">
          مركز المساعدة — CDS
        </span>
        <h1 className="mt-2.5 text-3xl font-bold text-[#0A192F] sm:text-4xl">
          الأسئلة الشائعة والتواصل المباشر
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          إجابات واضحة حول آلية الاشتراك من KG1 إلى الثالث الثانوي، توزيع الحافلات، السداد المالي، والتواصل المباشر مع الإدارة والمحاسبة.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 divide-y divide-slate-200 overflow-hidden rounded-[28px] border border-slate-200 bg-white">
          {siteContent.faqItems.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.id} className="bg-white">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-right transition-colors hover:bg-[#F8FAFC]"
                >
                  <span className="text-sm font-bold text-[#0A192F] sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#1B5DA6] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-100 bg-[#F8FAFC] px-6 py-4 text-sm leading-relaxed text-slate-700">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-[24px] border border-slate-200 bg-white p-6">
            <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-[#0A192F]">
              التواصل مع الإدارة والمحاسبة
            </h2>

            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-4">
                <p className="text-xs text-slate-500">رقم الإدارة والنقل المدرسي</p>
                <p className="mt-1 text-sm font-bold text-[#0A192F]">
                  {settings.fleetSupervisorName}
                </p>
                <a
                  href={`tel:${settings.fleetSupervisorPhone}`}
                  className="mt-2.5 inline-flex items-center gap-2 text-sm font-semibold text-[#1B5DA6] tabular-nums hover:underline"
                >
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">{settings.fleetSupervisorPhone}</span>
                </a>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-4">
                <p className="text-xs text-slate-500">قسم المحاسبة والتحصيل</p>
                <p className="mt-1 text-sm font-bold text-[#0A192F]">
                  شؤون الاشتراكات والفواتير
                </p>
                <a
                  href={`tel:${settings.accountingPhone}`}
                  className="mt-2.5 inline-flex items-center gap-2 text-sm font-semibold text-[#1B5DA6] tabular-nums hover:underline"
                >
                  <Phone className="h-4 w-4" />
                  <span dir="ltr">{settings.accountingPhone}</span>
                </a>
              </div>

              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-[#F4F5F7] px-5 py-3 text-xs font-bold text-[#111827] hover:border-[#1B5DA6] hover:text-[#1B5DA6]"
              >
                <MapPin className="h-4 w-4 text-[#1B5DA6]" />
                <span>عنوان المدرسة على خرائط Google</span>
              </a>

              <div className="flex items-center justify-center gap-3 pt-1">
                <a
                  href={settings.social.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] hover:bg-[#1B5DA6] hover:text-white transition-colors"
                >
                  <XSocialIcon className="h-4 w-4" />
                </a>
                <a
                  href={settings.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] hover:bg-[#E85D2A] hover:text-white transition-colors"
                >
                  <InstagramSocialIcon className="h-4 w-4" />
                </a>
                <a
                  href={settings.social.snapchat}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Snapchat"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] hover:bg-[#E85D2A] hover:text-white transition-colors"
                >
                  <SnapchatSocialIcon className="h-4 w-4" />
                </a>
                <a
                  href={settings.social.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F4F5F7] text-[#111827] hover:bg-[#111827] hover:text-white transition-colors"
                >
                  <TikTokSocialIcon className="h-4 w-4" />
                </a>
              </div>

              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D14B1A]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>مراسلة واتساب مباشرة</span>
              </a>

              <Link
                href="/subscribe"
                className="block w-full rounded-full border border-slate-300 bg-white px-5 py-3 text-center text-sm font-semibold text-[#0A192F] hover:bg-[#F8FAFC]"
              >
                الانتقال لصفحة الاشتراك
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
