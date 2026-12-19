"use client";

import React, { useState } from "react";
import { Check, Eye, FileText, Trash2, Upload, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { getRiyadhDateISO } from "@/lib/dateTime";
import { compressImageFile } from "@/lib/imageCompression";

export function AdminExpensesPanel() {
  const { bankAccounts, expenses, addExpense, deleteExpense } = useSchoolBus();

  const [amount, setAmount] = useState("");
  const [bankId, setBankId] = useState(bankAccounts[0]?.id ?? "");
  const [date, setDate] = useState(getRiyadhDateISO());
  const [note, setNote] = useState("");
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 900,
        quality: 0.6,
        maxBytes: 120 * 1024,
      });
      setReceiptUrl(compressed.dataUrl);
      setFeedback("تم إرفاق الفاتورة بنجاح.");
    } catch {
      setFeedback("تعذر معالجة الصورة، جرب صورة أخرى.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0 || !bankId) {
      setFeedback("يرجى إدخال مبلغ صحيح واختيار الحساب البنكي.");
      return;
    }

    addExpense({
      amount: numericAmount,
      bankId,
      date,
      note: note.trim() || "مصروف تشغيلي",
      receiptImageUrl: receiptUrl,
    });

    setAmount("");
    setNote("");
    setReceiptUrl(undefined);
    setDate(getRiyadhDateISO());
    setFeedback("تم حفظ المصروف وخصمه من رصيد البنك مباشرةً.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const totalExpenses = (expenses ?? []).reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              تسجيل مصروف جديد
            </h2>
            <p className="text-xs text-slate-500">
              يُحفظ مباشرةً في قاعدة البيانات ويُخصم تلقائياً من رصيد البنك المختار.
            </p>
          </div>
          {feedback && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              المبلغ (ر.س)
            </label>
            <input
              type="number"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مثال: 450"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              الحساب البنكي المسحوب منه
            </label>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#111827] focus:border-[#1B5DA6] focus:outline-none"
            >
              {bankAccounts.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.bankName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              تاريخ الصرف
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label className="block text-xs font-semibold text-slate-600">
              الملاحظات / البيان
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: صيانة حافلة رقم 2 أو وقود"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4 flex items-end gap-2">
            <label className="flex-1 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]">
              <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
              <span>{receiptUrl ? "تم إرفاق فاتورة" : "إرفاق فاتورة"}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
            {receiptUrl && (
              <button
                type="button"
                onClick={() => setReceiptUrl(undefined)}
                className="rounded-xl border border-red-200 p-2 text-red-700"
                title="إزالة المرفق"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#D14B1A]"
          >
            <Check className="h-4 w-4" />
            <span>حفظ المصروف</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#111827]">
            سجل المصروفات ({(expenses ?? []).length})
          </h3>
          <span className="rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#E85D2A] tabular-nums">
            الإجمالي: {totalExpenses.toLocaleString("en-US")} ر.س
          </span>
        </div>

        {(expenses ?? []).length === 0 ? (
          <p className="rounded-xl bg-[#F8FAFC] py-8 text-center text-xs text-slate-500">
            لا توجد مصروفات مسجلة حتى الآن.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">التاريخ</th>
                  <th className="py-2.5 px-3 font-semibold">الحساب البنكي</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ</th>
                  <th className="py-2.5 px-3 font-semibold">البيان / الملاحظات</th>
                  <th className="py-2.5 px-3 font-semibold">الفاتورة</th>
                  <th className="py-2.5 px-3 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(expenses ?? []).map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-3 tabular-nums text-slate-600">
                      {exp.date}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#111827]">
                      {exp.bankName}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#E85D2A] tabular-nums">
                      {exp.amount.toLocaleString("en-US")} ر.س
                    </td>
                    <td className="py-3 px-3 text-slate-700">{exp.note}</td>
                    <td className="py-3 px-3">
                      {exp.receiptImageUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewUrl(exp.receiptImageUrl!)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#1B5DA6]/30 bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-bold text-[#1B5DA6]"
                        >
                          <Eye className="h-3 w-3" />
                          <span>معاينة</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <FileText className="h-3 w-3" />
                          <span>—</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        title="حذف المصروف"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="relative max-w-lg rounded-2xl bg-white p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-2 left-2 rounded-full bg-[#111827] p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={previewUrl}
              alt="فاتورة المصروف"
              className="max-h-[75vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
