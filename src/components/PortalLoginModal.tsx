"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Lock, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { sanitizeText } from "@/lib/security";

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

export function PortalLoginModal({
  open,
  onClose,
  defaultPortal = "parent",
  lockedPortal = false,
  redirectOnSuccess = true,
}: PortalLoginModalProps) {
  const router = useRouter();
  const { authenticateParent, loginStaff } = useSchoolBus();

  const [activeTab, setActiveTab] = useState<PortalTab>(defaultPortal);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (open) {
      setActiveTab(defaultPortal);
      setErrorMsg("");
      setUsername("");
      setPassword("");
    }
  }, [open, defaultPortal]);

  if (!open) return null;

  const currentConfig = PORTAL_CONFIG[activeTab];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanUser = sanitizeText(username, 80);
    if (!cleanUser || !password.trim()) {
      setErrorMsg("يرجى إدخال اسم المستخدم وكلمة المرور.");
      return;
    }

    // 1. If locked to a specific portal (e.g., directly inside /admin, /parent, or /driver)
    if (lockedPortal) {
      if (activeTab === "parent") {
        const sub = authenticateParent(cleanUser, password);
        if (!sub) {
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
        const staff = loginStaff("admin", cleanUser, password);
        if (!staff) {
          setErrorMsg("اسم المستخدم أو كلمة المرور الخاصة بالإدارة غير صحيحة.");
          return;
        }
        onClose();
        if (redirectOnSuccess) router.push("/admin");
        return;
      }

      if (activeTab === "driver") {
        const drv = loginStaff("driver", cleanUser, password);
        if (!drv) {
          setErrorMsg("بيانات دخول السائق غير صحيحة.");
          return;
        }
        onClose();
        if (redirectOnSuccess) router.push("/driver");
        return;
      }
    }

    // 2. Smart auto-routing when opened from header or general pages:
    // Check selected tab first, then automatically detect parent/admin/driver credentials
    if (activeTab === "parent") {
      const parentSub = authenticateParent(cleanUser, password);
      if (parentSub) {
        onClose();
        router.push("/parent");
        return;
      }
      const adminSession = loginStaff("admin", cleanUser, password);
      if (adminSession) {
        onClose();
        router.push("/admin");
        return;
      }
      const driverSession = loginStaff("driver", cleanUser, password);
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
      const adminSession = loginStaff("admin", cleanUser, password);
      if (adminSession) {
        onClose();
        router.push("/admin");
        return;
      }
      // If a parent accidentally entered their credentials on the Admin tab, route them safely to /parent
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
      const driverSession = loginStaff("driver", cleanUser, password);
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
                {currentConfig.title}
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

          {!lockedPortal && (
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-full border border-slate-200 bg-[#F4F5F7] p-1">
              {(["parent", "admin", "driver"] as PortalTab[]).map((tab) => {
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
              })}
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
              <label className="block text-xs font-bold text-slate-700">
                كلمة المرور
              </label>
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
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1B5DA6] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#111827]"
            >
              <span>دخول إلى {currentConfig.label}</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
