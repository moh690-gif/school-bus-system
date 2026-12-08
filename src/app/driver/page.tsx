"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Check,
  Eye,
  Lock,
  LogOut,
  MapPin,
  Phone,
  Search,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { AbsenceType, DriverBoardingStatus } from "@/types/transport";
import { sanitizeText } from "@/lib/security";
import { matchesSearchTokens } from "@/lib/textSearch";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PortalLoginModal } from "@/components/PortalLoginModal";

const ABSENCE_TEXT: Record<AbsenceType, string> = {
  none: "حاضر",
  morning_only: "غياب ذهاب فقط",
  return_only: "غياب عودة فقط",
  full_day: "غياب كامل",
};

const TRIP_STAGE_STEPS: Array<{
  status: DriverBoardingStatus;
  label: string;
}> = [
  { status: "boarded_bus", label: "تم ركوب الباص" },
  { status: "arrived_school", label: "تم وصول المدرسة" },
  { status: "departed_school", label: "تم الخروج من المدرسة" },
  { status: "delivered_home", label: "تم التوصيل للبيت" },
];

const STATUS_LABEL_MAP: Record<DriverBoardingStatus, string> = {
  waiting: "في انتظار الحافلة",
  boarded_bus: "تم ركوب الباص",
  arrived_school: "تم وصول المدرسة",
  departed_school: "تم الخروج من المدرسة",
  delivered_home: "تم التوصيل للبيت",
};

