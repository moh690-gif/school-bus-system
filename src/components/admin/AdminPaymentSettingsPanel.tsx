"use client";

import React, { useState } from "react";
import { Building2, Check, Edit3, Plus, Trash2, Upload, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { compressImageFile } from "@/lib/imageCompression";
import { BankAccount, PaymentMethodConfig } from "@/types/transport";

export function AdminPaymentSettingsPanel() {
  const {
    bankAccounts,
    paymentMethods,
    addBankAccount,
    updateBankAccount,
    deleteBankAccount,
    updatePaymentMethod,
    togglePaymentMethodActive,
  } = useSchoolBus();

  // حالة إضافة/تعديل بنك
  const [editingBank, setEditingBank] = useState<BankAccount | null>(null);
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [iban, setIban] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [active, setActive] = useState(true);
  const [bankFeedback, setBankFeedback] = useState("");

  // حالة تعديل طريقة دفع
  const [editingMethod, setEditingMethod] = useState<PaymentMethodConfig | null>(
    null
  );
  const [methodLabel, setMethodLabel] = useState("");
  const [methodDesc, setMethodDesc] = useState("");
  const [methodDetails, setMethodDetails] = useState("");
  const [methodRequiresReceipt, setMethodRequiresReceipt] = useState(false);

  const resetBankForm = () => {
    setEditingBank(null);
    setBankName("");
    setAccountHolder("");
    setAccountNumber("");
    setIban("");
    setLogoUrl(undefined);
    setActive(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 400,
        quality: 0.7,
        maxBytes: 80 * 1024,
      });
      setLogoUrl(compressed.dataUrl);
    } catch {
      setBankFeedback("تعذر معالجة صورة الشعار، جرب صورة أخرى.");
    }
  };

  const handleBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !accountHolder.trim()) {
      setBankFeedback("يرجى إدخال اسم البنك واسم صاحب الحساب.");
      return;
    }

    if (editingBank) {
      updateBankAccount({
        ...editingBank,
        bankName: bankName.trim(),
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        iban: iban.trim().toUpperCase().replace(/\s+/g, ""),
        logoUrl,
        active,
      });
      setBankFeedback("تم تحديث بيانات الحساب البنكي.");
    } else {
      addBankAccount({
        bankName: bankName.trim(),
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.trim(),
        iban: iban.trim().toUpperCase().replace(/\s+/g, ""),
        logoUrl,
        active,
      });
      setBankFeedback("تم إضافة الحساب البنكي الجديد.");
    }

    resetBankForm();
    setTimeout(() => setBankFeedback(""), 3500);
  };

  const startEditBank = (bank: BankAccount) => {
    setEditingBank(bank);
    setBankName(bank.bankName);
    setAccountHolder(bank.accountHolder);
    setAccountNumber(bank.accountNumber);
    setIban(bank.iban);
    setLogoUrl(bank.logoUrl);
    setActive(bank.active);
  };

  const startEditMethod = (method: PaymentMethodConfig) => {
    setEditingMethod(method);
    setMethodLabel(method.label);
    setMethodDesc(method.description);
    setMethodDetails(method.details ?? "");
    setMethodRequiresReceipt(Boolean(method.requiresReceipt));
  };

  const handleSaveMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMethod) return;
    updatePaymentMethod({
      ...editingMethod,
      label: methodLabel.trim() || editingMethod.label,
      description: methodDesc.trim(),
      details: methodDetails.trim() || undefined,
      requiresReceipt: methodRequiresReceipt,
    });
    setEditingMethod(null);
  };

  return (
    <div className="space-y-6">
      {/* إدارة الحسابات البنكية */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              الحسابات البنكية وشعارات البنوك
            </h2>
            <p className="text-xs text-slate-500">
              صلاحية الإدارة العليا: إضافة وتعديل وحذف الحسابات البنكية وضبط شعار كل بنك.
            </p>
          </div>
          {bankFeedback && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {bankFeedback}
            </span>
          )}
        </div>

        <form
          onSubmit={handleBankSubmit}
          className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                اسم البنك
              </label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="مثال: مصرف الراجحي"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                اسم صاحب الحساب
              </label>
              <input
                type="text"
                required
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="اسم المدرسة أو المؤسسة"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                رقم الحساب
              </label>
              <input
                type="text"
                dir="ltr"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="1234567890"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                رقم الآيبان (IBAN)
              </label>
              <input
                type="text"
                dir="ltr"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                placeholder="SA00..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]">
                <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                <span>{logoUrl ? "تغيير شعار البنك" : "إرفاق شعار البنك"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </label>

              {logoUrl && (
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1">
                  <img
                    src={logoUrl}
                    alt="شعار"
                    className="h-6 w-6 rounded-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoUrl(undefined)}
                    className="text-red-600 hover:text-red-800"
                    title="إزالة الشعار"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1B5DA6]"
                />
                <span>حساب نشط</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              {editingBank && (
                <button
                  type="button"
                  onClick={resetBankForm}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                >
                  إلغاء
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white hover:bg-[#154A85]"
              >
                {editingBank ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{editingBank ? "حفظ التعديل" : "إضافة بنك"}</span>
              </button>
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bankAccounts.map((bank) => (
            <div
              key={bank.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  {bank.logoUrl ? (
                    <img
                      src={bank.logoUrl}
                      alt={bank.bankName}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="h-5 w-5 text-[#1B5DA6]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#111827]">
                      {bank.bankName}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        bank.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {bank.active ? "نشط" : "متوقف"}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    {bank.accountHolder}
                  </p>
                  <p dir="ltr" className="truncate text-right text-[11px] text-slate-600 tabular-nums">
                    {bank.iban || bank.accountNumber}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startEditBank(bank)}
                  className="rounded-lg border border-slate-200 p-1.5 text-[#1B5DA6] hover:bg-[#EFF6FF]"
                  title="تعديل"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteBankAccount(bank.id)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                  title="حذف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* إدارة طرق الدفع */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-[#111827]">طرق الدفع المتاحة</h2>
          <p className="text-xs text-slate-500">
            تفعيل أو إيقاف طرق الدفع وتعديل وصفها الظاهر لولي الأمر عند الاشتراك.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {paymentMethods.map((method) => (
            <div
              key={method.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#111827]">
                    {method.label}
                  </h3>
                  <button
                    type="button"
                    onClick={() => togglePaymentMethodActive(method.id)}
                    className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                      method.active
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    }`}
                  >
                    {method.active ? "مفعّلة" : "معطّلة"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-500">{method.description}</p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => startEditMethod(method)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-[11px] font-bold text-[#111827] hover:border-[#1B5DA6]"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>تعديل</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* نافذة تعديل طريقة الدفع */}
      {editingMethod && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEditingMethod(null)}
        >
          <form
            onSubmit={handleSaveMethod}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                تعديل طريقة الدفع
              </h3>
              <button
                type="button"
                onClick={() => setEditingMethod(null)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                الاسم الظاهر
              </label>
              <input
                type="text"
                required
                value={methodLabel}
                onChange={(e) => setMethodLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                الوصف
              </label>
              <textarea
                rows={2}
                value={methodDesc}
                onChange={(e) => setMethodDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                تفاصيل إضافية (اختياري)
              </label>
              <input
                type="text"
                value={methodDetails}
                onChange={(e) => setMethodDetails(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#111827]">
              <input
                type="checkbox"
                checked={methodRequiresReceipt}
                onChange={(e) => setMethodRequiresReceipt(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#1B5DA6]"
              />
              <span>تتطلب إرفاق إيصال تحويل</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingMethod(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                حفظ التغييرات
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
