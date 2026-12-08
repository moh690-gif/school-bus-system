"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { BillingCycle } from "@/types/transport";

const CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: "شهري",
  term: "فصل دراسي",
  annual: "عام كامل",
};

const DIRECTION_LABELS: Record<string, string> = {
  round_trip: "ذهاب وعودة",
  morning_only: "ذهاب صباحي فقط",
  return_only: "عودة مسائية فقط",
};

export default function PackagesPage() {
  const { packages } = useSchoolBus();
  const activePackages = packages.filter((p) => p.active);

  const [selectedId, setSelectedId] = useState<string>(
    activePackages[0]?.id ?? ""
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("term");

  useEffect(() => {
    if (
      activePackages.length > 0 &&
      !activePackages.some((p) => p.id === selectedId)
    ) {
      setSelectedId(activePackages[0].id);
    }
  }, [activePackages, selectedId]);

  const selectedPkg =
    activePackages.find((p) => p.id === selectedId) ?? activePackages[0];

  const displayPrice = selectedPkg
    ? billingCycle === "monthly"
      ? selectedPkg.monthlyPrice
      : billingCycle === "term"
      ? selectedPkg.termPrice
      : selectedPkg.annualPrice
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-14 lg:px-8 space-y-6">
      {/* Page Heading + Full-Width Mobile Cycle Switcher */}
      <div className="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1B5DA6]">
            تعرفة النقل المعتمدة — CDS
          </span>
          <h1 className="mt-2.5 text-2xl font-extrabold text-[#111827] sm:text-4xl">
            باقات النقل المدرسي
          </h1>
          <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-600">
            اختر الباقة المناسبة للحي السكني ونظام الدفع المفضل؛ يتم احتساب خصم الأشقاء تلقائياً عند إضافة أكثر من طالب.
          </p>
        </div>

        {/* Billing Cycle Switcher */}
        <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-2xl sm:rounded-full border border-slate-200 bg-white p-1 gap-1">
          {(["monthly", "term", "annual"] as BillingCycle[]).map((cycle) => {
            const active = billingCycle === cycle;
            return (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={`relative rounded-xl sm:rounded-full px-3 py-2.5 sm:px-5 sm:py-2 text-xs font-bold transition-colors ${
                  active ? "text-white" : "text-slate-600 hover:text-[#111827]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="package-cycle-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl sm:rounded-full bg-[#1B5DA6]"
                  />
                )}
                <span className="relative z-10">{CYCLE_LABELS[cycle]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Package Selector */}
      {activePackages.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:gap-2 lg:rounded-full lg:border lg:border-slate-200 lg:bg-white lg:p-1.5 lg:w-fit">
            {activePackages.map((pkg) => {
              const isSelected = selectedPkg?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedId(pkg.id)}
                  className={`relative rounded-2xl lg:rounded-full border lg:border-0 px-4 py-3.5 lg:px-5 lg:py-2.5 text-right lg:text-center text-xs sm:text-sm font-bold transition-colors ${
                    isSelected
                      ? "border-[#111827] bg-[#111827] text-white lg:bg-transparent"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#1B5DA6] lg:hover:text-[#111827]"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="tier-switcher-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="hidden lg:block absolute inset-0 rounded-full bg-[#111827]"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-between gap-2 lg:justify-center">
                    <span>{pkg.name}</span>
                    <span
                      className={`lg:hidden text-[11px] tabular-nums ${
                        isSelected ? "text-[#FDBA74]" : "text-[#E85D2A]"
                      }`}
                    >
                      {billingCycle === "monthly"
                        ? pkg.monthlyPrice
                        : billingCycle === "term"
                        ? pkg.termPrice
                        : pkg.annualPrice}{" "}
                      ر.س
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Package Panel */}
          {selectedPkg && (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedPkg.id}-${billingCycle}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden rounded-[28px] border border-slate-200 bg-white"
              >
                <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-y-0 lg:divide-x lg:divide-x-reverse">
                  {/* Right Side (5 cols) */}
                  <div className="flex flex-col justify-between bg-[#F8FAFC] p-5 sm:p-8 lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedPkg.badgeText && (
                          <span className="rounded-full bg-[#FFF3EE] px-3 py-1 text-xs font-bold text-[#E85D2A]">
                            {selectedPkg.badgeText}
                          </span>
                        )}
                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                          {DIRECTION_LABELS[selectedPkg.tripDirection] ??
                            "ذهاب وعودة"}
                        </span>
                      </div>

                      <h2 className="mt-4 text-xl font-extrabold text-[#111827] sm:text-3xl">
                        {selectedPkg.name}
                      </h2>
                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                        {selectedPkg.tagline}
                      </p>

                      <div className="mt-6 border-t border-slate-200 pt-5">
                        <p className="text-xs font-medium text-slate-500">
                          قيمة الاشتراك ({CYCLE_LABELS[billingCycle]}) للطالب الأول
                        </p>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-4xl font-extrabold text-[#E85D2A] tabular-nums sm:text-5xl">
                            {displayPrice.toLocaleString("en-US")}
                          </span>
                          <span className="text-sm font-bold text-[#E85D2A]">
                            ريال سعودي
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-[#1B5DA6] tabular-nums">
                          خصم تلقائي بنسبة {selectedPkg.siblingDiscountPercent}% للشقيق الثاني فأكثر
                        </p>
                      </div>
                    </div>

                    <div className="mt-7 pt-2">
                      <Link
                        href={`/subscribe?package=${selectedPkg.id}&cycle=${billingCycle}`}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#D14B1A]"
                      >
                        <span>اعتماد الباقة والانتقال للتسجيل</span>
                        <ArrowLeft className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>

                  {/* Left Side (7 cols): Neighborhoods & Features */}
                  <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7 space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-[#111827]">
                        الأحياء المشمولة في نطاق الباقة
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2 border-b border-slate-200 pb-5">
                        {selectedPkg.neighborhoods.map((hood) => (
                          <span
                            key={hood}
                            className="rounded-full border border-slate-200 bg-[#F4F5F7] px-3.5 py-1.5 text-xs font-semibold text-slate-800"
                          >
                            {hood}
                          </span>
                        ))}
                      </div>

                      <h3 className="mt-5 text-sm font-bold text-[#111827]">
                        مزايا وضوابط الخدمة التشغيلية
                      </h3>
                      <ul className="mt-3 divide-y divide-slate-200">
                        {selectedPkg.features.map((feat, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 py-3 text-xs sm:text-sm text-slate-700"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5DA6]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 rounded-2xl border border-slate-200 bg-[#F4F5F7] text-center">
                      <div className="p-3">
                        <p className="text-[11px] text-slate-500">شهري</p>
                        <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                          {selectedPkg.monthlyPrice} ر.س
                        </p>
                      </div>
                      <div className="p-3">
                        <p className="text-[11px] text-slate-500">فصل دراسي</p>
                        <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                          {selectedPkg.termPrice} ر.س
                        </p>
                      </div>
                      <div className="p-3">
                        <p className="text-[11px] text-slate-500">عام كامل</p>
                        <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#111827] tabular-nums">
                          {selectedPkg.annualPrice} ر.س
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          لا توجد باقات نشطة حالياً، يرجى مراجعة الإدارة.
        </div>
      )}
    </div>
  );
}
