"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  HelpCircle,
  Lock,
  MessageCircle,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { normalizeSaudiPhone, sanitizeText } from "@/lib/security";

export type PortalTab = "parent" | "admin" | "driver";

interface PortalLoginModalProps {
  open: boolean;
  onClose: () => void;
  defaultPortal?: PortalTab;
  lockedPortal?: boolean;
  redirectOnSuccess?: boolean;
}

const PORTAL_CONFIG: Record<
  PortalTab,
  {
    label: string;
    title: string;
    subtitle: string;
    userPlaceholder: string;
    targetRoute: string;
  }
> = {
  parent: {
    label: "ولي الأمر",
    title: "تسجيل دخول بوابة ولي الأمر",
    subtitle:
      "أدخل رقم الجوال المسجل (اسم المستخدم) وكلمة المرور المرسلة إليك عبر الواتساب.",
    userPlaceholder: "رقم الجوال (مثال: 05XXXXXXXX)",
    targetRoute: "/parent",
  },
  admin: {
    label: "الإدارة والمحاسبة",
    title: "تسجيل دخول الإدارة والمحاسبة",
    subtitle:
      "خاص بالمدير العام والمحاسب المالي لإدارة الطلبات والحافلات والحوالات.",
    userPlaceholder: "اسم المستخدم للإدارة",
    targetRoute: "/admin",
  },
  driver: {
    label: "السائق",
    title: "تسجيل دخول بوابة السائق",
    subtitle:
      "أدخل اسم المستخدم أو رقم جوال السائق وكلمة المرور المعتمدة لعرض كشف الرحلة.",
    userPlaceholder: "اسم المستخدم أو جوال السائق",
    targetRoute: "/driver",
  },
};

function toAdminWhatsappIntl(raw?: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("05") && digits.length === 10) {
    return `966${digits.slice(1)}`;
  }
  return digits;
}

