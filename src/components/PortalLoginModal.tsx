"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Lock, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { sanitizeText } from "@/lib/security";

export type PortalTab = "parent" | "admin" | "driver";

interface PortalLoginModalProps {
  open: boolean;
  onClose?: () => void;
  defaultPortal?: PortalTab;
  lockedPortal?: boolean;
  redirectOnSuccess?: boolean;
}

export function PortalLoginModal({
  open,
  onClose,
  defaultPortal = "parent",
  lockedPortal = false,
  redirectOnSuccess = true,
}: PortalLoginModalProps) {
  const router = useRouter();
  const { authenticateParent, loginStaff } = useSchoolBus();

  const [selectedPortal, setSelectedPortal] = useState<PortalTab>(defaultPortal);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setSelectedPortal(defaultPortal);
    setErrorMsg("");
  }, [defaultPortal, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const safeUser = sanitizeText(username, 80);

    if (selectedPortal === "parent") {
      const matched = authenticateParent(safeUser, password);
      if (!matched) {
        setErrorMsg("اسم المستخدم أو كلمة المرور غير صحيحة لولي الأمر.");
        return;
      }
      onClose?.();
      if (redirectOnSuccess) router.push("/parent");
      return;
    }

    if (selectedPortal === "admin") {
      const session = loginStaff("admin", safeUser, password);
      if (!session) {
        setErrorMsg("بيانات الدخول غير صحيحة للإدارة أو المحاسبة.");
        return;
      }
      onClose?.();
      if (redirectOnSuccess) router.push("/admin");
      return;
    }

    if (selectedPortal === "driver") {
      const session = loginStaff("driver", safeUser, password);
      if (!session) {
        setErrorMsg("بيانات الدخول غير صحيحة لحساب السائق.");
        return;
      }
      onClose?.();
      if (redirectOnSuccess) router.push("/driver");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onClose?.()}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-bold text-[#1B5DA6]">
                  <Lock className="h-3 w-3" />
                  <span>بوابة الدخول المحمية — CDS</span>
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-[#111827]">
                  تسجيل الدخول بالاسم وكلمة المرور
                </h2>
              </div>
              {onClose && !lockedPortal && (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-100"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {!lockedPortal && (
              <div className="mt-5 grid grid-cols-3 gap-1 rounded-full border border-slate-200 bg-[#F4F5F7] p-1">
                {(
                  [
                    { id: "parent", label: "ولي الأمر" },
                    { id: "admin", label: "الإدارة والمحاسبة" },
                    { id: "driver", label: "السائق الميداني" },
                  ] as const
                ).map((tab) => {
                  const active = selectedPortal === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSelectedPortal(tab.id);
                        setErrorMsg("");
                        setUsername("");
                        setPassword("");
                      }}
                      className={`relative rounded-full px-2 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                        active ? "text-white" : "text-slate-600 hover:text-[#111827]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="portal-tab-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-[#1B5DA6]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-slate-500">
                {selectedPortal === "parent"
                  ? "أدخل اسم المستخدم وكلمة المرور الخاصة بولي الأمر المرسلة بعد اعتماد الاشتراك."
                  : selectedPortal === "admin"
                  ? "الدخول مخصص للمدير العام أو المحاسب المالي فقط باستخدام اسم المستخدم وكلمة المرور."
                  : "الدخول مخصص لسائقي الحافلات المعتمدين لعرض قائمة طلاب اليوم."}
              </p>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  {selectedPortal === "driver"
                    ? "اسم المستخدم أو رقم الجوال"
                    : "اسم المستخدم"}
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  placeholder="أدخل اسم المستخدم"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  placeholder="••••••"
                  required
                />
              </div>

              {errorMsg && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#D14B1A]"
              >
                <span>
                  {selectedPortal === "parent"
                    ? "تسجيل الدخول لبوابة ولي الأمر"
                    : selectedPortal === "admin"
                    ? "دخول لوحة الإدارة والمحاسبة"
                    : "دخول لواجهة السائق"}
                </span>
                <ArrowLeft className="h-4 w-4" />
              </button>

              {selectedPortal === "parent" && (
                <div className="border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
                  غير مشترك بعد؟{" "}
                  <Link
                    href="/subscribe"
                    onClick={() => onClose?.()}
                    className="font-bold text-[#1B5DA6] hover:underline"
                  >
                    سجّل طلب اشتراك جديد
                  </Link>
                </div>
              )}

              {lockedPortal && (
                <div className="text-center">
                  <Link
                    href="/"
                    className="text-xs font-semibold text-slate-500 hover:text-[#1B5DA6]"
                  >
                    العودة للصفحة الرئيسية
                  </Link>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
