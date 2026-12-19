"use client";

import React, { useMemo, useState } from "react";
import { Check, Eye, FileText, Printer, Trash2, Upload, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { getRiyadhDateISO } from "@/lib/dateTime";
import { compressImageFile } from "@/lib/imageCompression";

type ReportPeriod = "all" | "daily" | "weekly" | "monthly" | "yearly";

function getDateDaysAgoISO(baseDateISO: string, daysAgo: number): string {
  const d = new Date(`${baseDateISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function AdminExpensesPanel() {
  const { bankAccounts, buses, expenses, settings, addExpense, deleteExpense } =
    useSchoolBus();

  const todayISO = getRiyadhDateISO();
  const [amount, setAmount] = useState("");
  const [bankId, setBankId] = useState(bankAccounts[0]?.id ?? "");
  const [date, setDate] = useState(todayISO);
  const [busPlateNumber, setBusPlateNumber] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [note, setNote] = useState("");
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // فلاتر الطباعة والعرض
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>("monthly");
  const [filterDate, setFilterDate] = useState(todayISO);
  const [filterMonth, setFilterMonth] = useState(todayISO.slice(0, 7));
  const [filterYear, setFilterYear] = useState(todayISO.slice(0, 4));

  const filteredExpenses = useMemo(() => {
    const list = expenses ?? [];
    if (reportPeriod === "all") return list;
    if (reportPeriod === "daily") {
      return list.filter((e) => e.date === filterDate);
    }
    if (reportPeriod === "weekly") {
      const startISO = getDateDaysAgoISO(filterDate, 6);
      return list.filter((e) => e.date >= startISO && e.date <= filterDate);
    }
    if (reportPeriod === "monthly") {
      return list.filter((e) => e.date.startsWith(filterMonth));
    }
    if (reportPeriod === "yearly") {
      return list.filter((e) => e.date.startsWith(filterYear));
    }
    return list;
  }, [expenses, reportPeriod, filterDate, filterMonth, filterYear]);

  const totalExpenses = useMemo(() => {
    return filteredExpenses.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    );
  }, [filteredExpenses]);

  const periodLabel = useMemo(() => {
    if (reportPeriod === "all") return "جميع الفترات";
    if (reportPeriod === "daily") return `يومي — ${filterDate}`;
    if (reportPeriod === "weekly") {
      const startISO = getDateDaysAgoISO(filterDate, 6);
      return `أسبوعي — من ${startISO} إلى ${filterDate}`;
    }
    if (reportPeriod === "monthly") return `شهري — ${filterMonth}`;
    return `سنوي — ${filterYear}`;
  }, [reportPeriod, filterDate, filterMonth, filterYear]);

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
      busPlateNumber: busPlateNumber.trim() || undefined,
      invoiceNumber: invoiceNumber.trim() || undefined,
      receiptImageUrl: receiptUrl,
    });

    setAmount("");
    setNote("");
    setBusPlateNumber("");
    setInvoiceNumber("");
    setReceiptUrl(undefined);
    setDate(getRiyadhDateISO());
    setFeedback("تم حفظ المصروف وخصمه من رصيد البنك مباشرةً.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const handlePrintExpenses = () => {
    const rowsHtml = filteredExpenses
      .map(
        (exp) => `
        <tr>
          <td>${exp.date}</td>
          <td>${exp.bankName}</td>
          <td>${exp.busPlateNumber || "عام"}</td>
          <td>${exp.invoiceNumber || "—"}</td>
          <td>${exp.note}</td>
          <td style="font-weight:bold;color:#E85D2A">${exp.amount.toLocaleString("en-US")} ر.س</td>
        </tr>`
      )
      .join("");

    const printWindow = window.open("", "_blank", "width=1000,height=750");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8" />
          <title>تقرير المصروفات - ${periodLabel}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; direction: rtl; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1B5DA6; padding-bottom: 14px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; color: #1B5DA6; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
            th, td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: right; }
            th { background: #F1F5F9; font-weight: bold; }
            .summary { margin-top: 18px; display: flex; justify-content: space-between; background: #FFF7ED; border: 1px solid #FDBA74; border-radius: 8px; padding: 12px 16px; font-size: 13px; }
            .footer { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; border-top: 1px solid #CBD5E1; padding-top: 16px; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>${settings.schoolName}</h1>
              <p>${settings.address ?? ""} | الإدارة: ${settings.fleetSupervisorPhone} | المحاسبة: ${settings.accountingPhone}</p>
            </div>
            <div style="text-align:left">
              <strong>تقرير سجل المصروفات</strong>
              <p>${periodLabel}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الحساب البنكي</th>
                <th>رقم لوحة الباص</th>
                <th>رقم الفاتورة</th>
                <th>البيان / الملاحظات</th>
                <th>المبلغ</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || `<tr><td colspan="6" style="text-align:center">لا توجد مصروفات مسجلة في هذه الفترة.</td></tr>`}
            </tbody>
          </table>

          <div class="summary">
            <span>عدد السجلات: <strong>${filteredExpenses.length}</strong></span>
            <span>إجمالي المصروفات: <strong style="color:#E85D2A">${totalExpenses.toLocaleString("en-US")} ر.س</strong></span>
          </div>

          <div class="footer">
            <div>توقيع المحاسب: ______________________</div>
            <div>اعتماد المدير العام: ______________________</div>
            <div>تاريخ الطباعة: ${todayISO}</div>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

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

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم لوحة الباص
            </label>
            <select
              value={busPlateNumber}
              onChange={(e) => setBusPlateNumber(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#111827] focus:border-[#1B5DA6] focus:outline-none"
            >
              <option value="">عام / غير مرتبط بباص</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.plateNumber || bus.busNumber}>
                  {bus.busNumber} — {bus.plateNumber}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم الفاتورة
            </label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="مثال: INV-1042"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold tabular-nums focus:border-[#1B5DA6] focus:outline-none"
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
              <span>{receiptUrl ? "تم إرفاق فاتورة" : "إرفاق صورة"}</span>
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#111827]">
              سجل المصروفات ({filteredExpenses.length})
            </h3>
            <p className="text-[11px] text-slate-500">{periodLabel}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportPeriod}
              onChange={(e) => setReportPeriod(e.target.value as ReportPeriod)}
              className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]"
            >
              <option value="daily">يومي</option>
              <option value="weekly">أسبوعي</option>
              <option value="monthly">شهري</option>
              <option value="yearly">سنوي</option>
              <option value="all">الكل</option>
            </select>

            {(reportPeriod === "daily" || reportPeriod === "weekly") && (
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="rounded-full border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
              />
            )}

            {reportPeriod === "monthly" && (
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-full border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
              />
            )}

            {reportPeriod === "yearly" && (
              <input
                type="number"
                min="2020"
                max="2040"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="w-24 rounded-full border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
              />
            )}

            <span className="rounded-full bg-[#FFF7ED] px-3 py-1.5 text-xs font-bold text-[#E85D2A] tabular-nums">
              الإجمالي: {totalExpenses.toLocaleString("en-US")} ر.س
            </span>

            <button
              type="button"
              onClick={handlePrintExpenses}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة السجل</span>
            </button>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="rounded-xl bg-[#F8FAFC] py-8 text-center text-xs text-slate-500">
            لا توجد مصروفات مسجلة في الفترة المختارة.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">التاريخ</th>
                  <th className="py-2.5 px-3 font-semibold">الحساب البنكي</th>
                  <th className="py-2.5 px-3 font-semibold">لوحة الباص</th>
                  <th className="py-2.5 px-3 font-semibold">رقم الفاتورة</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ</th>
                  <th className="py-2.5 px-3 font-semibold">البيان / الملاحظات</th>
                  <th className="py-2.5 px-3 font-semibold">الفاتورة</th>
                  <th className="py-2.5 px-3 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-3 tabular-nums text-slate-600">
                      {exp.date}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#111827]">
                      {exp.bankName}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium">
                      {exp.busPlateNumber || "عام"}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-slate-600">
                      {exp.invoiceNumber || "—"}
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
