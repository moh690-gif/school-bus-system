"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  Upload,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { AbsenceType } from "@/types/transport";
import { NAJRAN_NEIGHBORHOODS } from "@/data/seedData";
import { compressImageFile } from "@/lib/imageCompression";
import { formatRiyadhDate, formatRiyadhDateTime } from "@/lib/dateTime";
import {
  isValidSaudiPhone,
  normalizeSaudiPhone,
  sanitizePhoneInput,
  sanitizeText,
} from "@/lib/security";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PortalLoginModal } from "@/components/PortalLoginModal";

const LeafletMapPicker = dynamic(
  () => import("@/components/LeafletMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-[#F4F5F7] text-xs text-slate-500">
        جاري تحميل الخريطة...
      </div>
    ),
  }
);

const ABSENCE_LABELS: Record<AbsenceType, string> = {
  none: "حاضر اليوم",
  morning_only: "غياب ذهاب فقط",
  return_only: "غياب عودة فقط",
  full_day: "غياب يوم كامل",
};

type ParentTab = "children" | "finance" | "account";

function ParentPortalInner() {
  const {
    isHydrated,
    subscriptions,
    buses,
    locationRequests,
    installmentRequests,
    parentNotifications,
    settings,
    parentAuth,
    authenticateParent,
    logoutParent,
    reportStudentAbsence,
    updateParentPhones,
    updateParentCredentials,
    submitLocationChangeRequest,
    submitInstallmentRequest,
    markAllParentNotificationsRead,
  } = useSchoolBus();

  const approvedSubs = subscriptions.filter((s) => s.status === "approved");
  const currentSub = parentAuth?.parentId
    ? approvedSubs.find((s) => s.id === parentAuth.parentId) ?? null
    : null;

  const [activeTab, setActiveTab] = useState<ParentTab>("children");
  const [notifOpen, setNotifOpen] = useState(false);

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [quickLoginModalOpen, setQuickLoginModalOpen] = useState(true);

  const [absenceModalStudentId, setAbsenceModalStudentId] = useState<
    string | null
  >(null);
  const [absenceConfirmBanner, setAbsenceConfirmBanner] = useState("");

  // Phones form
  const [phoneSavedMsg, setPhoneSavedMsg] = useState("");
  const [phoneErrorMsg, setPhoneErrorMsg] = useState("");
  const [primaryPhoneInput, setPrimaryPhoneInput] = useState("");
  const [emergencyPhoneInput, setEmergencyPhoneInput] = useState("");

  // Credentials form
  const [credUsername, setCredUsername] = useState("");
  const [credPassword, setCredPassword] = useState("");
  const [credSavedMsg, setCredSavedMsg] = useState("");

  // Location change modal
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [newNeighborhood, setNewNeighborhood] = useState(
    NAJRAN_NEIGHBORHOODS[0]
  );
  const [newLat, setNewLat] = useState(17.532962);
  const [newLng, setNewLng] = useState(44.213658);
  const [newDoorUrl, setNewDoorUrl] = useState("/door-sample.webp");
  const [newDoorInfo, setNewDoorInfo] = useState("");
  const [locReason, setLocReason] = useState("");
  const [locSubmittedMsg, setLocSubmittedMsg] = useState("");
  const [uploadErrorMsg, setUploadErrorMsg] = useState("");

  // New Installment Payment Modal
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentReceiptUrl, setInstallmentReceiptUrl] = useState("");
  const [installmentReceiptInfo, setInstallmentReceiptInfo] = useState("");
  const [installmentNote, setInstallmentNote] = useState("");
  const [installmentSentMsg, setInstallmentSentMsg] = useState("");
  const [ibanCopied, setIbanCopied] = useState(false);

  useEffect(() => {
    if (currentSub) {
      setPrimaryPhoneInput(currentSub.primaryPhone);
      setEmergencyPhoneInput(currentSub.emergencyPhone || "");
      setCredUsername(currentSub.username || currentSub.primaryPhone);
      setCredPassword(currentSub.password || "");
      setNewNeighborhood(currentSub.neighborhood);
      setNewLat(currentSub.lat);
      setNewLng(currentSub.lng);
      setNewDoorUrl(currentSub.doorImageUrl);
      setInstallmentAmount(
        String(Math.max(0, currentSub.totalAmount - currentSub.paidAmount))
      );
    }
  }, [currentSub]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const match = authenticateParent(
      sanitizeText(loginUsername, 80),
      loginPassword
    );
    if (!match) {
      setLoginError(
        "بيانات الدخول غير مطابقة، تأكد من اسم المستخدم وكلمة المرور المعتمدة."
      );
    }
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  // Strict Route Protection Gate
  if (!currentSub) {
    const cleanLookup = normalizeSaudiPhone(lookupPhone);
    const lookupMatches =
      cleanLookup.length >= 6
        ? subscriptions.filter(
            (s) =>
              s.primaryPhone.replace(/\D/g, "").includes(cleanLookup) ||
              s.referenceCode.toLowerCase() === lookupPhone.trim().toLowerCase()
          )
        : [];

    return (
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16 space-y-6">
        <PortalLoginModal
          open={quickLoginModalOpen}
          onClose={() => setQuickLoginModalOpen(false)}
          defaultPortal="parent"
          lockedPortal
          redirectOnSuccess={false}
        />

        {!quickLoginModalOpen ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1B5DA6]">
              <Lock className="h-4 w-4" />
              <span>بوابة محمية للمشتركين فقط</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#111827]">
              تسجيل دخول ولي الأمر
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              أدخل اسم المستخدم (رقم جوالك المسجل أو الاسم المعدّل) وكلمة المرور للدخول لحسابك.
            </p>

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم المستخدم أو رقم الجوال
                </label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="مثال: 0504418821"
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••"
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  required
                />
              </div>

              {loginError && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#D14B1A]"
              >
                <span>تسجيل الدخول</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
              لم تسجل اشتراكك بعد؟{" "}
              <Link
                href="/subscribe"
                className="font-bold text-[#1B5DA6] hover:underline"
              >
                تقديم طلب اشتراك جديد
              </Link>
            </div>
          </div>
        ) : (
          <div className="min-h-[55vh]" />
        )}

        {/* Status & Notifications Check */}
        {!quickLoginModalOpen && (
          <div className="rounded-[24px] border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Bell className="h-4 w-4 text-[#E85D2A]" />
              <span>استعلام عن حالة طلب الاشتراك (قبول / رفض / مراجعة)</span>
            </div>
            <input
              type="text"
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value)}
              placeholder="أدخل رقم الجوال أو رقم المرجع للمتابعة..."
              className="w-full rounded-2xl border border-slate-300 px-3.5 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
            />
            {lookupMatches.map((sub) => {
              const notifs = parentNotifications.filter(
                (n) => n.subscriptionId === sub.id
              );
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#111827]">
                      {sub.referenceCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        sub.status === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : sub.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-[#FFF3EE] text-[#E85D2A]"
                      }`}
                    >
                      {sub.status === "approved"
                        ? "تم القبول"
                        : sub.status === "rejected"
                        ? "مرفوض"
                        : "قيد المراجعة"}
                    </span>
                  </div>
                  {sub.status === "rejected" && sub.rejectionReason && (
                    <p className="text-red-700">السبب: {sub.rejectionReason}</p>
                  )}
                  {notifs[0] && (
                    <p className="text-slate-600">{notifs[0].message}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const myLocationRequests = locationRequests.filter(
    (r) => r.subscriptionId === currentSub.id
  );
  const myInstallments = installmentRequests.filter(
    (r) => r.subscriptionId === currentSub.id
  );
  const myNotifications = parentNotifications.filter(
    (n) => n.subscriptionId === currentSub.id
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const remainingVal = Math.max(0, currentSub.totalAmount - currentSub.paidAmount);

  const handleCloseNotifications = () => {
    setNotifOpen(false);
    if (unreadCount > 0) {
      markAllParentNotificationsRead(currentSub.id);
    }
  };

  const handleQuickAbsence = (
    studentId: string,
    studentName: string,
    type: AbsenceType
  ) => {
    reportStudentAbsence(currentSub.id, studentId, type);
    setAbsenceConfirmBanner(
      type === "none"
        ? `تم تأكيد حضور الطالب (${studentName}) وإبلاغ السائق بالمرور كالمعتاد.`
        : `تم تسجيل "${ABSENCE_LABELS[type]}" للطالب (${studentName}) وإشعار السائق فوراً ✓`
    );
    setTimeout(() => setAbsenceConfirmBanner(""), 5000);
  };

  const handleSavePhones = (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneErrorMsg("");
    setPhoneSavedMsg("");
    if (!isValidSaudiPhone(primaryPhoneInput)) {
      setPhoneErrorMsg("يرجى إدخال رقم جوال أساسي سعودي صحيح يبدأ بـ 05.");
      return;
    }
    if (emergencyPhoneInput.trim() && !isValidSaudiPhone(emergencyPhoneInput)) {
      setPhoneErrorMsg("رقم جوال الطوارئ غير صحيح (أو اتركه فارغاً).");
      return;
    }
    updateParentPhones(
      currentSub.id,
      normalizeSaudiPhone(primaryPhoneInput),
      emergencyPhoneInput.trim() ? normalizeSaudiPhone(emergencyPhoneInput) : ""
    );
    setPhoneSavedMsg("تم تحديث أرقام التواصل وحفظها بنجاح.");
    setTimeout(() => setPhoneSavedMsg(""), 3000);
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sanitizeText(credUsername, 60) || !credPassword.trim()) return;
    updateParentCredentials(
      currentSub.id,
      sanitizeText(credUsername, 60),
      credPassword.trim()
    );
    setCredSavedMsg("تم تحديث اسم المستخدم وكلمة المرور بنجاح.");
    setTimeout(() => setCredSavedMsg(""), 3200);
  };

  const handleLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLocationChangeRequest({
      subscriptionId: currentSub.id,
      newNeighborhood,
      newLat,
      newLng,
      newDoorImageUrl: newDoorUrl,
      reason: sanitizeText(locReason, 180) || "تحديث عنوان السكن",
    });
    setLocModalOpen(false);
    setLocReason("");
    setLocSubmittedMsg(
      "تم إرسال طلب تغيير موقع المنزل وصورة الباب للإدارة للمراجعة والاعتماد."
    );
    setTimeout(() => setLocSubmittedMsg(""), 5000);
  };

  const handleCompressedUpload = async (
    file: File,
    cb: (url: string, info: string) => void
  ) => {
    setUploadErrorMsg("");
    try {
      const res = await compressImageFile(file, {
        maxDimension: 1000,
        quality: 0.7,
        maxBytes: 200 * 1024,
      });
      const kb = Math.max(1, Math.round(res.compressedBytes / 1024));
      cb(res.dataUrl, `${file.name} (${kb} KB)`);
    } catch (err) {
      setUploadErrorMsg(
        err instanceof Error ? err.message : "تعذر ضغط الصورة المرفوعة."
      );
    }
  };

  const handleInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(installmentAmount);
    if (!amt || amt <= 0) return;
    submitInstallmentRequest({
      subscriptionId: currentSub.id,
      amount: amt,
      receiptImageUrl: installmentReceiptUrl || "/door-sample.webp",
      note: sanitizeText(installmentNote, 180),
    });
    setPayModalOpen(false);
    setInstallmentNote("");
    setInstallmentReceiptUrl("");
    setInstallmentReceiptInfo("");
    setInstallmentSentMsg(
      "تم إرسال إيصال القسط الجديد للمحاسبة وسيتم إشعارك فور اعتماده."
    );
    setTimeout(() => setInstallmentSentMsg(""), 5000);
  };

  const absenceTargetStudent = currentSub.students.find(
    (s) => s.id === absenceModalStudentId
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6">
      {/* Clean Top Header with Circular Bell Icon + Logout */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#1B5DA6]">
            بوابة ولي الأمر — CDS
          </span>
          <h1 className="mt-2 text-xl font-extrabold text-[#111827] sm:text-2xl">
            أهلاً بك، {currentSub.parentName}
          </h1>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {currentSub.referenceCode} • {currentSub.neighborhood}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Circular Notifications Bell Icon Button */}
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="الإشعارات"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#111827] shadow-xs transition-colors hover:border-[#1B5DA6] hover:text-[#1B5DA6]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E85D2A] px-1 text-[10px] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={logoutParent}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">تسجيل الخروج</span>
          </button>
        </div>
      </div>

      {/* Clean 3-Tab Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-xs">
        {(
          [
            { id: "children", label: "الأبناء والغياب" },
            { id: "finance", label: "المالية والأقساط" },
            { id: "account", label: "الحساب والموقع" },
          ] as Array<{ id: ParentTab; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative rounded-full px-2 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                active ? "text-white" : "text-slate-600 hover:text-[#111827]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="parent-portal-tab"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#1B5DA6]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Focused Tab Content */}
      <AnimatePresence mode="wait">
        {/* TAB 1: Children & 1-Click Daily Absence */}
        {activeTab === "children" && (
          <motion.div
            key="tab-children"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#111827]">
                الأبناء المشمولون في النقل ({currentSub.students.length})
              </h2>
              <span className="text-xs text-slate-500">
                يصل إشعار الغياب أو التراجع عنه مباشرة لشاشة السائق
              </span>
            </div>

            {absenceConfirmBanner && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{absenceConfirmBanner}</span>
              </div>
            )}

            {currentSub.students.map((stu) => {
              const assignedBus = buses.find((b) => b.id === stu.busId);
              const isAbsent = stu.dailyAbsence !== "none";

              return (
                <div
                  key={stu.id}
                  className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-[#111827]">
                          {stu.fullName}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isAbsent
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {ABSENCE_LABELS[stu.dailyAbsence]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {stu.grade} — شعبة {stu.section}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isAbsent ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickAbsence(stu.id, stu.fullName, "full_day")
                            }
                            className="rounded-full bg-[#E85D2A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#D14B1A]"
                          >
                            إبلاغ عن غياب اليوم
                          </button>
                          <button
                            type="button"
                            onClick={() => setAbsenceModalStudentId(stu.id)}
                            className="rounded-full border border-slate-300 bg-[#F4F5F7] px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-[#1B5DA6]"
                          >
                            تحديد (ذهاب / عودة)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickAbsence(stu.id, stu.fullName, "none")
                            }
                            className="rounded-full bg-[#1B5DA6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#111827]"
                          >
                            إلغاء الغياب (حاضر)
                          </button>
                          <button
                            type="button"
                            onClick={() => setAbsenceModalStudentId(stu.id)}
                            className="rounded-full border border-slate-300 bg-[#F4F5F7] px-4 py-2.5 text-xs font-semibold text-[#111827] hover:border-[#1B5DA6]"
                          >
                            تعديل النوع
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
                      <span className="text-slate-500">الحافلة المخصصة</span>
                      <p className="mt-1 text-sm font-bold text-[#111827]">
                        {assignedBus ? assignedBus.busNumber : "قيد التوزيع"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
                      <span className="text-slate-500">السائق المعتمد</span>
                      <p className="mt-1 text-sm font-bold text-[#111827]">
                        {assignedBus ? assignedBus.driverName : "—"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
                      <div>
                        <span className="text-slate-500">جوال السائق</span>
                        <p
                          className="mt-1 text-sm font-bold text-[#1B5DA6] tabular-nums"
                          dir="ltr"
                        >
                          {assignedBus ? assignedBus.driverPhone : "—"}
                        </p>
                      </div>
                      {assignedBus && (
                        <a
                          href={`tel:${assignedBus.driverPhone}`}
                          className="rounded-full border border-[#1B5DA6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
                        >
                          اتصال
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* TAB 2: Finance & Installments */}
        {activeTab === "finance" && (
          <motion.div
            key="tab-finance"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F4F5F7] px-6 py-4">
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">
                    الكشف المالي للاشتراك
                  </h2>
                  <p className="text-[11px] font-semibold text-[#1B5DA6] tabular-nums">
                    خصم الأشقاء المطبّق:{" "}
                    {currentSub.siblingDiscountAmount.toLocaleString("en-US")} ر.س
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPayModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#E85D2A] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D14B1A]"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>دفع قسط جديد / رفع إيصال</span>
                </button>
              </div>

              <div className="grid grid-cols-2 divide-y divide-slate-200 md:grid-cols-4 md:divide-y-0 md:divide-x md:divide-x-reverse">
                <div className="p-5">
                  <p className="text-xs text-slate-500">إجمالي العقد</p>
                  <p className="mt-1.5 text-xl font-bold text-[#111827] tabular-nums">
                    {currentSub.totalAmount.toLocaleString("en-US")} ر.س
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">المدفوع</p>
                  <p className="mt-1.5 text-xl font-bold text-[#1B5DA6] tabular-nums">
                    {currentSub.paidAmount.toLocaleString("en-US")} ر.س
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">المتبقي</p>
                  <p className="mt-1.5 text-xl font-bold text-[#E85D2A] tabular-nums">
                    {remainingVal.toLocaleString("en-US")} ر.س
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">موعد القسط القادم</p>
                  <p className="mt-1.5 text-base font-bold text-[#111827] tabular-nums">
                    {currentSub.nextInstallmentDate}
                  </p>
                </div>
              </div>

              {installmentSentMsg && (
                <p className="border-t border-emerald-200 bg-emerald-50 px-6 py-3 text-xs font-bold text-emerald-700">
                  {installmentSentMsg}
                </p>
              )}
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-xs">
              <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
                سجل الدفعات والحوالات المعتمدة والمعلقة
              </h3>
              {currentSub.paymentHistory.length === 0 &&
              myInstallments.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  لا توجد دفعات مسجلة حتى الآن.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {myInstallments
                    .filter((i) => i.status === "pending")
                    .map((inst) => (
                      <div
                        key={inst.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3"
                      >
                        <span className="font-semibold text-[#E85D2A]">
                          قسط مرسل قيد مراجعة المحاسبة: {inst.amount} ر.س (
                          {inst.note})
                        </span>
                        <span className="rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[10px] font-bold text-[#E85D2A]">
                          بانتظار المطابقة
                        </span>
                      </div>
                    ))}
                  {currentSub.paymentHistory.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <span className="text-slate-700">
                        <strong className="text-[#1B5DA6] tabular-nums">
                          {pay.amount.toLocaleString("en-US")} ر.س
                        </strong>{" "}
                        — {pay.note}
                      </span>
                      <span className="font-semibold text-slate-500 tabular-nums">
                        تاريخ السداد: {formatRiyadhDate(pay.date)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 3: Account Credentials, Phones, Location & Direct Support */}
        {activeTab === "account" && (
          <motion.div
            key="tab-account"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
          >
            {/* Change Username & Password */}
            <form
              onSubmit={handleSaveCredentials}
              className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3.5 shadow-xs"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <KeyRound className="h-4 w-4 text-[#E85D2A]" />
                <h3 className="text-sm font-bold text-[#111827]">
                  تغيير اسم المستخدم وكلمة المرور
                </h3>
              </div>
              <div>
                <label className="block text-xs text-slate-600">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  required
                  value={credUsername}
                  onChange={(e) => setCredUsername(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600">
                  كلمة المرور الجديدة
                </label>
                <input
                  type="text"
                  required
                  value={credPassword}
                  onChange={(e) => setCredPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              {credSavedMsg && (
                <p className="text-xs font-semibold text-emerald-700">
                  {credSavedMsg}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-full bg-[#111827] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
              >
                حفظ بيانات الدخول الجديدة
              </button>
            </form>

            {/* Edit Phone Numbers */}
            <form
              onSubmit={handleSavePhones}
              className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3.5 shadow-xs"
            >
              <h3 className="border-b border-slate-200 pb-2.5 text-sm font-bold text-[#111827]">
                تحديث أرقام الجوال
              </h3>
              <div>
                <label className="block text-xs text-slate-600">
                  الجوال الأساسي
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={primaryPhoneInput}
                  onChange={(e) =>
                    setPrimaryPhoneInput(sanitizePhoneInput(e.target.value))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600">
                  جوال الطوارئ (اختياري)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={emergencyPhoneInput}
                  onChange={(e) =>
                    setEmergencyPhoneInput(sanitizePhoneInput(e.target.value))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              {phoneErrorMsg && (
                <p className="text-xs font-semibold text-red-700">
                  {phoneErrorMsg}
                </p>
              )}
              {phoneSavedMsg && (
                <p className="text-xs font-semibold text-[#1B5DA6]">
                  {phoneSavedMsg}
                </p>
              )}
              <button
                type="submit"
                className="w-full rounded-full bg-[#1B5DA6] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#111827]"
              >
                حفظ أرقام التواصل
              </button>
            </form>

            {/* Home Location & Door Photo */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3.5 shadow-xs">
              <h3 className="border-b border-slate-200 pb-2.5 text-sm font-bold text-[#111827]">
                موقع المنزل وصورة الباب المعتمد
              </h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <img
                  src={currentSub.doorImageUrl}
                  alt="باب المنزل المعتمد"
                  className="h-36 w-full object-cover"
                />
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                {currentSub.neighborhood} •{" "}
                <span dir="ltr">
                  {currentSub.lat.toFixed(4)}, {currentSub.lng.toFixed(4)}
                </span>
              </p>
              {locSubmittedMsg && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-700">
                  {locSubmittedMsg}
                </p>
              )}
              {myLocationRequests.some((r) => r.status === "pending") && (
                <p className="rounded-xl bg-[#FFF3EE] px-3 py-2 text-xs font-semibold text-[#E85D2A]">
                  يوجد طلب تغيير موقع قيد مراجعة الإدارة
                </p>
              )}
              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="w-full rounded-full border border-[#1B5DA6] bg-[#F4F5F7] px-4 py-2.5 text-xs font-semibold text-[#1B5DA6] transition-colors hover:bg-[#1B5DA6] hover:text-white"
              >
                طلب تغيير موقع المنزل وصورة الباب
              </button>
            </div>

            {/* Direct Admin Contact */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="border-b border-slate-200 pb-2.5 text-sm font-bold text-[#111827]">
                  التواصل المباشر مع الإدارة والمحاسبة
                </h3>
                <a
                  href={`tel:${settings.fleetSupervisorPhone}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F4F5F7] px-4 py-3 text-xs font-semibold text-[#111827] hover:border-[#1B5DA6]"
                >
                  <span>رقم الإدارة</span>
                  <span className="flex items-center gap-1.5 tabular-nums" dir="ltr">
                    <Phone className="h-3.5 w-3.5 text-[#1B5DA6]" />
                    {settings.fleetSupervisorPhone}
                  </span>
                </a>
                <a
                  href={`tel:${settings.accountingPhone}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F4F5F7] px-4 py-3 text-xs font-semibold text-[#111827] hover:border-[#1B5DA6]"
                >
                  <span>رقم المحاسب</span>
                  <span className="flex items-center gap-1.5 tabular-nums" dir="ltr">
                    <Phone className="h-3.5 w-3.5 text-[#1B5DA6]" />
                    {settings.accountingPhone}
                  </span>
                </a>
              </div>
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E85D2A] px-4 py-3 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>محادثة واتساب مباشرة</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notifications Modal */}
      <AnimatePresence>
        {notifOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseNotifications}
              className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#E85D2A]" />
                  <h3 className="text-base font-bold text-[#111827]">
                    الإشعارات والرسائل
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCloseNotifications}
                  className="rounded-full border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                  aria-label="إغلاق الإشعارات"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 max-h-80 overflow-y-auto divide-y divide-slate-100">
                {myNotifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    لا توجد إشعارات حالياً.
                  </p>
                ) : (
                  myNotifications.map((n) => (
                    <div key={n.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[#111827]">{n.title}</p>
                        {!n.read && (
                          <span className="h-2 w-2 rounded-full bg-[#E85D2A]" />
                        )}
                      </div>
                      <p className="leading-relaxed text-slate-600">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-slate-400 tabular-nums">
                        {formatRiyadhDateTime(n.createdAt)} (بتوقيت السعودية)
                      </p>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseNotifications}
                className="mt-4 w-full rounded-full bg-[#111827] py-2.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
              >
                إغلاق
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pay New Installment Modal */}
      {payModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setPayModalOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <form
            onSubmit={handleInstallmentSubmit}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  دفع قسط جديد ورفع الإيصال
                </h3>
                <p className="text-xs text-slate-500">
                  يصل الإيصال مضغوطاً ومطابقاً لقسم المحاسبة لتحديث رصيدك
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
              <div>
                <p className="text-[11px] text-slate-500">
                  {settings.bankName} — {settings.accountHolder}
                </p>
                <p
                  dir="ltr"
                  className="mt-0.5 text-xs font-bold text-[#111827] tabular-nums"
                >
                  {settings.iban}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(settings.iban);
                  setIbanCopied(true);
                  setTimeout(() => setIbanCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-[#111827]"
              >
                {ibanCopied ? (
                  <>
                    <Check className="h-3 w-3 text-[#1B5DA6]" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-[#1B5DA6]" />
                    <span>نسخ الآيبان</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  مبلغ القسط المحوّل (ر.س)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={installmentAmount}
                  onChange={(e) => setInstallmentAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  ملاحظة التحويل (اختياري)
                </label>
                <input
                  type="text"
                  value={installmentNote}
                  onChange={(e) => setInstallmentNote(e.target.value)}
                  placeholder="مثال: قسط شهر ديسمبر"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#111827]">
                <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                <span>{installmentReceiptInfo || "إرفاق صورة الإيصال"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      handleCompressedUpload(f, (url, info) => {
                        setInstallmentReceiptUrl(url);
                        setInstallmentReceiptInfo(info);
                      });
                    }
                  }}
                />
              </label>
              {installmentReceiptUrl && (
                <img
                  src={installmentReceiptUrl}
                  alt="معاينة الإيصال"
                  className="h-14 w-20 rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>

            {uploadErrorMsg && (
              <p className="text-xs font-semibold text-red-700">
                {uploadErrorMsg}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                إرسال الإيصال للمحاسبة
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Detailed Absence Modal */}
      {absenceTargetStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setAbsenceModalStudentId(null)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  تحديد نوع الغياب اليوم
                </h3>
                <p className="text-xs text-slate-500">
                  {absenceTargetStudent.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbsenceModalStudentId(null)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200">
              {(
                [
                  {
                    type: "morning_only",
                    title: "غياب ذهاب فقط (الرحلة الصباحية)",
                    desc: "لن يمر الباص صباحاً وسيعود الطالب مع الباص ظهراً.",
                  },
                  {
                    type: "return_only",
                    title: "غياب عودة فقط (رحلة الانصراف)",
                    desc: "سيستلم ولي الأمر الطالب من المدرسة عند الانصراف.",
                  },
                  {
                    type: "full_day",
                    title: "غياب يوم كامل (ذهاباً وعودة)",
                    desc: "تنبيه فوري للسائق بعدم المرور في الفترتين.",
                  },
                  {
                    type: "none",
                    title: "إلغاء الغياب (الطالب حاضر اليوم)",
                    desc: "تحديث فوري لشاشة السائق بعودة الطالب للدوام اليوم.",
                  },
                ] as Array<{ type: AbsenceType; title: string; desc: string }>
              ).map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => {
                    handleQuickAbsence(
                      absenceTargetStudent.id,
                      absenceTargetStudent.fullName,
                      opt.type
                    );
                    setAbsenceModalStudentId(null);
                  }}
                  className="flex w-full items-center justify-between p-4 text-right hover:bg-[#F4F5F7]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#111827]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{opt.desc}</p>
                  </div>
                  {absenceTargetStudent.dailyAbsence === opt.type && (
                    <Check className="h-4 w-4 shrink-0 text-[#1B5DA6]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Location Change Modal */}
      {locModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setLocModalOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <form
            onSubmit={handleLocationSubmit}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-[#111827]">
                طلب تغيير موقع المنزل وصورة الباب
              </h3>
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  الحي الجديد
                </label>
                <select
                  value={newNeighborhood}
                  onChange={(e) => setNewNeighborhood(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                >
                  {NAJRAN_NEIGHBORHOODS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  سبب التعديل وملاحظات السائق
                </label>
                <input
                  type="text"
                  required
                  value={locReason}
                  onChange={(e) => setLocReason(e.target.value)}
                  placeholder="مثال: انتقال لسكن جديد"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
            </div>

            <LeafletMapPicker
              lat={newLat}
              lng={newLng}
              heightClass="h-60"
              onChange={(la, ln) => {
                setNewLat(la);
                setNewLng(ln);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F4F5F7] p-3.5">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#111827]">
                <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                <span>{newDoorInfo || "رفع صورة الباب الجديد"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleCompressedUpload(file, (url, info) => {
                        setNewDoorUrl(url);
                        setNewDoorInfo(info);
                      });
                    }
                  }}
                />
              </label>
              <img
                src={newDoorUrl}
                alt="معاينة الباب الجديد"
                className="h-16 w-24 rounded-lg border border-slate-200 object-cover"
              />
            </div>

            {uploadErrorMsg && (
              <p className="text-xs font-semibold text-red-700">
                {uploadErrorMsg}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setLocModalOpen(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#D14B1A]"
              >
                إرسال الطلب للإدارة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ParentPortalPage() {
  return (
    <ErrorBoundary fallbackTitle="تعذر عرض بوابة ولي الأمر مؤقتاً">
      <ParentPortalInner />
    </ErrorBoundary>
  );
}