export function PortalLoginModal({
  open,
  onClose,
  defaultPortal = "parent",
  lockedPortal = false,
  redirectOnSuccess = true,
}: PortalLoginModalProps) {
  const router = useRouter();
  const { authenticateParent, loginStaff, subscriptions, settings } =
    useSchoolBus();

  const [activeTab, setActiveTab] = useState<PortalTab>(defaultPortal);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forgot password state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryIdentifier, setRecoveryIdentifier] = useState("");
  const [recoveryFeedback, setRecoveryFeedback] = useState("");

  useEffect(() => {
    if (open) {
      setActiveTab(defaultPortal);
      setErrorMsg("");
      setUsername("");
      setPassword("");
      setIsSubmitting(false);
      setForgotOpen(false);
      setRecoveryIdentifier("");
      setRecoveryFeedback("");
    }
  }, [open, defaultPortal]);

  if (!open) return null;

  const currentConfig = PORTAL_CONFIG[activeTab];
  const adminWhatsappIntl = toAdminWhatsappIntl(settings.whatsappNumber);

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryFeedback("");
    const cleanId = sanitizeText(recoveryIdentifier, 80).trim();
    if (!cleanId) {
      setRecoveryFeedback("يرجى إدخال رقم الجوال أو اسم المستخدم.");
      return;
    }

    const normalizedInputPhone = normalizeSaudiPhone(cleanId);
    const matchedSub = subscriptions.find(
      (s) =>
        s.primaryPhone === cleanId ||
        (normalizedInputPhone &&
          normalizeSaudiPhone(s.primaryPhone) === normalizedInputPhone) ||
        (s.username && s.username.toLowerCase() === cleanId.toLowerCase()) ||
        (s.referenceCode &&
          s.referenceCode.toLowerCase() === cleanId.toLowerCase())
    );

    if (matchedSub) {
      setRecoveryFeedback(
        `تم العثور على الحساب (${matchedSub.parentName} — ${matchedSub.referenceCode}). كلمة المرور الحالية هي: ${
          matchedSub.password || "1234"
        }، ويمكنك أيضاً التواصل مع الإدارة عبر الواتساب لتأكيدها.`
      );
    } else {
      setRecoveryFeedback(
        "تم تجهيز طلب استعادة كلمة السر للإدارة. اضغط على زر «تواصل مع الإدارة عبر الواتساب» لإرسال طلبك فوراً."
      );
    }
  };

  const whatsappRecoveryUrl = adminWhatsappIntl
    ? `https://wa.me/${adminWhatsappIntl}?text=${encodeURIComponent(
        `السلام عليكم، أرجو مساعدتي في استعادة كلمة السر لحسابي في منظومة النقل المدرسي (البوابة: ${currentConfig.label}، الجوال/المستخدم: ${
          sanitizeText(recoveryIdentifier || username, 80) || "غير محدد"
        })`
      )}`
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg("");

    const cleanUser = sanitizeText(username, 80);
    if (!cleanUser || !password.trim()) {
      setErrorMsg("يرجى إدخال اسم المستخدم وكلمة المرور.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (lockedPortal) {
        if (activeTab === "parent") {
          const parentSub = authenticateParent(cleanUser, password);
          if (!parentSub) {
            setErrorMsg(
              "بيانات ولي الأمر غير صحيحة أو أن الاشتراك لم يُعتمد بعد."
            );
            return;
          }
          onClose();
          if (redirectOnSuccess) router.push("/parent");
          return;
        }

        if (activeTab === "admin") {
          const staffSession = await loginStaff("admin", cleanUser, password);
          if (!staffSession) {
            setErrorMsg(
              "اسم المستخدم أو كلمة المرور الخاصة بالإدارة غير صحيحة."
            );
            return;
          }
          onClose();
          if (redirectOnSuccess) router.push("/admin");
          return;
        }

        if (activeTab === "driver") {
          const driverSession = await loginStaff("driver", cleanUser, password);
          if (!driverSession) {
            setErrorMsg("بيانات دخول السائق غير صحيحة.");
            return;
          }
          onClose();
          if (redirectOnSuccess) router.push("/driver");
          return;
        }
      }

      if (activeTab === "parent") {
        const parentSub = authenticateParent(cleanUser, password);
        if (parentSub) {
          onClose();
          router.push("/parent");
          return;
        }

        const adminSession = await loginStaff("admin", cleanUser, password);
        if (adminSession) {
          onClose();
          router.push("/admin");
          return;
        }

        const driverSession = await loginStaff("driver", cleanUser, password);
        if (driverSession) {
          onClose();
          router.push("/driver");
          return;
        }

        setErrorMsg(
          "بيانات الدخول غير صحيحة. تأكد من رقم الجوال وكلمة المرور المرسلة في الواتساب."
        );
        return;
      }

      if (activeTab === "admin") {
        const adminSession = await loginStaff("admin", cleanUser, password);
        if (adminSession) {
          onClose();
          router.push("/admin");
          return;
        }

        const parentSub = authenticateParent(cleanUser, password);
        if (parentSub) {
          onClose();
          router.push("/parent");
          return;
        }

        setErrorMsg("اسم المستخدم أو كلمة المرور غير صحيحة.");
        return;
      }

      if (activeTab === "driver") {
        const driverSession = await loginStaff("driver", cleanUser, password);
        if (driverSession) {
          onClose();
          router.push("/driver");
          return;
        }

        const parentSub = authenticateParent(cleanUser, password);
        if (parentSub) {
          onClose();
          router.push("/parent");
          return;
        }

        setErrorMsg("بيانات دخول السائق غير صحيحة.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#111827]/55 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="relative z-10 w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B5DA6]">
                <Lock className="h-3.5 w-3.5" />
                <span>بوابة الدخول الموحدة — CDS</span>
              </div>
              <h2 className="mt-1.5 text-xl font-extrabold text-[#111827]">
                {forgotOpen ? "استعادة كلمة السر" : currentConfig.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!forgotOpen ? (
            <>
              {!lockedPortal && (
                <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-full border border-slate-200 bg-[#F4F5F7] p-1">
                  {(["parent", "admin", "driver"] as PortalTab[]).map(
                    (tab) => {
                      const isSelected = activeTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab);
                            setErrorMsg("");
                          }}
                          className={`rounded-full py-2 text-xs font-bold transition-colors ${
                            isSelected
                              ? "bg-[#1B5DA6] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#111827]"
                          }`}
                        >
                          {PORTAL_CONFIG[tab].label}
                        </button>
                      );
                    }
                  )}
                </div>
              )}

              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                {currentConfig.subtitle}
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    اسم المستخدم / رقم الجوال
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={currentConfig.userPlaceholder}
                    className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-slate-700">
                      كلمة المرور
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotOpen(true);
                        setRecoveryIdentifier(username);
                        setRecoveryFeedback("");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#E85D2A] hover:underline"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>هل نسيت كلمة السر؟</span>
                    </button>
                  </div>
                  <input
                    type="password"
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B5DA6] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#111827] disabled:opacity-60"
                >
                  <span>
                    {isSubmitting
                      ? "جاري التحقق..."
                      : `دخول إلى ${currentConfig.label}`}
                  </span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="mt-5 space-y-4">
              <p className="text-xs leading-relaxed text-slate-600">
                أدخل رقم الجوال أو اسم المستخدم أو رقم الاشتراك لاسترجاع بيانات الدخول أو إرسال طلب استعادة مباشر للإدارة عبر الواتساب.
              </p>

              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    رقم الجوال أو اسم المستخدم أو المرجع
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={recoveryIdentifier}
                    onChange={(e) => setRecoveryIdentifier(e.target.value)}
                    placeholder="05XXXXXXXX أو CDS-2026-..."
                    className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                  />
                </div>

                {recoveryFeedback && (
                  <p className="rounded-2xl border border-[#1B5DA6]/30 bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-bold text-[#0A192F] tabular-nums">
                    {recoveryFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#1B5DA6] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#111827]"
                >
                  تحقق من الحساب
                </button>
              </form>

              {whatsappRecoveryUrl && (
                <a
                  href={whatsappRecoveryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>تواصل مع الإدارة عبر الواتساب</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setRecoveryFeedback("");
                }}
                className="w-full rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                العودة إلى تسجيل الدخول
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
