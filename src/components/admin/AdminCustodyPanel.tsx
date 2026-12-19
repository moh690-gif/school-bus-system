"use client";

import React, { useMemo, useState } from "react";
import { Check, Edit3, Printer, Trash2, Upload, User, X } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { getRiyadhDateISO } from "@/lib/dateTime";
import { compressImageFile } from "@/lib/imageCompression";
import { CustodyRecord } from "@/types/transport";

export function AdminCustodyPanel() {
  const {
    bankAccounts,
    buses,
    custodies,
    settings,
    addCustody,
    settleCustody,
    deleteCustody,
  } = useSchoolBus();

  const [recipientName, setRecipientName] = useState("");
  const [amount, setAmount] = useState("");
  const [bankId, setBankId] = useState(bankAccounts[0]?.id ?? "");
  const [givenDate, setGivenDate] = useState(getRiyadhDateISO());
  const [busPlateNumber, setBusPlateNumber] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");

  // نافذة التسوية
  const [settling, setSettling] = useState<CustodyRecord | null>(null);
  const [returnedAmount, setReturnedAmount] = useState("0");
  const [settledDate, setSettledDate] = useState(getRiyadhDateISO());
  const [settlementNote, setSettlementNote] = useState("");
  const [settleBusPlate, setSettleBusPlate] = useState("");
  const [settleInvoiceNum, setSettleInvoiceNum] = useState("");
  const [invoiceUrls, setInvoiceUrls] = useState<string[]>([]);

  // نافذة الكشف الفردي لشخص محدد
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);

  const currentMonth = getRiyadhDateISO().slice(0, 7);
  const [reportMonth, setReportMonth] = useState(currentMonth);

  const monthCustodies = useMemo(() => {
    return (custodies ?? []).filter((c) => c.givenDate.startsWith(reportMonth));
  }, [custodies, reportMonth]);

  const personCustodies = useMemo(() => {
    if (!selectedPerson) return [];
    return (custodies ?? []).filter(
      (c) => c.recipientName.trim() === selectedPerson.trim()
    );
  }, [custodies, selectedPerson]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!recipientName.trim() || !numericAmount || numericAmount <= 0 || !bankId) {
      setFeedback("يرجى تعبئة اسم المستلم والمبلغ والبنك.");
      return;
    }

    addCustody({
      recipientName: recipientName.trim(),
      amount: numericAmount,
      bankId,
      givenDate,
      note: note.trim() || undefined,
      busPlateNumber: busPlateNumber.trim() || undefined,
      invoiceNumber: invoiceNumber.trim() || undefined,
    });

    setRecipientName("");
    setAmount("");
    setBusPlateNumber("");
    setInvoiceNumber("");
    setNote("");
    setGivenDate(getRiyadhDateISO());
    setFeedback("تم تسليم العهدة وحفظها بنجاح.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const openSettleModal = (item: CustodyRecord) => {
    setSettling(item);
    setReturnedAmount(String(item.remainingReturnedAmount ?? 0));
    setSettledDate(item.settledDate ?? getRiyadhDateISO());
    setSettlementNote(item.settlementNote ?? "");
    setSettleBusPlate(item.busPlateNumber ?? "");
    setSettleInvoiceNum(item.invoiceNumber ?? "");
    setInvoiceUrls(item.invoiceImageUrls ?? []);
  };

  const handleUploadInvoice = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 900,
        quality: 0.6,
        maxBytes: 120 * 1024,
      });
      setInvoiceUrls((prev) => [...prev, compressed.dataUrl]);
    } catch {
      // ignore
    }
  };

  const handleSaveSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settling) return;
    settleCustody({
      custodyId: settling.id,
      remainingReturnedAmount: Number(returnedAmount) || 0,
      settledDate,
      settlementNote: settlementNote.trim() || undefined,
      busPlateNumber: settleBusPlate.trim() || undefined,
      invoiceNumber: settleInvoiceNum.trim() || undefined,
      invoiceImageUrls: invoiceUrls,
    });
    setSettling(null);
    setFeedback("تمت تسوية العهدة وتحديث رصيد البنك بنجاح.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const printCustodyList = (
    title: string,
    subtitle: string,
    list: CustodyRecord[]
  ) => {
    const totalGiven = list.reduce((s, c) => s + c.amount, 0);
    const totalSpent = list.reduce(
      (s, c) => s + (c.status === "settled" ? c.spentAmount ?? 0 : c.amount),
      0
    );
    const totalReturned = list.reduce(
      (s, c) => s + (c.status === "settled" ? c.remainingReturnedAmount ?? 0 : 0),
      0
    );

    const rowsHtml = list
      .map(
        (c) => `
        <tr>
          <td>${c.recipientName}</td>
          <td>${c.bankName}</td>
          <td>${c.givenDate}</td>
          <td>${c.busPlateNumber || "عام"}</td>
          <td>${c.invoiceNumber || "—"}</td>
          <td>${c.note || c.settlementNote || "—"}</td>
          <td>${c.amount.toLocaleString("en-US")} ر.س</td>
          <td>${c.status === "settled" ? (c.spentAmount ?? 0).toLocaleString("en-US") + " ر.س" : "—"}</td>
          <td>${c.status === "settled" ? (c.remainingReturnedAmount ?? 0).toLocaleString("en-US") + " ر.س" : "—"}</td>
          <td>${c.status === "settled" ? "مُسوّاة" : "قيد التسوية"}</td>
        </tr>`
      )
      .join("");

    const printWindow = window.open("", "_blank", "width=1100,height=750");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8" />
          <title>${title} - ${subtitle}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; direction: rtl; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1B5DA6; padding-bottom: 14px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; color: #1B5DA6; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px; }
            th, td { border: 1px solid #CBD5E1; padding: 7px 8px; text-align: right; }
            th { background: #F1F5F9; font-weight: bold; }
            .summary { display: flex; gap: 12px; margin-top: 18px; }
            .box { flex: 1; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; text-align: center; font-size: 12px; }
            .box strong { display: block; font-size: 16px; margin-top: 4px; color: #111827; }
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
              <strong>${title}</strong>
              <p>${subtitle}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>المستلم</th>
                <th>البنك</th>
                <th>تاريخ التسليم</th>
                <th>لوحة الباص</th>
                <th>رقم الفاتورة</th>
                <th>البيان / الملاحظات</th>
                <th>المبلغ المسلّم</th>
                <th>المصروف الفعلي</th>
                <th>المتبقي المُرجَع</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || `<tr><td colspan="10" style="text-align:center">لا توجد عُهد مسجلة.</td></tr>`}
            </tbody>
          </table>

          <div class="summary">
            <div class="box">إجمالي العُهد المسلّمة<strong>${totalGiven.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي المصروف الفعلي<strong>${totalSpent.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي المتبقي المُرجَع<strong>${totalReturned.toLocaleString("en-US")} ر.س</strong></div>
          </div>

          <div class="footer">
            <div>توقيع المستلم: ______________________</div>
            <div>توقيع المحاسب: ______________________</div>
            <div>اعتماد المدير العام: ______________________</div>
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
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              تسليم عهدة مالية جديدة
            </h2>
            <p className="text-xs text-slate-500">
              تُخصم مباشرة من رصيد البنك المختار، وتبقى «قيد التسوية» حتى إحضار الفواتير.
            </p>
          </div>
          {feedback && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              {feedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              اسم المستلم
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="مثال: أحمد العتيبي"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              مبلغ العهدة (ر.س)
            </label>
            <input
              type="number"
              min="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مثال: 1000"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              البنك المسحوب منه
            </label>
            <select
              value={bankId}
              onChange={(e) => setBankId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {bankAccounts.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              تاريخ تسليم العهدة
            </label>
            <input
              type="date"
              required
              value={givenDate}
              onChange={(e) => setGivenDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم لوحة الباص
            </label>
            <select
              value={busPlateNumber}
              onChange={(e) => setBusPlateNumber(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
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
              رقم الفاتورة (إن وجد)
            </label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="مثال: INV-205"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              ملاحظات / الغرض من العهدة
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: مشتريات صيانة أو وقود"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5DA6] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#154A85]"
          >
            <Check className="h-4 w-4" />
            <span>حفظ وتسليم العهدة</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#111827]">
            سجل العُهد المالية ({(custodies ?? []).length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={reportMonth}
              onChange={(e) => setReportMonth(e.target.value)}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                printCustodyList(
                  "تقرير العُهد المالية الشهري",
                  `شهر: ${reportMonth}`,
                  monthCustodies
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B5DA6]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>تصدير تقرير العُهد PDF</span>
            </button>
          </div>
        </div>

        {(custodies ?? []).length === 0 ? (
          <p className="rounded-xl bg-[#F8FAFC] py-8 text-center text-xs text-slate-500">
            لا توجد عُهد مسجلة حتى الآن.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">المستلم</th>
                  <th className="py-2.5 px-3 font-semibold">البنك</th>
                  <th className="py-2.5 px-3 font-semibold">التاريخ</th>
                  <th className="py-2.5 px-3 font-semibold">لوحة الباص</th>
                  <th className="py-2.5 px-3 font-semibold">الفاتورة</th>
                  <th className="py-2.5 px-3 font-semibold">المبلغ</th>
                  <th className="py-2.5 px-3 font-semibold">المتبقي المُرجَع</th>
                  <th className="py-2.5 px-3 font-semibold">الحالة</th>
                  <th className="py-2.5 px-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(custodies ?? []).map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-3 font-bold text-[#111827]">
                      {item.recipientName}
                      {item.note && (
                        <p className="text-[10px] font-normal text-slate-500">
                          {item.note}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-700">{item.bankName}</td>
                    <td className="py-3 px-3 tabular-nums text-slate-600">
                      {item.givenDate}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {item.busPlateNumber || "عام"}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-slate-600">
                      {item.invoiceNumber || "—"}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#111827] tabular-nums">
                      {item.amount.toLocaleString("en-US")} ر.س
                    </td>
                    <td className="py-3 px-3 font-semibold text-emerald-700 tabular-nums">
                      {item.status === "settled"
                        ? `${(item.remainingReturnedAmount ?? 0).toLocaleString("en-US")} ر.س`
                        : "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.status === "settled"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#FFF7ED] text-[#E85D2A]"
                        }`}
                      >
                        {item.status === "settled" ? "مُسوّاة" : "قيد التسوية"}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedPerson(item.recipientName)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#111827] hover:bg-slate-50"
                          title="عرض وطباعة كشف هذا الشخص فقط"
                        >
                          <User className="h-3 w-3 text-[#1B5DA6]" />
                          <span>كشف فردي</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openSettleModal(item)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#1B5DA6]/30 bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1B5DA6]"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>{item.status === "settled" ? "تعديل" : "تسوية"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCustody(item.id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          title="حذف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* نافذة الكشف الفردي لكل شخص على حدة */}
      {selectedPerson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedPerson(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  تصفية العُهد الفردية: {selectedPerson}
                </h3>
                <p className="text-xs text-slate-500">
                  كشف مستقل بجميع العُهد والفواتير المسجلة باسم هذا الموظف ({personCustodies.length}).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printCustodyList(
                      "كشف تصفية عهدة فردي",
                      `المستلم: ${selectedPerson}`,
                      personCustodies
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>طباعة كشف {selectedPerson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPerson(null)}
                  className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {personCustodies.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#111827]">
                      تاريخ التسليم: {c.givenDate} — {c.bankName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        c.status === "settled"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#FFF7ED] text-[#E85D2A]"
                      }`}
                    >
                      {c.status === "settled" ? "مُسوّاة" : "قيد التسوية"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
                    <div>
                      <span className="text-slate-500">المبلغ المسلّم:</span>{" "}
                      <strong className="tabular-nums">
                        {c.amount.toLocaleString("en-US")} ر.س
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">لوحة الباص:</span>{" "}
                      <strong>{c.busPlateNumber || "عام"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">رقم الفاتورة:</span>{" "}
                      <strong className="tabular-nums">
                        {c.invoiceNumber || "—"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">المتبقي المُرجَع:</span>{" "}
                      <strong className="text-emerald-700 tabular-nums">
                        {c.status === "settled"
                          ? `${(c.remainingReturnedAmount ?? 0).toLocaleString("en-US")} ر.س`
                          : "—"}
                      </strong>
                    </div>
                  </div>
                  {(c.note || c.settlementNote) && (
                    <p className="text-[11px] text-slate-600">
                      البيان: {c.note || ""} {c.settlementNote ? `| التسوية: ${c.settlementNote}` : ""}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* نافذة تسوية العهدة */}
      {settling && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSettling(null)}
        >
          <form
            onSubmit={handleSaveSettlement}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                تسوية عهدة: {settling.recipientName}
              </h3>
              <button
                type="button"
                onClick={() => setSettling(null)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F4F5F7] p-3 text-xs flex justify-between">
              <span className="text-slate-600">قيمة العهدة المسلّمة:</span>
              <strong className="tabular-nums">
                {settling.amount.toLocaleString("en-US")} ر.س
              </strong>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  رقم لوحة الباص
                </label>
                <select
                  value={settleBusPlate}
                  onChange={(e) => setSettleBusPlate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">عام</option>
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
                  value={settleInvoiceNum}
                  onChange={(e) => setSettleInvoiceNum(e.target.value)}
                  placeholder="مثال: INV-205"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                المبلغ المتبقي المُرجَع للبنك (ر.س)
              </label>
              <input
                type="number"
                min="0"
                max={settling.amount}
                value={returnedAmount}
                onChange={(e) => setReturnedAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums"
              />
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                المصروف الفعلي المحسوب:{" "}
                <strong>
                  {Math.max(0, settling.amount - (Number(returnedAmount) || 0)).toLocaleString(
                    "en-US"
                  )}{" "}
                  ر.س
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                تاريخ إحضار الفواتير والتسوية
              </label>
              <input
                type="date"
                required
                value={settledDate}
                onChange={(e) => setSettledDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                ملاحظات التسوية
              </label>
              <input
                type="text"
                value={settlementNote}
                onChange={(e) => setSettlementNote(e.target.value)}
                placeholder="مثال: تم تسليم 3 فواتير وإرجاع المتبقي"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]">
                <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
                <span>إرفاق صورة فاتورة ({invoiceUrls.length})</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={handleUploadInvoice}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettling(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                حفظ واعتماد التسوية
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