function formatNowArabic(): string {
  try {
    return new Date().toLocaleString("ar-SA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  }
}

function DriverFieldInner() {
  const {
    isHydrated,
    driverAuth,
    loginStaff,
    logoutDriver,
    buses,
    subscriptions,
    updateDriverStudentStatus,
  } = useSchoolBus();

  const [selectedBusId, setSelectedBusId] = useState(
    driverAuth?.busId ?? buses[0]?.id ?? ""
  );
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [quickLoginModalOpen, setQuickLoginModalOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFeedback, setStatusFeedback] = useState("");
  const [doorPreview, setDoorPreview] = useState<{
    studentName: string;
    neighborhood: string;
    notes?: string;
    url: string;
  } | null>(null);

  const isDriverAuthorized = driverAuth?.role === "driver";

  const selectedBus = buses.find((b) => b.id === selectedBusId) ?? buses[0];

  const busRoster = useMemo(
    () =>
      subscriptions
        .filter((s) => s.status === "approved")
        .flatMap((sub) =>
          sub.students
            .filter((st) => st.busId === selectedBus?.id)
            .map((st) => ({ sub, st }))
        ),
    [subscriptions, selectedBus?.id]
  );

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return busRoster;
    return busRoster.filter(({ sub, st }) => {
      const isAbsent = st.dailyAbsence !== "none";
      const presenceKeywords = isAbsent
        ? `غائب غياب ${ABSENCE_TEXT[st.dailyAbsence]}`
        : `حاضر مداوم متواجد ${STATUS_LABEL_MAP[st.driverStatus]}`;
      return matchesSearchTokens(q, [
        st.fullName,
        st.grade,
        sub.parentName,
        sub.primaryPhone,
        sub.emergencyPhone,
        sub.neighborhood,
        sub.addressNotes,
        presenceKeywords,
      ]);
    });
  }, [busRoster, searchQuery]);

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  if (!isDriverAuthorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <PortalLoginModal
          open={quickLoginModalOpen}
          onClose={() => setQuickLoginModalOpen(false)}
          defaultPortal="driver"
          lockedPortal
          redirectOnSuccess={false}
        />

        {!quickLoginModalOpen ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1B5DA6]">
              <Lock className="h-4 w-4" />
              <span>بوابة محمية للسائقين المعتمدين</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold text-[#111827]">
              تسجيل دخول السائق الميداني
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              أدخل اسم المستخدم أو رقم الجوال المسجل وكلمة المرور للاطلاع على قائمة طلاب الحافلة وإحداثيات المنازل وصور الأبواب.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setLoginErr("");
                const s = loginStaff(
                  "driver",
                  sanitizeText(loginUser, 80),
                  loginPass
                );
                if (!s) {
                  setLoginErr("بيانات دخول السائق غير صحيحة.");
                }
              }}
              className="mt-6 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم المستخدم أو رقم الجوال
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="أدخل اسم المستخدم أو الجوال"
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
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••"
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 px-4 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none tabular-nums"
                  required
                />
              </div>

              {loginErr && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {loginErr}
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
          </div>
        ) : (
          <div className="min-h-[55vh]" />
        )}
      </div>
    );
  }

  const absentCount = busRoster.filter(
    (item) => item.st.dailyAbsence !== "none"
  ).length;
  const presentCount = busRoster.length - absentCount;
  const deliveredHomeCount = busRoster.filter(
    (item) =>
      item.st.dailyAbsence === "none" &&
      item.st.driverStatus === "delivered_home"
  ).length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#1B5DA6]">
            واجهة التشغيل الميداني للسائق — CDS
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#0A192F] sm:text-3xl">
            قائمة طلاب الرحلة اليومية
          </h1>
          {selectedBus && (
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              السائق: {selectedBus.driverName} • اللوحة: {selectedBus.plateNumber} •
              النطاق: {selectedBus.routeZone}
            </p>
          )}
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
          <div className="w-full sm:w-64">
            <label className="block text-xs font-semibold text-slate-600">
              اختر الحافلة
            </label>
            <select
              value={selectedBus?.id ?? ""}
              onChange={(e) => setSelectedBusId(e.target.value)}
              className="mt-1.5 w-full rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
            >
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.busNumber} — {bus.driverName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={logoutDriver}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-red-300 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Operational Strip */}
      <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white text-center shadow-xs">
        <div className="p-4">
          <p className="text-xs text-slate-500">الحاضرون اليوم</p>
          <p className="mt-1 text-xl font-bold text-[#1B5DA6] tabular-nums">
            {presentCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">حالات الغياب</p>
          <p className="mt-1 text-xl font-bold text-red-700 tabular-nums">
            {absentCount}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">تم التوصيل للبيت</p>
          <p className="mt-1 text-xl font-bold text-[#0A192F] tabular-nums">
            {deliveredHomeCount}/{presentCount}
          </p>
        </div>
      </div>

      {/* Smart Passenger Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم الطالب، ولي الأمر، رقم الجوال، الحي، أو الحالة (حاضر / غائب)..."
          aria-label="البحث في قائمة ركاب الحافلة"
          className="w-full rounded-full border border-slate-200 bg-white py-3 pr-11 pl-24 text-xs sm:text-sm text-[#111827] shadow-xs focus:border-[#1B5DA6] focus:outline-none"
        />
        {searchQuery && (
          <div className="absolute left-3.5 top-1/2 flex -translate-y-1/2 items-center gap-2">
            <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#1B5DA6] tabular-nums">
              {filteredRoster.length}/{busRoster.length}
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="مسح البحث"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {statusFeedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <BellRing className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {busRoster.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          لا يوجد طلاب مخصصون لهذه الحافلة اليوم.
        </div>
      ) : filteredRoster.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-600">
            لا توجد نتائج مطابقة للبحث «{searchQuery.trim()}» في قائمة ركاب هذه الحافلة.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5DA6] px-4 py-2 text-xs font-bold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>عرض جميع الركاب ({busRoster.length})</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRoster.map(({ sub, st }) => {
            const isAbsent = st.dailyAbsence !== "none";
            const mapsUrl = `https://www.google.com/maps?q=${sub.lat},${sub.lng}`;

            if (isAbsent) {
              return (
                <div
                  key={st.id}
                  className="rounded-2xl border-2 border-red-300 bg-red-50 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                      <div>
                        <span className="inline-block rounded-full bg-red-700 px-3 py-0.5 text-xs font-bold text-white">
                          غائب اليوم - لا تمر عليه ({ABSENCE_TEXT[st.dailyAbsence]})
                        </span>
                        <h2 className="mt-2 text-lg font-bold text-red-950">
                          {st.fullName}
                        </h2>
                        <p className="mt-0.5 text-xs text-red-800">
                          {sub.neighborhood} • {st.grade} • ولي الأمر:{" "}
                          {sub.parentName}
                        </p>
                      </div>
                    </div>

                    <a
                      href={`tel:${sub.primaryPhone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>اتصال بولي الأمر</span>
                    </a>
                  </div>
                </div>
              );
            }

            const currentStageIndex = TRIP_STAGE_STEPS.findIndex(
              (s) => s.status === st.driverStatus
            );

            return (
              <div
                key={st.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#0A192F]">
                        {st.fullName}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                          st.driverStatus === "delivered_home"
                            ? "bg-emerald-50 text-emerald-700"
                            : st.driverStatus === "waiting"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-[#EFF6FF] text-[#1B5DA6]"
                        }`}
                      >
                        {STATUS_LABEL_MAP[st.driverStatus]}
                        {st.driverUpdatedAt ? ` (${st.driverUpdatedAt})` : ""}
                      </span>

                      {st.unabsentNoticeAt && (
                        <span className="rounded-full bg-[#FFF3EE] border border-[#E85D2A]/40 px-3 py-0.5 text-[11px] font-bold text-[#E85D2A]">
                          تحديث مباشر: ألغى ولي الأمر الغياب — الطالب مداوم ({st.unabsentNoticeAt})
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {sub.neighborhood} • {st.grade} • ولي الأمر:{" "}
                      {sub.parentName}
                    </p>
                    {sub.addressNotes && (
                      <p className="mt-1 text-xs text-slate-500">
                        وصف البوابة: {sub.addressNotes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Location, Door Preview & Call */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#1B5DA6]" />
                    <span>فتح الموقع في Google Maps</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      setDoorPreview({
                        studentName: st.fullName,
                        neighborhood: sub.neighborhood,
                        notes: sub.addressNotes,
                        url: sub.doorImageUrl,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#E85D2A]"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#E85D2A]" />
                    <span>معاينة صورة باب البيت</span>
                  </button>

                  <a
                    href={`tel:${sub.primaryPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#1B5DA6]" />
                    <span>اتصال</span>
                  </a>
                </div>

                {/* 4 Trip Stages */}
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-[11px] font-bold text-slate-500">
                    تحديث حالة الرحلة اليومية (يرسل إشعاراً فورياً لولي الأمر):
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {TRIP_STAGE_STEPS.map((stage, idx) => {
                      const isCurrent = st.driverStatus === stage.status;
                      const isCompleted = currentStageIndex >= idx;
                      return (
                        <button
                          key={stage.status}
                          type="button"
                          onClick={() => {
                            const nextStatus = isCurrent ? "waiting" : stage.status;
                            const stamp = formatNowArabic();
                            updateDriverStudentStatus(
                              sub.id,
                              st.id,
                              nextStatus,
                              {
                                notifyParent: true,
                                updatedAt: stamp,
                                busNumber: selectedBus?.busNumber,
                                driverName: selectedBus?.driverName,
                              }
                            );
                            setStatusFeedback(
                              `تم تحديث حالة (${st.fullName}) إلى: ${STATUS_LABEL_MAP[nextStatus]} وتم إرسال إشعار لولي الأمر (${sub.parentName}) — ${stamp}`
                            );
                            setTimeout(() => setStatusFeedback(""), 4500);
                          }}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                            isCurrent
                              ? "border-[#E85D2A] bg-[#E85D2A] text-white"
                              : isCompleted
                              ? "border-[#1B5DA6] bg-[#EFF6FF] text-[#1B5DA6]"
                              : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#1B5DA6]"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          <span>{stage.label}</span>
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

      {doorPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setDoorPreview(null)}
            className="fixed inset-0 bg-[#0A192F]/50 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0A192F]">
                  صورة باب المنزل — {doorPreview.studentName}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {doorPreview.neighborhood}
                  {doorPreview.notes ? ` • ${doorPreview.notes}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDoorPreview(null)}
                className="rounded-full border border-slate-200 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={doorPreview.url}
              alt="صورة باب منزل الطالب"
              className="mt-4 max-h-[65vh] w-full rounded-xl border border-slate-200 object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function DriverFieldPage() {
  return (
    <ErrorBoundary fallbackTitle="تعذر عرض واجهة السائق مؤقتاً">
      <DriverFieldInner />
    </ErrorBoundary>
  );
}
