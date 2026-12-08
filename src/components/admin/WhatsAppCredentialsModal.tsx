"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { BusInfo, Subscription } from "@/types/transport";

interface WhatsAppCredentialsModalProps {
  subscription: Subscription | null;
  buses: BusInfo[];
  onClose: () => void;
}

export function WhatsAppCredentialsModal({
  subscription,
  buses,
  onClose,
}: WhatsAppCredentialsModalProps) {
  const [copied, setCopied] = useState(false);

  if (!subscription) return null;

  const assignedBuses = subscription.students
    .map((stu) => {
      const bus = buses.find((b) => b.id === stu.busId);
      return `• ${stu.fullName}: ${
        bus
          ? `${bus.busNumber} (السائق: ${bus.driverName} - ${bus.driverPhone})`
          : "بانتظار تعيين الحافلة"
      }`;
    })
    .join("\n");

  const message = `السلام عليكم ورحمة الله وبركاته
الأخ الكريم / ${subscription.parentName}
تم اعتماد اشتراككم في منظومة النقل المدرسي لمدارس الإبداع في التطوير (CDS) بنجاح (المرجع: ${subscription.referenceCode}).

بيانات الدخول لبوابة ولي الأمر:
• اسم المستخدم: ${subscription.username}
• كلمة المرور: ${subscription.password}

توزيع الأبناء والحافلات:
${assignedBuses}

ملاحظات مالية:
• الإجمالي: ${subscription.totalAmount} ر.س
• المدفوع: ${subscription.paidAmount} ر.س
• المتبقي: ${subscription.remainingAmount} ر.س

نسعد بخدمتكم ونتمنى لأبنائكم رحلة آمنة ومنضبطة.`;

  const cleanPhone = subscription.primaryPhone.replace(/\D/g, "");
  const intlPhone = cleanPhone.startsWith("05")
    ? `966${cleanPhone.slice(1)}`
    : cleanPhone;

  const waUrl = `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#0A192F]/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        >
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <span className="inline-block rounded-full bg-[#FFF3EE] px-3 py-0.5 text-xs font-semibold text-[#E85D2A]">
                اعتماد الاشتراك وتوليد الحساب
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#0A192F]">
                رسالة بيانات الدخول عبر الواتساب
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs">
            <div>
              <span className="text-slate-500">اسم المستخدم:</span>
              <p
                className="mt-0.5 font-bold text-[#0A192F] tabular-nums"
                dir="ltr"
              >
                {subscription.username}
              </p>
            </div>
            <div>
              <span className="text-slate-500">كلمة المرور:</span>
              <p
                className="mt-0.5 font-bold text-[#0A192F] tabular-nums"
                dir="ltr"
              >
                {subscription.password}
              </p>
            </div>
          </div>

          <textarea
            readOnly
            rows={9}
            value={message}
            className="mt-4 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs leading-relaxed text-slate-800 focus:outline-none"
          />

          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#1B5DA6]" />
                  <span>تم نسخ الرسالة</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#1B5DA6]" />
                  <span>نسخ النص</span>
                </>
              )}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#E85D2A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#D14B1A]"
            >
              <span>إرسال مباشر عبر واتساب</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
