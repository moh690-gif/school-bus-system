"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalSegmentError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-12 max-w-xl px-4">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3EE] text-[#E85D2A]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-[#111827]">
          حدث خلل مؤقت في الصفحة
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          بياناتك محفوظة بأمان. اضغط على زر الاستعادة الفورية لإعادة تشغيل الواجهة.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full bg-[#1B5DA6] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>استعادة فورية</span>
          </button>
          <Link
            href="/"
            className="rounded-full border border-slate-200 bg-[#F4F5F7] px-6 py-2.5 text-xs font-bold text-[#111827]"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
