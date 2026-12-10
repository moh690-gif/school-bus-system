"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Building2,
  Check,
  Copy,
  Edit3,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  PhoneCall,
  Receipt,
  ShieldCheck,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { NAJRAN_NEIGHBORHOODS } from "@/data/seedData";
import { AbsenceType, Subscription } from "@/types/transport";
import { compressImageFile } from "@/lib/imageCompression";
import {
  formatRiyadhTime,
  getNext27thRiyadhISO,
  getRiyadhDateISO,
  getRiyadhFutureDateISO,
} from "@/lib/dateTime";
import {
  isValidSaudiPhone,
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
      <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-500">
        جاري تحميل الخريطة...
      </div>
    ),
  }
);

type ParentTab =
  | "children_absence"
  | "financials"
  | "location_change"
  | "notifications";

type AbsenceTargetDay = "today" | "tomorrow";

function toIntlPhone(raw?: string): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("05") && digits.length === 10) {
    return `966${digits.slice(1)}`;
  }
  return digits;
}

function isEveningInRiyadh(): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh",
      hour: "2-digit",
      hour12: false,
    }).format(new Date());
    return Number(hourStr) >= 18;
  } catch {
    return new Date().getHours() >= 18;
  }
}

function ParentPortalInner() {
  const {
    isHydrated,
    parentAuth,
    logoutParent,
    subscriptions,
    packages,
    buses,
    bankAccounts,
    settings,
    locationRequests,
    installmentRequests,
    parentNotifications,
    markNotificationRead,
    markAllParentNotificationsRead,
    reportStudentAbsence,
    updateParentPhones,
    updateParentCredentials,
    submitLocationChangeRequest,
    submitInstallmentRequest,
  } = useSchoolBus();

  const [quickLoginOpen, setQuickLoginOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<ParentTab>("children_absence");
  const [absenceTargetDay, setAbsenceTargetDay] = useState<AbsenceTargetDay>(
    () => (isEveningInRiyadh() ? "tomorrow" : "today")
  );
  const [absenceFeedback, setAbsenceFeedback] = useState("");

  // Parent Account & Security Edit State
  const [editingPhones, setEditingPhones] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [emergencyInput, setEmergencyInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [phoneSavedNote, setPhoneSavedNote] = useState("");

  const [credModalOpen, setCredModalOpen] = useState(false);
  const [parentUserDraft, setParentUserDraft] = useState("");
  const [parentPassDraft, setParentPassDraft] = useState("");
  const [parentCredNote, setParentCredNote] = useState("");

  // Location change request form state
  const [newNeighborhood, setNewNeighborhood] = useState(NAJRAN_NEIGHBORHOODS[0]);
  const [newLat, setNewLat] = useState(17.532962);
  const [newLng, setNewLng] = useState(44.213658);
  const [newDoorImageUrl, setNewDoorImageUrl] = useState("/door-sample.webp");
  const [newDoorInfo, setNewDoorInfo] = useState("");
  const [doorUploading, setDoorUploading] = useState(false);
  const [locationReason, setLocationReason] = useState("");
  const [locationFeedback, setLocationFeedback] = useState("");

  // Active Banks & Installment payment receipt form state
  const activeBanks = useMemo(
    () => (bankAccounts ?? []).filter((b) => b.active !== false),
    [bankAccounts]
  );

  const [selectedBankId, setSelectedBankId] = useState<string>("");
  const [copiedIbanId, setCopiedIbanId] = useState<string>("");
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [installmentReceiptUrl, setInstallmentReceiptUrl] = useState("");
  const [installmentReceiptInfo, setInstallmentReceiptInfo] = useState("");
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [installmentNote, setInstallmentNote] = useState("");
  const [installmentFeedback, setInstallmentFeedback] = useState("");
  const [installmentError, setInstallmentError] = useState("");

  const activeSubscription: Subscription | undefined = useMemo(() => {
    if (!parentAuth?.parentId) return undefined;
    return subscriptions.find(
      (s) => s.id === parentAuth.parentId && s.status === "approved"
    );
  }, [subscriptions, parentAuth]);

  useEffect(() => {
    if (activeSubscription) {
      setPhoneInput(activeSubscription.primaryPhone);
      setEmergencyInput(activeSubscription.emergencyPhone || "");
      setParentUserDraft(
        activeSubscription.username || activeSubscription.primaryPhone
      );
      setParentPassDraft(activeSubscription.password || "1234");
      setNewNeighborhood(activeSubscription.neighborhood);
      setNewLat(activeSubscription.lat);
      setNewLng(activeSubscription.lng);
      setNewDoorImageUrl(activeSubscription.doorImageUrl || "/door-sample.webp");
    }
  }, [activeSubscription]);

  useEffect(() => {
    if (activeBanks.length > 0 && !selectedBankId) {
      const preferred =
        (activeSubscription?.selectedBankId &&
          activeBanks.find((b) => b.id === activeSubscription.selectedBankId)?.id) ||
        activeBanks[0].id;
      setSelectedBankId(preferred);
    }
  }, [activeBanks, activeSubscription?.selectedBankId, selectedBankId]);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  // Strict Route Protection for Parent Portal only
  if (!parentAuth || !activeSubscription) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
        <PortalLoginModal
          open={quickLoginOpen}
          onClose={() => setQuickLoginOpen(false)}
          defaultPortal="parent"
          lockedPortal
          redirectOnSuccess={false}
        />

        <div className="rounded-[28px] border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1B5DA6]">
            <Lock className="h-4 w-4" />
            <span>بوابة ولي الأمر المحمية — CDS</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
            تسجيل دخول ولي الأمر
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            للاطلاع على بيانات الأبناء والحافلة وإبلاغ الغياب الفوري ومتابعة الأقساط وتحديث الموقع، يرجى تسجيل الدخول برقم الجوال المسجل وكلمة المرور المرسلة إليك عبر الواتساب بعد اعتماد الطلب.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setQuickLoginOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#1B5DA6] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#111827]"
            >
              <span>فتح نافذة دخول ولي الأمر</span>
              <ArrowLeft className="h-4 w-4" />
            </button>

            <Link
              href="/subscribe"
              className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC]"
            >
              تقديم طلب اشتراك جديد
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const pkg = packages.find((p) => p.id === activeSubscription.packageId);
  const myNotifications = parentNotifications.filter(
    (n) => n.subscriptionId === activeSubscription.id
  );
  const myLocationRequests = (locationRequests ?? []).filter(
    (r) => r.subscriptionId === activeSubscription.id
  );
  const myInstallmentRequests = (installmentRequests ?? []).filter(
    (r) => r.subscriptionId === activeSubscription.id
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;
  const remainingAmt = Math.max(
    0,
    activeSubscription.totalAmount - activeSubscription.paidAmount
  );
  const next27thDate = getNext27thRiyadhISO();
  const todayISO = getRiyadhDateISO();
  const tomorrowISO = getRiyadhFutureDateISO(1);
  const targetAbsenceDate =
    absenceTargetDay === "tomorrow" ? tomorrowISO : todayISO;
  const chosenBank =
    activeBanks.find((b) => b.id === selectedBankId) ?? activeBanks[0];

  const adminWhatsappRaw = settings.whatsappNumber || "";
  const adminWhatsappIntl = toIntlPhone(adminWhatsappRaw);
  const adminCallRaw = settings.whatsappNumber || "";

  const handleCopyText = async (idKey: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIbanId(idKey);
      setTimeout(() => setCopiedIbanId(""), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSavePhones = (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError("");
    setPhoneSavedNote("");
    if (!isValidSaudiPhone(phoneInput)) {
      setPhoneError("يرجى إدخال رقم جوال أساسي صحيح (10 أرقام تبدأ بـ 05).");
      return;
    }
    if (emergencyInput.trim() && !isValidSaudiPhone(emergencyInput)) {
      setPhoneError("رقم جوال الطوارئ غير صحيح.");
      return;
    }
    updateParentPhones(activeSubscription.id, phoneInput, emergencyInput);
    setEditingPhones(false);
    setPhoneSavedNote("تم تحديث أرقام التواصل بنجاح.");
    setTimeout(() => setPhoneSavedNote(""), 3000);
  };

  const handleDoorUpload = async (file: File) => {
    setDoorUploading(true);
    try {
      const res = await compressImageFile(file);
      setNewDoorImageUrl(res.dataUrl);
      setNewDoorInfo(
        `${file.name} (${Math.max(1, Math.round(res.compressedBytes / 1024))} KB)`
      );
    } finally {
      setDoorUploading(false);
    }
  };

  const handleReceiptUpload = async (file: File) => {
    setInstallmentError("");
    setReceiptUploading(true);
    try {
      const res = await compressImageFile(file);
      setInstallmentReceiptUrl(res.dataUrl);
      setInstallmentReceiptInfo(
        `${file.name} (${Math.max(1, Math.round(res.compressedBytes / 1024))} KB)`
      );
    } catch (err) {
      setInstallmentError(
        err instanceof Error ? err.message : "تعذر رفع صورة الإيصال."
      );
    } finally {
      setReceiptUploading(false);
    }
  };

  const handleLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (doorUploading) return;
    submitLocationChangeRequest({
      subscriptionId: activeSubscription.id,
      newNeighborhood,
      newLat,
      newLng,
      newDoorImageUrl,
      reason: sanitizeText(locationReason, 200) || "تحديث عنوان السكن",
    });
    setLocationReason("");
    setLocationFeedback(
      `تم إرسال طلب تبديل الحي من (${activeSubscription.neighborhood}) إلى (${newNeighborhood}) إلى الإدارة للمراجعة.`
    );
    setTimeout(() => setLocationFeedback(""), 4500);
  };

  const handleInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInstallmentError("");
    setInstallmentFeedback("");

    const amt = Number(installmentAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setInstallmentError("يرجى إدخال مبلغ قسط صحيح أكبر من صفر.");
      return;
    }
    if (!installmentReceiptUrl) {
      setInstallmentError("يرجى إرفاق صورة إيصال التحويل البنكي.");
      return;
    }

    const exactDate = getRiyadhDateISO();
    const exactTime = formatRiyadhTime();
    const bankLabel = chosenBank?.bankName || settings.bankName;
    const userNote = sanitizeText(installmentNote, 120);

    submitInstallmentRequest({
      subscriptionId: activeSubscription.id,
      amount: amt,
      receiptImageUrl: installmentReceiptUrl,
      note: userNote
        ? `بنك: ${bankLabel} — ${userNote} (${exactDate} | ${exactTime})`
        : `سداد قسط — بنك: ${bankLabel} (${exactDate} | ${exactTime})`,
    });

    setInstallmentAmount("");
    setInstallmentReceiptUrl("");
    setInstallmentReceiptInfo("");
    setInstallmentNote("");
    setInstallmentFeedback(
      `تم إرسال إيصال القسط (${bankLabel}) بتاريخ ${exactDate} الساعة ${exactTime} وسيُحدّث رصيدك فور المطابقة.`
    );
    setTimeout(() => setInstallmentFeedback(""), 5000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-bold text-[#1B5DA6]">
            بوابة ولي الأمر — {activeSubscription.referenceCode}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#0A192F] sm:text-3xl">
            مرحباً أ. {activeSubscription.parentName}
          </h1>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {pkg?.name} • الحي الحالي: <strong>{activeSubscription.neighborhood}</strong> • جوال:{" "}
            {activeSubscription.primaryPhone}
            {activeSubscription.emergencyPhone
              ? ` • طوارئ: ${activeSubscription.emergencyPhone}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {adminWhatsappIntl && (
            <a
              href={`https://wa.me/${adminWhatsappIntl}?text=${encodeURIComponent(
                `السلام عليكم، معكم ولي الأمر ${activeSubscription.parentName} (رقم الاشتراك: ${activeSubscription.referenceCode})`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>تواصل مع الإدارة (واتساب)</span>
            </a>
          )}

          {adminCallRaw && (
            <a
              href={`tel:${adminCallRaw}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#1B5DA6]" />
              <span>اتصال بالإدارة</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setEditingPhones((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#1B5DA6]" />
            <span>تعديل الجوال</span>
          </button>

          <button
            type="button"
            onClick={() => setCredModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#E85D2A]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#E85D2A]" />
            <span>بيانات الدخول</span>
          </button>

          <button
            type="button"
            onClick={logoutParent}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {phoneSavedNote && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
          {phoneSavedNote}
        </div>
      )}

      {editingPhones && (
        <form
          onSubmit={handleSavePhones}
          className="rounded-2xl border border-[#1B5DA6] bg-white p-5 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-bold text-[#0A192F]">
            تحديث أرقام التواصل الخاصة بولي الأمر
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                رقم الجوال الأساسي (واتساب)
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={phoneInput}
                onChange={(e) =>
                  setPhoneInput(sanitizePhoneInput(e.target.value))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-right text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                رقم جوال الطوارئ (اختياري)
              </label>
              <input
                type="tel"
                dir="ltr"
                value={emergencyInput}
                onChange={(e) =>
                  setEmergencyInput(sanitizePhoneInput(e.target.value))
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-right text-sm tabular-nums"
              />
            </div>
          </div>
          {phoneError && (
            <p className="text-xs font-semibold text-red-700">{phoneError}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingPhones(false)}
              className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white"
            >
              حفظ الأرقام
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
        {(
          [
            {
              id: "children_absence",
              label: "الأبناء والغياب والحافلة",
              icon: Users,
            },
            {
              id: "financials",
              label: "المالية والأقساط",
              icon: Receipt,
            },
            {
              id: "location_change",
              label: `تبديل الحي والموقع (${myLocationRequests.length})`,
              icon: MapPin,
            },
            {
              id: "notifications",
              label: `الإشعارات (${unreadCount})`,
              icon: Bell,
            },
          ] as Array<{
            id: ParentTab;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? "bg-[#1B5DA6] text-white"
                  : "bg-[#F4F5F7] text-slate-600 hover:text-[#111827]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Children, Bus & Absence */}
      {activeTab === "children_absence" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold text-[#0A192F]">
                يوم الغياب المعتمد للبلاغ (التاريخ المحدد:{" "}
                <span className="text-[#1B5DA6] tabular-nums">
                  {targetAbsenceDate}
                </span>
                )
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                يتم اختيار «غداً» تلقائياً في الفترة المسائية لتجنب أي خطأ إذا أُرسل البلاغ متأخراً قبل منتصف الليل.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAbsenceTargetDay("today")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  absenceTargetDay === "today"
                    ? "bg-[#1B5DA6] text-white"
                    : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#1B5DA6]"
                }`}
              >
                اليوم ({todayISO})
              </button>
              <button
                type="button"
                onClick={() => setAbsenceTargetDay("tomorrow")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  absenceTargetDay === "tomorrow"
                    ? "bg-[#E85D2A] text-white"
                    : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#E85D2A]"
                }`}
              >
                غداً ({tomorrowISO})
              </button>
            </div>
          </div>

          {absenceFeedback && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              {absenceFeedback}
            </div>
          )}

          {activeSubscription.students.map((stu) => {
            const assignedBus = buses.find((b) => b.id === stu.busId);
            const driverIntlPhone = toIntlPhone(assignedBus?.driverPhone);

            return (
              <div
                key={stu.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-[#0A192F]">
                      {stu.fullName}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {stu.grade} ({stu.gender}) • الحالة الحالية:{" "}
                      <strong className="text-[#1B5DA6]">
                        {stu.dailyAbsence === "none"
                          ? "منتظم"
                          : stu.dailyAbsence === "morning_only"
                          ? "غائب صباحاً"
                          : stu.dailyAbsence === "return_only"
                          ? "غائب مساءً"
                          : "غائب يوم كامل"}
                      </strong>
                      {stu.absenceDate && stu.dailyAbsence !== "none" ? (
                        <span className="mr-2 text-slate-500 tabular-nums">
                          (لتاريخ {stu.absenceDate})
                        </span>
                      ) : null}
                      {stu.driverUpdatedAt ? (
                        <span className="mr-2 text-slate-500 tabular-nums">
                          • آخر تحديث للحافلة: {stu.driverUpdatedAt}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {assignedBus ? (
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs space-y-1">
                      <p className="font-bold text-[#0A192F]">
                        {assignedBus.busNumber} — {assignedBus.driverName}
                      </p>
                      <p className="text-slate-600 tabular-nums">
                        جوال السائق: {assignedBus.driverPhone} • لوحة:{" "}
                        {assignedBus.plateNumber}
                      </p>
                      {driverIntlPhone && (
                        <a
                          href={`https://wa.me/${driverIntlPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 pt-1 font-bold text-emerald-700 hover:underline"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>تواصل واتساب مع السائق</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="rounded-full bg-[#FFF3EE] px-3 py-1 text-xs font-bold text-[#E85D2A]">
                      بانتظار تعيين الحافلة
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2.5">
                    إبلاغ الغياب ليوم ({targetAbsenceDate}) — يصل للسائق فوراً:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "none", label: "حاضر / منتظم" },
                        { id: "morning_only", label: "غياب ذهاب فقط" },
                        { id: "return_only", label: "غياب عودة فقط" },
                        { id: "full_day", label: "غياب يوم كامل" },
                      ] as Array<{ id: AbsenceType; label: string }>
                    ).map((opt) => {
                      const active = stu.dailyAbsence === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            reportStudentAbsence(
                              activeSubscription.id,
                              stu.id,
                              opt.id
                            );
                            const chosenDate =
                              opt.id === "none" ? todayISO : targetAbsenceDate;
                            setAbsenceFeedback(
                              opt.id === "none"
                                ? `تم تحديث حالة (${stu.fullName}) إلى منتظم.`
                                : `تم تسجيل (${opt.label}) للطالب (${stu.fullName}) بتاريخ ${chosenDate}.`
                            );
                            setTimeout(() => setAbsenceFeedback(""), 4000);
                          }}
                          className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                            active
                              ? opt.id === "none"
                                ? "bg-emerald-600 text-white"
                                : "bg-[#E85D2A] text-white"
                              : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#1B5DA6]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Financials & Installments */}
      {activeTab === "financials" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:grid-cols-3 md:divide-y-0 md:divide-x md:divide-x-reverse">
            <div className="p-6">
              <p className="text-xs text-slate-500">إجمالي الاشتراك</p>
              <p className="mt-1.5 text-2xl font-bold text-[#0A192F] tabular-nums">
                {activeSubscription.totalAmount.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500">المدفوع والمعتمد</p>
              <p className="mt-1.5 text-2xl font-bold text-[#1B5DA6] tabular-nums">
                {activeSubscription.paidAmount.toLocaleString("en-US")} ر.س
              </p>
            </div>
            <div className="p-6">
              <p className="text-xs text-slate-500">
                المتبقي (موعد السداد يوم 27: {next27thDate})
              </p>
              <p className="mt-1.5 text-2xl font-bold text-[#E85D2A] tabular-nums">
                {remainingAmt.toLocaleString("en-US")} ر.س
              </p>
            </div>
          </div>

          {remainingAmt > 0 && (
            <form
              onSubmit={handleInstallmentSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
            >
              <div className="border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#1B5DA6]" />
                  <h2 className="text-base font-bold text-[#0A192F]">
                    رفع إيصال سداد قسط جديد — اختر الحساب البنكي
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  اختر البنك الذي تم التحويل إليه من الحسابات البنكية المعتمدة أدناه، وسيتم تسجيل الوقت والتاريخ الدقيق للعملية تلقائياً.
                </p>
              </div>

              {activeBanks.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {activeBanks.map((bank) => {
                    const isSelected = chosenBank?.id === bank.id;
                    return (
                      <div
                        key={bank.id}
                        onClick={() => setSelectedBankId(bank.id)}
                        className={`cursor-pointer rounded-2xl border p-4 transition-all space-y-2 ${
                          isSelected
                            ? "border-[#1B5DA6] bg-[#EFF6FF]/60 ring-1 ring-[#1B5DA6]"
                            : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#0A192F]">
                            {bank.bankName}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isSelected
                                ? "bg-[#1B5DA6] text-white"
                                : "bg-white text-slate-600 border border-slate-200"
                            }`}
                          >
                            {isSelected ? "البنك المختار" : "اختيار"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          المستفيد: <strong>{bank.accountHolder}</strong>
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          رقم الحساب: <strong>{bank.accountNumber}</strong>
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                          <span
                            dir="ltr"
                            className="text-xs font-semibold text-[#111827] tabular-nums truncate"
                          >
                            {bank.iban}
                          </span>
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setSelectedBankId(bank.id);
                              handleCopyText(bank.id, bank.iban);
                            }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#1B5DA6] hover:bg-[#EFF6FF]"
                          >
                            {copiedIbanId === bank.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span className="text-emerald-700">تم النسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>نسخ الآيبان</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-600 tabular-nums">
                  {settings.bankName} — {settings.accountHolder} — الآيبان:{" "}
                  {settings.iban}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    المبلغ المحوّل (ر.س)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={remainingAmt}
                    required
                    value={installmentAmount}
                    onChange={(e) => setInstallmentAmount(e.target.value)}
                    placeholder={`المتبقي: ${remainingAmt} ر.س`}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold tabular-nums"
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
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]">
                  <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                  <span>
                    {receiptUploading
                      ? "جاري ضغط الإيصال..."
                      : installmentReceiptInfo || "اختر صورة إيصال التحويل"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleReceiptUpload(f);
                    }}
                  />
                </label>
              </div>

              {installmentError && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
                  {installmentError}
                </p>
              )}
              {installmentFeedback && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                  {installmentFeedback}
                </p>
              )}

              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0A192F]"
              >
                إرسال الإيصال للمحاسبة
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#0A192F] border-b border-slate-200 pb-2.5">
                طلبات الأقساط المرسلة ({myInstallmentRequests.length})
              </h3>
              {myInstallmentRequests.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">
                  لا توجد طلبات أقساط مرفوعة حالياً.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myInstallmentRequests.map((req) => (
                    <div key={req.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0A192F] tabular-nums">
                          {req.amount.toLocaleString("en-US")} ر.س
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            req.status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : req.status === "rejected"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {req.status === "approved"
                            ? "معتمد"
                            : req.status === "rejected"
                            ? "مرفوض"
                            : "قيد المراجعة"}
                        </span>
                      </div>
                      <p className="text-slate-600">{req.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#0A192F] border-b border-slate-200 pb-2.5">
                سجل الدفعات المعتمدة ({activeSubscription.paymentHistory.length})
              </h3>
              {activeSubscription.paymentHistory.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">
                  لا توجد دفعات معتمدة مسجلة حتى الآن.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeSubscription.paymentHistory.map((pay) => (
                    <div key={pay.id} className="py-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1B5DA6] tabular-nums">
                          {pay.amount.toLocaleString("en-US")} ر.س
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {pay.date}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        {pay.note} • بواسطة: {pay.recordedBy}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Location / Neighborhood Change Request + History */}
      {activeTab === "location_change" && (
        <div className="space-y-6">
          <form
            onSubmit={handleLocationSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
          >
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-[#0A192F]">
                طلب تبديل الحي وتحديث موقع المنزل وصورة الباب
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                الحي المسجل حالياً: <strong>{activeSubscription.neighborhood}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  الحي الجديد المطلوب
                </label>
                <select
                  value={newNeighborhood}
                  onChange={(e) => setNewNeighborhood(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                >
                  {NAJRAN_NEIGHBORHOODS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  سبب تبديل الحي / الموقع
                </label>
                <input
                  type="text"
                  required
                  value={locationReason}
                  onChange={(e) => setLocationReason(e.target.value)}
                  placeholder="مثال: الانتقال إلى حي جديد"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <LeafletMapPicker
              lat={newLat}
              lng={newLng}
              onChange={(la, ln) => {
                setNewLat(la);
                setNewLng(ln);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0A192F]">
                <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                <span>
                  {doorUploading
                    ? "جاري ضغط الصورة..."
                    : newDoorInfo || "تحديث صورة باب المنزل"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDoorUpload(f);
                  }}
                />
              </label>
              <img
                src={newDoorImageUrl}
                alt="معاينة باب المنزل الجديد"
                className="h-20 w-28 rounded-xl border border-slate-200 object-cover"
              />
            </div>

            {locationFeedback && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                {locationFeedback}
              </p>
            )}

            <button
              type="submit"
              className="rounded-full bg-[#E85D2A] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#D14B1A]"
            >
              إرسال طلب تبديل الحي
            </button>
          </form>

          {/* Location Change Requests Status Tracking */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#0A192F] border-b border-slate-200 pb-2.5">
              سجل طلبات تبديل الحي ومتابعة الحالة ({myLocationRequests.length})
            </h3>
            {myLocationRequests.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                لا توجد طلبات تبديل حي مسجلة حتى الآن.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {myLocationRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-3.5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-[#0A192F]">
                        من حي: <span className="text-slate-600">{req.oldNeighborhood}</span>{" "}
                        ← إلى حي: <span className="text-[#1B5DA6]">{req.newNeighborhood}</span>
                      </p>
                      <p className="text-slate-600">السبب: {req.reason}</p>
                    </div>
                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-[11px] font-bold ${
                        req.status === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : req.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {req.status === "approved"
                        ? "تم الاعتماد وتحديث الحي"
                        : req.status === "rejected"
                        ? "مرفوض"
                        : "قيد المراجعة"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Notifications */}
      {activeTab === "notifications" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-[#0A192F]">
              الإشعارات والتنبيهات ({myNotifications.length})
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  markAllParentNotificationsRead(activeSubscription.id)
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-bold text-[#1B5DA6]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>تحديد الكل كمقروء</span>
              </button>
            )}
          </div>

          {myNotifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              لا توجد إشعارات جديدة حالياً.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {myNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`cursor-pointer py-3.5 px-2 transition-colors ${
                    notif.read ? "bg-white" : "bg-[#EFF6FF]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0A192F]">
                      {notif.title}
                    </span>
                    {!notif.read && (
                      <span className="rounded-full bg-[#1B5DA6] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        جديد
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {notif.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Parent Credentials Modal */}
      {credModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setCredModalOpen(false)}
            className="fixed inset-0 bg-[#111827]/50 backdrop-blur-sm"
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParentCredentials(
                activeSubscription.id,
                parentUserDraft,
                parentPassDraft
              );
              setParentCredNote("تم حفظ بيانات دخول بوابة ولي الأمر.");
              setTimeout(() => setParentCredNote(""), 3000);
            }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1B5DA6]" />
                <h3 className="text-base font-bold text-[#111827]">
                  تحديث بيانات الدخول الخاصة بك
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCredModalOpen(false)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                اسم المستخدم
              </label>
              <input
                type="text"
                required
                value={parentUserDraft}
                onChange={(e) => setParentUserDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                كلمة المرور
              </label>
              <input
                type="text"
                required
                value={parentPassDraft}
                onChange={(e) => setParentPassDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>

            {parentCredNote && (
              <p className="text-xs font-bold text-emerald-700">
                {parentCredNote}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCredModalOpen(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-600"
              >
                إغلاق
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white"
              >
                حفظ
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
    <ErrorBoundary fallbackTitle="تعذر تحميل بوابة ولي الأمر مؤقتاً">
      <ParentPortalInner />
    </ErrorBoundary>
  );
}
