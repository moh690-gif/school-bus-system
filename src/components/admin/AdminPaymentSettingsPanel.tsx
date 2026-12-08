"use client";

import React, { useState } from "react";
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Edit3,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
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

  // Bank form state
  const [bankFormOpen, setBankFormOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<BankAccount | null>(null);
  const [bankName, setBankName] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [iban, setIban] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Payment method edit state
  const [editingMethod, setEditingMethod] =
    useState<PaymentMethodConfig | null>(null);
  const [methodLabel, setMethodLabel] = useState("");
  const [methodDesc, setMethodDesc] = useState("");
  const [methodDetails, setMethodDetails] = useState("");
  const [methodRequiresReceipt, setMethodRequiresReceipt] = useState(true);

  const openAddBank = () => {
    setEditingBank(null);
    setBankName("");
    setAccountHolder("");
    setAccountNumber("");
    setIban("");
    setBankFormOpen(true);
  };

  const openEditBank = (bank: BankAccount) => {
    setEditingBank(bank);
    setBankName(bank.bankName);
    setAccountHolder(bank.accountHolder);
    setAccountNumber(bank.accountNumber);
    setIban(bank.iban);
    setBankFormOpen(true);
  };

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !iban.trim()) return;

    if (editingBank) {
      updateBankAccount({
        ...editingBank,
        bankName,
        accountHolder,
        accountNumber,
        iban,
      });
    } else {
      addBankAccount({
        bankName,
        accountHolder,
        accountNumber,
        iban,
        active: true,
      });
    }
    setBankFormOpen(false);
  };

  const handleCopyIban = (id: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openEditMethod = (method: PaymentMethodConfig) => {
    setEditingMethod(method);
    setMethodLabel(method.label);
    setMethodDesc(method.description);
    setMethodDetails(method.details || "");
    setMethodRequiresReceipt(method.requiresReceipt);
  };

  const handleSaveMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMethod || !methodLabel.trim()) return;
    updatePaymentMethod({
      ...editingMethod,
      label: methodLabel,
      description: methodDesc,
      details: methodDetails.trim() || undefined,
      requiresReceipt: methodRequiresReceipt,
    });
    setEditingMethod(null);
  };

  return (
    <div className="space-y-6">
      {/* 1. Bank Accounts Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#1B5DA6]" />
            <div>
              <h2 className="text-base font-bold text-[#0A192F]">
                الحسابات البنكية المعتمدة ({bankAccounts.length})
              </h2>
              <p className="text-xs text-slate-500">
                تظهر جميع البنوك النشطة لولي الأمر في صفحة الاشتراك وبوابة ولي الأمر.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAddBank}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-4 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إضافة بنك جديد</span>
          </button>
        </div>

        {bankFormOpen && (
          <form
            onSubmit={handleSaveBank}
            className="rounded-2xl border border-[#1B5DA6] bg-[#F8FAFC] p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-[#0A192F]">
                {editingBank ? "تعديل بيانات الحساب البنكي" : "إضافة حساب بنكي جديد"}
              </h3>
              <button
                type="button"
                onClick={() => setBankFormOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم البنك
                </label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="مثال: مصرف الراجحي / البنك الأهلي / الإنماء"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم المستفيد (صاحب الحساب)
                </label>
                <input
                  type="text"
                  required
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="مدارس الإبداع في التطوير للنقل التعليمي"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  رقم الحساب
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="608010167519"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-right text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  رقم الآيبان (IBAN)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={iban}
                  onChange={(e) => setIban(e.target.value.toUpperCase())}
                  placeholder="SA0380000000608010167519"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-right text-xs font-bold tabular-nums uppercase focus:border-[#1B5DA6] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBankFormOpen(false)}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A192F]"
              >
                حفظ الحساب البنكي
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {bankAccounts.map((bank) => (
            <div
              key={bank.id}
              className={`rounded-2xl border p-4 space-y-2.5 transition-colors ${
                bank.active
                  ? "border-slate-200 bg-[#F8FAFC]"
                  : "border-slate-200 bg-slate-100/70 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0A192F]">
                      {bank.bankName}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        bank.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {bank.active ? "نشط" : "معطّل"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {bank.accountHolder}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateBankAccount({ ...bank, active: !bank.active })
                    }
                    className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#1B5DA6]"
                  >
                    {bank.active ? "إيقاف" : "تفعيل"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditBank(bank)}
                    className="rounded-full border border-slate-300 bg-white p-1.5 text-slate-700 hover:border-[#1B5DA6]"
                    aria-label="تعديل"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBankAccount(bank.id)}
                    className="rounded-full border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                    aria-label="حذف"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                {bank.accountNumber && (
                  <p className="text-slate-600 tabular-nums">
                    رقم الحساب: <strong>{bank.accountNumber}</strong>
                  </p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#1B5DA6] break-all">
                    {bank.iban}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyIban(bank.id, bank.iban)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-bold text-[#1B5DA6]"
                  >
                    {copiedId === bank.id ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>نُسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Payment Methods Section (Apple Pay, Mada, STC Pay, Bank, Cash, Deferred) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
          <CreditCard className="h-5 w-5 text-[#E85D2A]" />
          <div>
            <h2 className="text-base font-bold text-[#0A192F]">
              بوابات وطرق الدفع (Apple Pay، مدى، STC Pay، التحويل، الكاش)
            </h2>
            <p className="text-xs text-slate-500">
              فعّل أو عطّل أي وسيلة دفع وعدّل تعليماتها وروابطها لتنعكس فوراً في صفحة الاشتراك.
            </p>
          </div>
        </div>

        {editingMethod && (
          <form
            onSubmit={handleSaveMethod}
            className="rounded-2xl border border-[#1B5DA6] bg-[#F8FAFC] p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-[#0A192F]">
                تعديل وسيلة الدفع: {editingMethod.label}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMethod(null)}
                className="text-slate-500 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  اسم الوسيلة الظاهر لولي الأمر
                </label>
                <input
                  type="text"
                  required
                  value={methodLabel}
                  onChange={(e) => setMethodLabel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  تفاصيل إضافية (رقم STC Pay / رابط الدفع / ملاحظة)
                </label>
                <input
                  type="text"
                  value={methodDetails}
                  onChange={(e) => setMethodDetails(e.target.value)}
                  placeholder="مثال: رقم محفظة STC Pay أو رابط السداد"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                وصف الوسيلة
              </label>
              <input
                type="text"
                value={methodDesc}
                onChange={(e) => setMethodDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={methodRequiresReceipt}
                onChange={(e) => setMethodRequiresReceipt(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#1B5DA6]"
              />
              <span>إلزام ولي الأمر برفع صورة إيصال السداد عند اختيار هذه الوسيلة</span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMethod(null)}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A192F]"
              >
                حفظ التعديل
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 overflow-hidden">
          {paymentMethods.map((method) => (
            <div
              key={method.id}
              className="flex flex-col justify-between gap-3 bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#0A192F]">
                    {method.label}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      method.active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {method.active ? "مفعّل" : "معطّل"}
                  </span>
                  {method.requiresReceipt && (
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1B5DA6]">
                      يتطلب إيصال
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{method.description}</p>
                {method.details && (
                  <p className="text-xs font-semibold text-[#1B5DA6]">
                    {method.details}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditMethod(method)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-[#0A192F] hover:border-[#1B5DA6]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePaymentMethodActive(method.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                    method.active
                      ? "border border-red-200 bg-white text-red-700 hover:bg-red-50"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {method.active ? "تعطيل" : "تفعيل"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
