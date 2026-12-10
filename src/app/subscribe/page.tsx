"use client";

import React, { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  CreditCard,
  MessageCircle,
  Plus,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { NAJRAN_NEIGHBORHOODS, SCHOOL_GRADES } from "@/data/seedData";
import { BillingCycle, PaymentMethod, Subscription } from "@/types/transport";
import { compressImageFile } from "@/lib/imageCompression";
import { getNext27thRiyadhISO } from "@/lib/dateTime";
import {
  isValidSaudiPhone,
  normalizeSaudiPhone,
  sanitizePhoneInput,
  sanitizeText,
} from "@/lib/security";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const LeafletMapPicker = dynamic(
  () => import("@/components/LeafletMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs text-slate-500">
        جاري تحميل الخريطة التفاعلية...
      </div>
    ),
  }
);

const STEP_TITLES = [
  { num: "01", label: "بيانات ولي الأمر" },
  { num: "02", label: "بيانات الأبناء" },
  { num: "03", label: "الموقع وصورة الباب" },
  { num: "04", label: "السداد والاعتماد" },
];

const GRADES = SCHOOL_GRADES;

function SubscribeContent() {
  const searchParams = useSearchParams();
  const {
    packages,
    settings,
    bankAccounts,
    paymentMethods,
    siteContent,
    calculatePricing,
    validatePromoCode,
    addSubscription,
  } = useSchoolBus();

  const activePackages = packages.filter((p) => p.active);
  const activeBanks = bankAccounts.filter((b) => b.active);
  const activePaymentMethods = paymentMethods.filter((m) => m.active);

  const [step, setStep] = useState(0);
  const [submittedSub, setSubmittedSub] = useState<Subscription | null>(null);
  const [formError, setFormError] = useState("");
  const [copiedBankId, setCopiedBankId] = useState<string | null>(null);

  // Step 1
  const [parentName, setParentName] = useState("");
  const [primaryPhone, setPrimaryPhone] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // Step 2
  const [packageId, setPackageId] = useState(activePackages[0]?.id ?? "");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("term");
  const [students, setStudents] = useState<
    Array<{
      fullName: string;
      grade: string;
      gender: "ذكر" | "أنثى";
    }>
  >([{ fullName: "", grade: SCHOOL_GRADES[0], gender: "ذكر" }]);

  // Step 3
  const [neighborhood, setNeighborhood] = useState(NAJRAN_NEIGHBORHOODS[0]);
  const [lat, setLat] = useState(17.532962);
  const [lng, setLng] = useState(44.213658);
  const [doorImageUrl, setDoorImageUrl] = useState("/door-sample.webp");
  const [doorUploadedInfo, setDoorUploadedInfo] = useState("");
  const [doorCompressing, setDoorCompressing] = useState(false);
  const [addressNotes, setAddressNotes] = useState("");

  // Step 4 & Promo Code
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    activePaymentMethods[0]?.id ?? "bank_transfer"
  );
  const [selectedBankId, setSelectedBankId] = useState<string>(
    activeBanks[0]?.id ?? ""
  );
  const [declaredTransferInput, setDeclaredTransferInput] = useState("");
  const [receiptImageUrl, setReceiptImageUrl] = useState("");
  const [receiptFileInfo, setReceiptFileInfo] = useState("");
  const [receiptCompressing, setReceiptCompressing] = useState(false);
  const [deferredDate, setDeferredDate] = useState(() => getNext27thRiyadhISO());
  const [deferredReason, setDeferredReason] = useState("");

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | undefined>(
    undefined
  );
  const [promoMessage, setPromoMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const pkgParam = searchParams.get("package");
    const cycleParam = searchParams.get("cycle") as BillingCycle | null;
    if (pkgParam && activePackages.some((p) => p.id === pkgParam)) {
      setPackageId(pkgParam);
    } else if (activePackages.length > 0 && !packageId) {
      setPackageId(activePackages[0].id);
    }
    if (cycleParam && ["monthly", "term", "annual"].includes(cycleParam)) {
      setBillingCycle(cycleParam);
    }
  }, [searchParams, activePackages, packageId]);

  useEffect(() => {
    if (
      activePaymentMethods.length > 0 &&
      !activePaymentMethods.some((m) => m.id === paymentMethod)
    ) {
      setPaymentMethod(activePaymentMethods[0].id);
    }
  }, [activePaymentMethods, paymentMethod]);

  useEffect(() => {
    if (
      activeBanks.length > 0 &&
      !activeBanks.some((b) => b.id === selectedBankId)
    ) {
      setSelectedBankId(activeBanks[0].id);
    }
  }, [activeBanks, selectedBankId]);

  const selectedPkg =
    activePackages.find((p) => p.id === packageId) ?? activePackages[0];
  const selectedMethodConfig =
    activePaymentMethods.find((m) => m.id === paymentMethod) ??
    activePaymentMethods[0];
  const isElectronicMethod = Boolean(selectedMethodConfig?.requiresReceipt);

  const pricing = calculatePricing(
    selectedPkg?.id ?? "",
    billingCycle,
    students.length,
    appliedPromoCode
  );

  const parsedDeclaredTransfer =
    isElectronicMethod && declaredTransferInput.trim() !== ""
      ? Math.max(
          0,
          Math.min(pricing.totalAmount, Number(declaredTransferInput) || 0)
        )
      : pricing.totalAmount;
  const estimatedRemainingAfterTransfer = isElectronicMethod
    ? Math.max(0, pricing.totalAmount - parsedDeclaredTransfer)
    : pricing.totalAmount;
  const next27thLabel = getNext27thRiyadhISO();

  const handleApplyPromoCode = () => {
    setPromoMessage(null);
    const check = validatePromoCode(promoInput);
    if (!check.valid || !check.promo) {
      setAppliedPromoCode(undefined);
      setPromoMessage({
        type: "error",
        text: check.error || "كود الخصم غير صالح.",
      });
      return;
    }
    setAppliedPromoCode(check.promo.code);
    setPromoInput(check.promo.code);
    setPromoMessage({
      type: "success",
      text: `تم تفعيل كود الخصم (${check.promo.code}) بنسبة ${check.promo.discountPercent}% بنجاح.`,
    });
  };

  const handleRemovePromoCode = () => {
    setAppliedPromoCode(undefined);
    setPromoInput("");
    setPromoMessage(null);
  };

  const handleCompressedImageUpload = async (
    file: File,
    setBusy: (busy: boolean) => void,
    onDone: (dataUrl: string, summary: string) => void
  ) => {
    setFormError("");
    setBusy(true);
    try {
      const result = await compressImageFile(file);
      const kb = Math.max(1, Math.round(result.compressedBytes / 1024));
      onDone(result.dataUrl, `${file.name} (${kb} KB مضغوطة)`);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "تعذر ضغط الصورة المرفوعة، يرجى اختيار صورة أخرى."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAddStudent = () => {
    if (students.length >= 5) return;
    setStudents((prev) => [
      ...prev,
      { fullName: "", grade: "الأول الابتدائي", gender: "ذكر" },
    ]);
  };

  const handleRemoveStudent = (idx: number) => {
    if (students.length <= 1) return;
    setStudents((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCopyIban = (bankId: string, ibanValue: string) => {
    navigator.clipboard?.writeText(ibanValue).catch(() => {});
    setCopiedBankId(bankId);
    setTimeout(() => setCopiedBankId(null), 2000);
  };

  const validateAndNext = () => {
    setFormError("");
    if (step === 0) {
      if (!sanitizeText(parentName, 120)) {
        setFormError("يرجى كتابة الاسم الكامل لولي الأمر.");
        return;
      }
      if (!isValidSaudiPhone(primaryPhone)) {
        setFormError(
          "يرجى إدخال رقم جوال أساسي سعودي صحيح مكون من 10 أرقام ويبدأ بـ 05."
        );
        return;
      }
      if (emergencyPhone.trim() && !isValidSaudiPhone(emergencyPhone)) {
        setFormError(
          "رقم جوال الطوارئ غير صحيح (اتركه فارغاً إذا رغبت، أو أدخل 10 أرقام تبدأ بـ 05)."
        );
        return;
      }
    }
    if (step === 1) {
      const invalidWordCount = students.some(
        (s) =>
          sanitizeText(s.fullName, 120).split(/\s+/).filter(Boolean).length < 4
      );
      if (invalidWordCount) {
        setFormError(
          "يرجى كتابة الاسم الرباعي كاملاً لكل طالب (أربع كلمات على الأقل: الأول والأب والجد والعائلة)."
        );
        return;
      }
    }
    if (step === 2) {
      if (doorCompressing) {
        setFormError("يرجى الانتظار لحين اكتمال ضغط صورة باب المنزل.");
        return;
      }
      if (!neighborhood.trim()) {
        setFormError("يرجى تحديد الحي السكني.");
        return;
      }
    }
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) return;
    setFormError("");

    if (receiptCompressing) {
      setFormError("يرجى الانتظار لحين اكتمال ضغط صورة الإيصال.");
      return;
    }

    if (
      paymentMethod === "deferred_end_month" &&
      (!deferredDate || !sanitizeText(deferredReason, 180))
    ) {
      setFormError("يرجى تحديد تاريخ السداد المتوقع وسبب التأجيل.");
      return;
    }

    const declaredAmt = isElectronicMethod
      ? declaredTransferInput.trim() !== ""
        ? Number(declaredTransferInput)
        : pricing.totalAmount
      : undefined;

    const created = addSubscription({
      parentName: sanitizeText(parentName, 120),
      primaryPhone: normalizeSaudiPhone(primaryPhone),
      emergencyPhone: emergencyPhone.trim()
        ? normalizeSaudiPhone(emergencyPhone)
        : "",
      neighborhood,
      lat,
      lng,
      doorImageUrl,
      addressNotes: sanitizeText(addressNotes, 180),
      packageId: selectedPkg?.id ?? "",
      billingCycle,
      paymentMethod,
      selectedBankId:
        paymentMethod === "bank_transfer" ? selectedBankId : undefined,
      declaredTransferAmount: declaredAmt,
      receiptImageUrl: isElectronicMethod ? receiptImageUrl : undefined,
      deferredDate:
        paymentMethod === "deferred_end_month" ? deferredDate : undefined,
      deferredReason:
        paymentMethod === "deferred_end_month"
          ? sanitizeText(deferredReason, 180)
          : undefined,
      promoCode: pricing.appliedPromoCode,
      students,
    });

    setSubmittedSub(created);
  };

  if (submittedSub) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs"
        >
          <span className="inline-block rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
            تم استلام الطلب بنجاح
          </span>
          <h1 className="mt-3 text-2xl font-bold text-[#0A192F] sm:text-3xl">
            شكراً لك، تم تسجيل طلب الاشتراك قيد المراجعة
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            ستقوم الإدارة والمحاسبة بمراجعة الطلب وتأكيد السداد وتخصيص الحافلة، ثم إرسال بيانات دخول بوابة ولي الأمر عبر الواتساب.
          </p>

          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F8FAFC]">
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-500">رقم المرجع</span>
              <span className="font-bold text-[#0A192F] tabular-nums">
                {submittedSub.referenceCode}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-500">عدد الطلاب</span>
              <span className="font-semibold text-[#0A192F] tabular-nums">
                {submittedSub.students.length}
              </span>
            </div>
            {typeof submittedSub.declaredTransferAmount === "number" && (
              <div className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="text-slate-500">المبلغ المدفوع المصرّح به</span>
                <span className="font-bold text-[#1B5DA6] tabular-nums">
                  {submittedSub.declaredTransferAmount.toLocaleString("en-US")}{" "}
                  ر.س
                </span>
              </div>
            )}
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-500">الإجمالي النهائي</span>
              <span className="font-bold text-[#E85D2A] tabular-nums">
                {submittedSub.totalAmount.toLocaleString("en-US")} ر.س
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-slate-500">موعد الاستحقاق القادم</span>
              <span className="font-semibold text-[#0A192F] tabular-nums">
                {submittedSub.nextInstallmentDate}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/parent"
              className="rounded-full bg-[#1B5DA6] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A192F]"
            >
              متابعة حالة الطلب من بوابة ولي الأمر
            </Link>
            <Link
              href="/"
              className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0A192F] hover:bg-[#F8FAFC]"
            >
              العودة للرئيسية
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <span className="inline-block rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1B5DA6]">
          التسجيل الإلكتروني — مدارس الإبداع في التطوير
        </span>
        <h1 className="mt-2 text-2xl font-bold text-[#0A192F] sm:text-3xl">
          تسجيل اشتراك نقل مدرسي جديد
        </h1>
      </div>

      {/* Stepper Bar */}
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {STEP_TITLES.map((item, idx) => {
          const isCurrent = step === idx;
          const isDone = step > idx;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (idx <= step) setStep(idx);
              }}
              className={`relative flex items-center gap-2.5 overflow-hidden rounded-xl border px-4 py-3 text-right transition-colors ${
                isCurrent
                  ? "border-[#1B5DA6] bg-[#1B5DA6] text-white"
                  : isDone
                  ? "border-[#1B5DA6]/50 bg-[#EFF6FF] text-[#1B5DA6]"
                  : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span className="relative z-10 text-xs font-bold tabular-nums">
                {item.num}
              </span>
              <span className="relative z-10 text-xs font-semibold sm:text-sm">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Split Layout */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-[28px] border border-slate-200 bg-white p-5 sm:p-8 lg:col-span-8"
        >
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="step-0"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-lg font-bold text-[#0A192F]">
                    الخطوة 01: بيانات ولي الأمر والتواصل
                  </h2>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800">
                    الاسم الكامل لولي الأمر
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="مثال: خالد بن عبدالعزيز اليامي"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-800">
                      رقم الجوال الأساسي (واتساب — سيُستخدم كاسم مستخدم)
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={14}
                      value={primaryPhone}
                      onChange={(e) =>
                        setPrimaryPhone(sanitizePhoneInput(e.target.value))
                      }
                      placeholder="05XXXXXXXX"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800">
                      رقم جوال الطوارئ (اختياري)
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      inputMode="numeric"
                      maxLength={14}
                      value={emergencyPhone}
                      onChange={(e) =>
                        setEmergencyPhone(sanitizePhoneInput(e.target.value))
                      }
                      placeholder="05XXXXXXXX (اختياري)"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-right text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <h2 className="text-lg font-bold text-[#0A192F]">
                    الخطوة 02: اختيار الباقة وبيانات الأبناء (1 إلى 5 طلاب)
                  </h2>
                  <span className="rounded-full bg-[#FFF3EE] px-3 py-0.5 text-xs font-semibold text-[#E85D2A] tabular-nums">
                    {students.length} / 5 طلاب
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">
                      الباقة المعتمدة
                    </label>
                    <select
                      value={packageId}
                      onChange={(e) => setPackageId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                    >
                      {activePackages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">
                      فترة الاشتراك
                    </label>
                    <select
                      value={billingCycle}
                      onChange={(e) =>
                        setBillingCycle(e.target.value as BillingCycle)
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                    >
                      <option value="monthly">شهري</option>
                      <option value="term">فصل دراسي</option>
                      <option value="annual">عام دراسي كامل</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  {students.map((stu, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 p-4 space-y-3.5"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-[#1B5DA6] tabular-nums">
                          الطالب رقم 0{idx + 1}
                          {idx > 0 && selectedPkg && (
                            <span className="mr-2 rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[11px] text-[#E85D2A]">
                              خصم الأشقاء {selectedPkg.siblingDiscountPercent}%
                            </span>
                          )}
                        </span>
                        {students.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStudent(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>إزالة</span>
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          الاسم الرباعي للطالب
                        </label>
                        <input
                          type="text"
                          value={stu.fullName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStudents((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, fullName: val } : item
                              )
                            );
                          }}
                          placeholder="مثال: فيصل خالد عبدالعزيز اليامي"
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            الصف الدراسي
                          </label>
                          <select
                            value={stu.grade}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStudents((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, grade: val } : item
                                )
                              );
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                          >
                            {GRADES.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            الجنس
                          </label>
                          <select
                            value={stu.gender}
                            onChange={(e) => {
                              const val = e.target.value as "ذكر" | "أنثى";
                              setStudents((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, gender: val } : item
                                )
                              );
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                          >
                            <option value="ذكر">ذكر</option>
                            <option value="أنثى">أنثى</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {students.length < 5 && (
                  <button
                    type="button"
                    onClick={handleAddStudent}
                    className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#1B5DA6] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#1B5DA6] transition-colors hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    <span>إضافة ابن / شقيق آخر (خصم تلقائي)</span>
                  </button>
                )}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-lg font-bold text-[#0A192F]">
                    الخطوة 03: تحديد موقع المنزل وصورة الباب
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-800">
                      الحي السكني
                    </label>
                    <select
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none"
                    >
                      {NAJRAN_NEIGHBORHOODS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800">
                      ملاحظات وصف البوابة (اختياري)
                    </label>
                    <input
                      type="text"
                      value={addressNotes}
                      onChange={(e) => setAddressNotes(e.target.value)}
                      placeholder="مثال: بوابة حديدية داكنة بجوار المسجد"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1B5DA6] focus:outline-none"
                    />
                  </div>
                </div>

                <LeafletMapPicker
                  lat={lat}
                  lng={lng}
                  onChange={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />

                <div className="grid grid-cols-1 items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-12">
                  <div className="sm:col-span-7 space-y-2">
                    <label className="block text-sm font-bold text-[#0A192F]">
                      صورة باب المنزل الخارجية
                    </label>
                    <p className="text-xs leading-relaxed text-slate-600">
                      تُضغط الصورة تلقائياً قبل الحفظ وتُعرض للسائق فقط للتأكد من الوقوف أمام المنزل الصحيح.
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]">
                      <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                      <span>
                        {doorCompressing
                          ? "جاري ضغط الصورة..."
                          : doorUploadedInfo
                          ? doorUploadedInfo
                          : "رفع صورة باب المنزل"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleCompressedImageUpload(
                              file,
                              setDoorCompressing,
                              (url, info) => {
                                setDoorImageUrl(url);
                                setDoorUploadedInfo(info);
                              }
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="sm:col-span-5">
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                      <img
                        src={doorImageUrl}
                        alt="معاينة صورة باب المنزل"
                        className="h-32 w-full rounded-lg object-cover"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="border-b border-slate-200 pb-3">
                  <h2 className="text-lg font-bold text-[#0A192F]">
                    الخطوة 04: كوبون الخصم ووسيلة السداد وتأكيد الطلب
                  </h2>
                </div>

                {/* Promo Code Box inside Payment Step */}
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0A192F]">
                    <Tag className="h-3.5 w-3.5 text-[#E85D2A]" />
                    <span>لديك كوبون خصم؟ أدخله هنا لاعتماد الخصم قبل السداد</span>
                  </div>

                  {!appliedPromoCode ? (
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        dir="ltr"
                        value={promoInput}
                        onChange={(e) =>
                          setPromoInput(e.target.value.toUpperCase())
                        }
                        placeholder="أدخل رمز الكوبون (مثال: CDS10)"
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-right text-xs font-bold uppercase tracking-wider text-[#0A192F] focus:border-[#1B5DA6] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromoCode}
                        className="rounded-xl bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0A192F]"
                      >
                        تطبيق الكود
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                        <Check className="h-4 w-4 text-emerald-600" />
                        <span>
                          الكوبون المفعّل: {appliedPromoCode} (خصم{" "}
                          {pricing.promoDiscountAmount.toLocaleString("en-US")}{" "}
                          ر.س)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePromoCode}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-red-700 border border-red-200 hover:bg-red-50"
                      >
                        <X className="h-3 w-3" />
                        <span>إزالة</span>
                      </button>
                    </div>
                  )}

                  {promoMessage && (
                    <p
                      className={`text-xs font-semibold ${
                        promoMessage.type === "success"
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {promoMessage.text}
                    </p>
                  )}
                </div>

                {/* Dynamic Admin-Managed Payment Methods */}
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                  {activePaymentMethods.map((method) => {
                    const checked = paymentMethod === method.id;
                    return (
                      <label
                        key={method.id}
                        className={`flex cursor-pointer items-start gap-3 p-4 transition-colors ${
                          checked ? "bg-[#EFF6FF]/60" : "hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={checked}
                          onChange={() => setPaymentMethod(method.id)}
                          className="mt-1 h-4 w-4 accent-[#1B5DA6]"
                        />
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-[#0A192F]">
                              {method.label}
                            </p>
                            {method.id === "apple_pay" && (
                              <span className="rounded-full bg-[#111827] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                Apple Pay
                              </span>
                            )}
                            {method.id === "mada" && (
                              <span className="rounded-full bg-[#1B5DA6] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                مدى / Visa
                              </span>
                            )}
                            {method.id === "stc_pay" && (
                              <span className="rounded-full bg-purple-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                STC Pay
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600">
                            {method.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {/* All Active Bank Accounts + Electronic Payment Details & Receipt Upload */}
                {isElectronicMethod && (
                  <div className="space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    {activeBanks.length > 0 && (
                      <div className="space-y-3 border-b border-slate-200 pb-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#0A192F]">
                            <Building2 className="h-4 w-4 text-[#1B5DA6]" />
                            <span>
                              جميع الحسابات البنكية المعتمدة للمدرسة ({activeBanks.length}):
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500">
                            اختر البنك وانسخ الآيبان
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {activeBanks.map((bank) => {
                            const isSelected = selectedBankId === bank.id;
                            return (
                              <div
                                key={bank.id}
                                onClick={() => setSelectedBankId(bank.id)}
                                className={`cursor-pointer rounded-xl border p-3.5 transition-colors space-y-2 ${
                                  isSelected
                                    ? "border-[#1B5DA6] bg-white shadow-xs"
                                    : "border-slate-200 bg-white/80 hover:border-slate-300"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold text-[#0A192F]">
                                    {bank.bankName}
                                  </span>
                                  {isSelected && (
                                    <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1B5DA6]">
                                      مختار
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600">
                                  {bank.accountHolder}
                                </p>
                                {bank.accountNumber && (
                                  <p className="text-[11px] text-slate-500 tabular-nums">
                                    رقم الحساب: {bank.accountNumber}
                                  </p>
                                )}
                                <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-2.5 py-2">
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[11px] font-bold text-[#1B5DA6] break-all"
                                  >
                                    {bank.iban}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyIban(bank.id, bank.iban);
                                    }}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0A192F] hover:border-[#1B5DA6]"
                                  >
                                    {copiedBankId === bank.id ? (
                                      <>
                                        <Check className="h-3 w-3 text-emerald-600" />
                                        <span>نُسخ</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3 text-[#1B5DA6]" />
                                        <span>نسخ</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {paymentMethod !== "bank_transfer" &&
                      selectedMethodConfig?.details && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#1B5DA6]/30 bg-white p-3.5">
                          <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5DA6]" />
                          <div className="text-xs space-y-1">
                            <p className="font-bold text-[#0A192F]">
                              تعليمات السداد عبر {selectedMethodConfig.label}:
                            </p>
                            <p className="text-slate-700 leading-relaxed">
                              {selectedMethodConfig.details}
                            </p>
                          </div>
                        </div>
                      )}

                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold text-[#0A192F]">
                          كم دفعت / حوّلت فعلياً؟ (بالريال)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={pricing.totalAmount}
                          value={declaredTransferInput}
                          onChange={(e) =>
                            setDeclaredTransferInput(e.target.value)
                          }
                          placeholder={`الافتراضي الكامل: ${pricing.totalAmount} ر.س`}
                          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold tabular-nums text-[#1B5DA6] focus:border-[#1B5DA6] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          اتركه فارغاً إذا سددت كامل المبلغ، أو اكتب المبلغ الجزئي الذي حوّلته.
                        </p>
                      </div>

                      <div className="flex flex-col justify-center rounded-xl bg-[#F8FAFC] p-3 text-xs space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-500">المبلغ المسجل:</span>
                          <span className="font-bold text-[#1B5DA6] tabular-nums">
                            {parsedDeclaredTransfer.toLocaleString("en-US")} ر.س
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            المتبقي بعد الاعتماد:
                          </span>
                          <span className="font-bold text-[#E85D2A] tabular-nums">
                            {estimatedRemainingAfterTransfer.toLocaleString(
                              "en-US"
                            )}{" "}
                            ر.س
                          </span>
                        </div>
                        {estimatedRemainingAfterTransfer > 0 && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">
                              موعد سداد المتبقي:
                            </span>
                            <span className="font-semibold text-[#0A192F] tabular-nums">
                              {next27thLabel}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          إرفاق صورة إيصال السداد / التحويل (تُضغط تلقائياً)
                        </p>
                        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]">
                          <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                          <span>
                            {receiptCompressing
                              ? "جاري ضغط الإيصال..."
                              : receiptFileInfo || "اختر ملف الإيصال (صورة)"}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleCompressedImageUpload(
                                  file,
                                  setReceiptCompressing,
                                  (url, info) => {
                                    setReceiptImageUrl(url);
                                    setReceiptFileInfo(info);
                                  }
                                );
                              }
                            }}
                          />
                        </label>
                      </div>
                      {receiptImageUrl && (
                        <img
                          src={receiptImageUrl}
                          alt="معاينة الإيصال"
                          className="h-20 w-28 rounded-xl border border-slate-200 object-cover"
                        />
                      )}
                    </div>
                  </div>
                )}

                {paymentMethod === "deferred_end_month" && (
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        تاريخ السداد المتوقع (الجدولة الافتراضية: 27 الشهر)
                      </label>
                      <input
                        type="date"
                        value={deferredDate}
                        onChange={(e) => setDeferredDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        سبب التأجيل
                      </label>
                      <input
                        type="text"
                        value={deferredReason}
                        onChange={(e) => setDeferredReason(e.target.value)}
                        placeholder="مثال: موعد السداد يوم 27 من الشهر"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1B5DA6] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {formError && (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </p>
          )}

          {/* Step Navigation Buttons */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
            {step > 0 ? (
              <button
                key="btn-prev"
                type="button"
                onClick={() => setStep((prev) => prev - 1)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-[#F8FAFC]"
              >
                <ArrowRight className="h-4 w-4" />
                <span>السابق</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                key="btn-next"
                type="button"
                onClick={validateAndNext}
                className="inline-flex items-center gap-2 rounded-full bg-[#1B5DA6] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A192F]"
              >
                <span>التالي</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                key="btn-submit"
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#E85D2A] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D14B1A]"
              >
                <span>إرسال طلب الاشتراك</span>
                <Check className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        {/* Side Financial Summary + Promo Code + Safety + WhatsApp Support */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-[#0A192F]">
                الملخص المالي الحي
              </h3>
              <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B5DA6]">
                تحديث تلقائي
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">الباقة</span>
                <span className="font-semibold text-[#0A192F]">
                  {selectedPkg?.name}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">عدد الطلاب</span>
                <span className="font-semibold text-[#0A192F] tabular-nums">
                  {pricing.studentCount}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">القيمة الأساسية</span>
                <span className="font-medium text-slate-800 tabular-nums">
                  {pricing.baseAmount.toLocaleString("en-US")} ر.س
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">خصم الأشقاء</span>
                <span className="font-semibold text-[#1B5DA6] tabular-nums">
- {pricing.siblingDiscountAmount.toLocaleString("en-US")} ر.س
                </span>
              </div>
              {pricing.appliedPromoCode && (
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-emerald-700 font-medium">
                    خصم الكوبون ({pricing.appliedPromoCode})
                  </span>
                  <span className="font-bold text-emerald-700 tabular-nums">
- {pricing.promoDiscountAmount.toLocaleString("en-US")} ر.س
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-3.5">
                <span className="font-bold text-[#0A192F]">
                  الإجمالي المطلوب
                </span>
                <span className="text-xl font-bold text-[#E85D2A] tabular-nums">
                  {pricing.totalAmount.toLocaleString("en-US")} ر.س
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5 text-xs">
                <span className="text-slate-500">موعد سداد الأقساط</span>
                <span className="font-bold text-[#1B5DA6] tabular-nums">
                  يوم 27 ({next27thLabel})
                </span>
              </div>
            </div>

            {/* Quick Promo Code Input inside Summary Card */}
            <div className="mt-4 border-t border-slate-200 pt-4 space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                كوبون خصم
              </label>
              {!appliedPromoCode ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={promoInput}
                    onChange={(e) =>
                      setPromoInput(e.target.value.toUpperCase())
                    }
                    placeholder="أدخل الكود"
                    className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-right text-xs font-bold uppercase text-[#0A192F] focus:border-[#1B5DA6] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromoCode}
                    className="shrink-0 rounded-xl bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B5DA6]"
                  >
                    تطبيق
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  <span>{appliedPromoCode}</span>
                  <button
                    type="button"
                    onClick={handleRemovePromoCode}
                    className="text-red-600 hover:underline"
                  >
                    إلغاء
                  </button>
                </div>
              )}
              {promoMessage && (
                <p
                  className={`text-[11px] font-semibold ${
                    promoMessage.type === "success"
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {promoMessage.text}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h3 className="text-sm font-bold text-[#0A192F]">
              ضوابط السلامة والاعتماد
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 text-xs leading-relaxed text-slate-600">
              {siteContent.safetyGuidelines.map((rule, idx) => (
                <li key={idx} className="py-2">
                  {rule}
                </li>
              ))}
            </ul>

            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[#1B5DA6] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#1B5DA6] transition-colors hover:bg-[#1B5DA6] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
              <span>مساعدة فورية عبر واتساب الإدارة</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function SubscribePage() {
  return (
    <ErrorBoundary fallbackTitle="تعذر تحميل نموذج الاشتراك مؤقتاً">
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-500">
            جاري تجهيز نموذج الاشتراك...
          </div>
        }
      >
        <SubscribeContent />
      </Suspense>
    </ErrorBoundary>
  );
}
