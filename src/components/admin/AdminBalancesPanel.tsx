"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  ChevronLeft,
  Printer,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { getRiyadhDateISO } from "@/lib/dateTime";
import { BankAccount } from "@/types/transport";

type PeriodType = "daily" | "monthly" | "yearly" | "custom";

function getPreviousDateLabel(
  period: PeriodType,
  dateVal: string,
  monthVal: string,
  yearVal: string,
  customStart: string
): string {
  if (period === "daily") return `ما قبل ${dateVal}`;
  if (period === "monthly") return `ما قبل شهر ${monthVal}`;
  if (period === "yearly") return `ما قبل سنة ${yearVal}`;
  return `ما قبل ${customStart}`;
}

export function AdminBalancesPanel() {
  const {
    bankAccounts,
    subscriptions,
    expenses,
    custodies,
    payrollRuns,
    settings,
  } = useSchoolBus();

  const todayISO = getRiyadhDateISO();

  // النافذة التفاعلية: "ALL" = جميع البنوك معاً، أو BankAccount معيّن
  const [selectedBankId, setSelectedBankId] = useState<string | "ALL" | null>(
    null
  );
  const [periodType, setPeriodType] = useState<PeriodType>("monthly");
  const [filterDate, setFilterDate] = useState(todayISO);
  const [filterMonth, setFilterMonth] = useState(todayISO.slice(0, 7));
  const [filterYear, setFilterYear] = useState(todayISO.slice(0, 4));
  const [customStart, setCustomStart] = useState(todayISO.slice(0, 8) + "01");
  const [customEnd, setCustomEnd] = useState(todayISO);

  // الإجماليات العامة لكل البنوك معاً
  const summary = useMemo(() => {
    const totalIncome = subscriptions.reduce(
      (sum, sub) => sum + (Number(sub.paidAmount) || 0),
      0
    );

    const totalExpenses = (expenses ?? []).reduce(
      (sum, exp) => sum + (Number(exp.amount) || 0),
      0
    );

    const totalCustodyOut = (custodies ?? []).reduce((sum, c) => {
      const amount = Number(c.amount) || 0;
      const returned =
        c.status === "settled" ? Number(c.remainingReturnedAmount) || 0 : 0;
      return sum + Math.max(0, amount - returned);
    }, 0);

    const totalPayroll = (payrollRuns ?? []).reduce(
      (sum, r) => sum + (Number(r.totalNetPaid) || 0),
      0
    );

    const totalOutflow = totalExpenses + totalCustodyOut + totalPayroll;
    const netBalance = totalIncome - totalOutflow;

    return {
      totalIncome,
      totalExpenses,
      totalCustodyOut,
      totalPayroll,
      totalOutflow,
      netBalance,
    };
  }, [subscriptions, expenses, custodies, payrollRuns]);

  // بطاقات البنوك الفردية (شاملة الرواتب المصروفة من كل بنك)
  const bankCards = useMemo(() => {
    return bankAccounts.map((bank) => {
      const bankIncome = subscriptions
        .filter((s) => s.selectedBankId === bank.id)
        .reduce((sum, s) => sum + (Number(s.paidAmount) || 0), 0);

      const bankExpenses = (expenses ?? [])
        .filter((e) => e.bankId === bank.id)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      const bankCustodyOut = (custodies ?? [])
        .filter((c) => c.bankId === bank.id)
        .reduce((sum, c) => {
          const amount = Number(c.amount) || 0;
          const returned =
            c.status === "settled" ? Number(c.remainingReturnedAmount) || 0 : 0;
          return sum + Math.max(0, amount - returned);
        }, 0);

      const bankPayroll = (payrollRuns ?? [])
        .filter((r) => r.bankId === bank.id)
        .reduce((sum, r) => sum + (Number(r.totalNetPaid) || 0), 0);

      const totalOut = bankExpenses + bankCustodyOut + bankPayroll;
      const balance = bankIncome - totalOut;

      return {
        bank,
        bankIncome,
        bankExpenses,
        bankCustodyOut,
        bankPayroll,
        totalOut,
        balance,
      };
    });
  }, [bankAccounts, subscriptions, expenses, custodies, payrollRuns]);

  // حساب نطاق التاريخ المختار
  const dateRange = useMemo(() => {
    if (periodType === "daily") {
      return {
        start: filterDate,
        end: filterDate,
        label: `يومي — ${filterDate}`,
      };
    }
    if (periodType === "monthly") {
      return {
        start: `${filterMonth}-01`,
        end: `${filterMonth}-31`,
        label: `شهري — ${filterMonth}`,
      };
    }
    if (periodType === "yearly") {
      return {
        start: `${filterYear}-01-01`,
        end: `${filterYear}-12-31`,
        label: `سنوي — ${filterYear}`,
      };
    }
    return {
      start: customStart,
      end: customEnd,
      label: `فترة اختيارية — من ${customStart} إلى ${customEnd}`,
    };
  }, [periodType, filterDate, filterMonth, filterYear, customStart, customEnd]);

  // حساب الرصيد المرحّل وحركات الفترة للبنك المختار (أو لجميع البنوك)
  const reportData = useMemo(() => {
    if (!selectedBankId) return null;

    const isAll = selectedBankId === "ALL";
    const bankObj: BankAccount | undefined = isAll
      ? undefined
      : bankAccounts.find((b) => b.id === selectedBankId);

    const { start, end } = dateRange;

    // 1. الإيرادات (من paymentHistory أو createdAt)
    let openingIncome = 0;
    let periodIncome = 0;
    const incomeEntries: Array<{ date: string; label: string; amount: number }> =
      [];

    for (const sub of subscriptions) {
      if (!isAll && sub.selectedBankId !== selectedBankId) continue;

      if (sub.paymentHistory && sub.paymentHistory.length > 0) {
        for (const p of sub.paymentHistory) {
          const pDate = (p.date || sub.createdAt || "").slice(0, 10);
          const amt = Number(p.amount) || 0;
          if (pDate < start) {
            openingIncome += amt;
          } else if (pDate >= start && pDate <= end) {
            periodIncome += amt;
            incomeEntries.push({
              date: pDate,
              label: `سداد اشتراك: ${sub.parentName} (${sub.referenceCode})`,
              amount: amt,
            });
          }
        }
      } else if (sub.paidAmount > 0) {
        const sDate = (sub.createdAt || todayISO).slice(0, 10);
        const amt = Number(sub.paidAmount) || 0;
        if (sDate < start) {
          openingIncome += amt;
        } else if (sDate >= start && sDate <= end) {
          periodIncome += amt;
          incomeEntries.push({
            date: sDate,
            label: `اشتراك: ${sub.parentName} (${sub.referenceCode})`,
            amount: amt,
          });
        }
      }
    }

    // 2. المصروفات
    let openingExpenses = 0;
    let periodExpenses = 0;
    const expenseEntries: Array<{ date: string; label: string; amount: number }> =
      [];

    for (const exp of expenses ?? []) {
      if (!isAll && exp.bankId !== selectedBankId) continue;
      const eDate = (exp.date || "").slice(0, 10);
      const amt = Number(exp.amount) || 0;
      if (eDate < start) {
        openingExpenses += amt;
      } else if (eDate >= start && eDate <= end) {
        periodExpenses += amt;
        expenseEntries.push({
          date: eDate,
          label: `${exp.note}${exp.busPlateNumber ? ` [باص: ${exp.busPlateNumber}]` : ""}${exp.invoiceNumber ? ` [فاتورة: ${exp.invoiceNumber}]` : ""}`,
          amount: amt,
        });
      }
    }

    // 3. العُهد المالية (الصافي غير المُرجَع)
    let openingCustody = 0;
    let periodCustody = 0;
    const custodyEntries: Array<{ date: string; label: string; amount: number }> =
      [];

    for (const c of custodies ?? []) {
      if (!isAll && c.bankId !== selectedBankId) continue;
      const cDate = (c.givenDate || "").slice(0, 10);
      const amount = Number(c.amount) || 0;
      const returned =
        c.status === "settled" ? Number(c.remainingReturnedAmount) || 0 : 0;
      const netOut = Math.max(0, amount - returned);

      if (cDate < start) {
        openingCustody += netOut;
      } else if (cDate >= start && cDate <= end) {
        periodCustody += netOut;
        custodyEntries.push({
          date: cDate,
          label: `عهدة: ${c.recipientName}${c.status === "settled" ? " (مُسوّاة)" : " (قيد التسوية)"}`,
          amount: netOut,
        });
      }
    }

    // 4. مسيرات الرواتب المصروفة
    let openingPayroll = 0;
    let periodPayroll = 0;
    const payrollEntries: Array<{ date: string; label: string; amount: number }> =
      [];

    for (const r of payrollRuns ?? []) {
      if (!isAll && r.bankId !== selectedBankId) continue;
      const rDate = (r.paymentDate || "").slice(0, 10);
      const amt = Number(r.totalNetPaid) || 0;
      if (rDate < start) {
        openingPayroll += amt;
      } else if (rDate >= start && rDate <= end) {
        periodPayroll += amt;
        payrollEntries.push({
          date: rDate,
          label: `مسير رواتب شهر ${r.month} (المسلّم: ${r.deliveredBy})`,
          amount: amt,
        });
      }
    }

    const openingBalance =
      openingIncome - (openingExpenses + openingCustody + openingPayroll);
    const periodOutflow = periodExpenses + periodCustody + periodPayroll;
    const closingBalance = openingBalance + periodIncome - periodOutflow;

    return {
      isAll,
      title: isAll ? "جميع البنوك والصناديق" : bankObj?.bankName ?? "حساب بنكي",
      openingBalance,
      periodIncome,
      periodExpenses,
      periodCustody,
      periodPayroll,
      periodOutflow,
      closingBalance,
      incomeEntries,
      expenseEntries,
      custodyEntries,
      payrollEntries,
    };
  }, [
    selectedBankId,
    bankAccounts,
    subscriptions,
    expenses,
    custodies,
    payrollRuns,
    dateRange,
    todayISO,
  ]);

  const handlePrintReport = () => {
    if (!reportData) return;

    const prevLabel = getPreviousDateLabel(
      periodType,
      filterDate,
      filterMonth,
      filterYear,
      customStart
    );

    const buildRows = (
      entries: Array<{ date: string; label: string; amount: number }>,
      sign: string,
      color: string
    ) =>
      entries
        .map(
          (e) => `
          <tr>
            <td>${e.date}</td>
            <td>${e.label}</td>
            <td style="font-weight:bold;color:${color}">${sign}${e.amount.toLocaleString("en-US")} ر.س</td>
          </tr>`
        )
        .join("");

    const printWindow = window.open("", "_blank", "width=1000,height=780");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8" />
          <title>تقرير مالي - ${reportData.title}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; direction: rtl; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1B5DA6; padding-bottom: 14px; margin-bottom: 18px; }
            .header h1 { margin: 0; font-size: 20px; color: #1B5DA6; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 18px; }
            .box { border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; background: #F8FAFC; font-size: 12px; text-align: center; }
            .box strong { display: block; font-size: 15px; margin-top: 4px; }
            h3 { font-size: 13px; margin: 16px 0 6px; color: #111827; border-right: 3px solid #1B5DA6; padding-right: 8px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px; }
            th, td { border: 1px solid #CBD5E1; padding: 6px 8px; text-align: right; }
            th { background: #F1F5F9; font-weight: bold; }
            .final { margin-top: 16px; background: #111827; color: #fff; border-radius: 8px; padding: 12px 16px; display: flex; justify-content: space-between; font-size: 14px; }
            .footer { margin-top: 44px; display: flex; justify-content: space-between; font-size: 12px; border-top: 1px solid #CBD5E1; padding-top: 14px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>${settings.schoolName}</h1>
              <p>${settings.address ?? ""} | الإدارة: ${settings.fleetSupervisorPhone} | المحاسبة: ${settings.accountingPhone}</p>
            </div>
            <div style="text-align:left">
              <strong>تقرير الأرصدة والتدفق المالي</strong>
              <p>${reportData.title} | ${dateRange.label}</p>
            </div>
          </div>

          <div class="grid">
            <div class="box">الرصيد المرحّل (${prevLabel})<strong>${reportData.openingBalance.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إيرادات الفترة (+) <strong style="color:#1B5DA6">+${reportData.periodIncome.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">المنصرف والعُهد والرواتب (-) <strong style="color:#E85D2A">-${reportData.periodOutflow.toLocaleString("en-US")} ر.س</strong></div>
          </div>

          <h3>الإيرادات المحصّلة (${reportData.incomeEntries.length})</h3>
          <table>
            <thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th></tr></thead>
            <tbody>${buildRows(reportData.incomeEntries, "+", "#1B5DA6") || `<tr><td colspan="3" style="text-align:center">لا توجد إيرادات في هذه الفترة</td></tr>`}</tbody>
          </table>

          <h3>المصروفات (${reportData.expenseEntries.length})</h3>
          <table>
            <thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th></tr></thead>
            <tbody>${buildRows(reportData.expenseEntries, "-", "#E85D2A") || `<tr><td colspan="3" style="text-align:center">لا توجد مصروفات في هذه الفترة</td></tr>`}</tbody>
          </table>

          <h3>العُهد المالية (الصافي) (${reportData.custodyEntries.length})</h3>
          <table>
            <thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th></tr></thead>
            <tbody>${buildRows(reportData.custodyEntries, "-", "#E85D2A") || `<tr><td colspan="3" style="text-align:center">لا توجد عُهد في هذه الفترة</td></tr>`}</tbody>
          </table>

          <h3>مسيرات الرواتب المصروفة (${reportData.payrollEntries.length})</h3>
          <table>
            <thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th></tr></thead>
            <tbody>${buildRows(reportData.payrollEntries, "-", "#E85D2A") || `<tr><td colspan="3" style="text-align:center">لا توجد رواتب مصروفة في هذه الفترة</td></tr>`}</tbody>
          </table>

          <div class="final">
            <span>الرصيد الختامي المتبقي (${dateRange.label}):</span>
            <strong>${reportData.closingBalance.toLocaleString("en-US")} ر.س</strong>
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
      {/* البطاقات الإجمالية لجميع البنوك */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              الأرصدة والتدفق المالي
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              اضغط على أي بطاقة إجمالية لعرض تقرير <strong>جميع البنوك</strong>، أو اضغط على بنك محدد لعرض كشفه المالي مع الرصيد المرحّل.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setSelectedBankId("ALL")}
            className="text-right rounded-2xl border border-[#1B5DA6]/20 bg-[#EFF6FF] p-4 transition hover:border-[#1B5DA6] hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-[#1B5DA6]">
              <span className="text-xs font-bold">
                إجمالي الإيرادات (كل البنوك)
              </span>
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {summary.totalIncome.toLocaleString("en-US")}{" "}
              <span className="text-xs font-bold text-slate-500">ر.س</span>
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B5DA6]">
              <span>عرض تقرير جميع البنوك</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedBankId("ALL")}
            className="text-right rounded-2xl border border-[#E85D2A]/20 bg-[#FFF7ED] p-4 transition hover:border-[#E85D2A] hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-[#E85D2A]">
              <span className="text-xs font-bold">
                المصروفات والعُهد والرواتب
              </span>
              <TrendingDown className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {summary.totalOutflow.toLocaleString("en-US")}{" "}
              <span className="text-xs font-bold text-slate-500">ر.س</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
              مصروفات: {summary.totalExpenses.toLocaleString("en-US")} • عُهد:{" "}
              {summary.totalCustodyOut.toLocaleString("en-US")} • رواتب:{" "}
              {summary.totalPayroll.toLocaleString("en-US")}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedBankId("ALL")}
            className="text-right rounded-2xl border border-[#111827]/15 bg-[#111827] p-4 text-white transition hover:bg-[#1E293B] hover:shadow-sm"
          >
            <div className="flex items-center justify-between text-slate-200">
              <span className="text-xs font-bold">
                صافي الرصيد المتاح (كل البنوك)
              </span>
              <Wallet className="h-4 w-4 text-[#E85D2A]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {summary.netBalance.toLocaleString("en-US")}{" "}
              <span className="text-xs font-semibold text-slate-300">ر.س</span>
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
              <span>تقرير يومي / شهري / سنوي</span>
              <ChevronLeft className="h-3.5 w-3.5" />
            </p>
          </button>
        </div>
      </div>

      {/* بطاقات البنوك الفردية (قابلة للنقر) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {bankCards.map(
          ({
            bank,
            bankIncome,
            bankExpenses,
            bankCustodyOut,
            bankPayroll,
            totalOut,
            balance,
          }) => (
            <button
              key={bank.id}
              type="button"
              onClick={() => setSelectedBankId(bank.id)}
              className="text-right w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 transition hover:border-[#1B5DA6] hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  {bank.logoUrl ? (
                    <img
                      src={bank.logoUrl}
                      alt={bank.bankName}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Building2 className="h-6 w-6 text-[#1B5DA6]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-bold text-[#111827]">
                      {bank.bankName}
                    </h3>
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
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 tabular-nums">
                    {bank.accountHolder}
                  </p>
                  <p
                    dir="ltr"
                    className="truncate text-right text-[11px] font-medium text-slate-600 tabular-nums"
                  >
                    {bank.iban || bank.accountNumber}
                  </p>
                </div>
                <ChevronLeft className="h-4 w-4 text-slate-400 shrink-0" />
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F4F5F7] p-3 text-center">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">وارد</p>
                  <p className="mt-0.5 text-xs font-bold text-[#1B5DA6] tabular-nums">
                    +{bankIncome.toLocaleString("en-US")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">
                    منصرف (م/ع/ر)
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#E85D2A] tabular-nums">
                    -{totalOut.toLocaleString("en-US")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">
                    صافي البنك
                  </p>
                  <p className="mt-0.5 text-xs font-extrabold text-[#111827] tabular-nums">
                    {balance.toLocaleString("en-US")} ر.س
                  </p>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 tabular-nums">
                تفصيل المنصرف: مصروفات {bankExpenses.toLocaleString("en-US")} •
                عُهد {bankCustodyOut.toLocaleString("en-US")} • رواتب{" "}
                {bankPayroll.toLocaleString("en-US")}
              </p>
            </button>
          )
        )}
      </div>

      {/* نافذة التقرير التفصيلي مع الرصيد المرحّل */}
      {selectedBankId && reportData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedBankId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 space-y-5 shadow-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#111827]">
                  تقرير الحساب: {reportData.title}
                </h3>
                <p className="text-xs text-slate-500">{dateRange.label}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>طباعة التقرير المختار</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBankId(null)}
                  className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* شريط اختيار نوع الفترة والتاريخ */}
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F8FAFC] border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <Calendar className="h-4 w-4 text-[#1B5DA6]" />
                <span>الفترة:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "daily", label: "يومي" },
                    { id: "monthly", label: "شهري" },
                    { id: "yearly", label: "سنوي" },
                    { id: "custom", label: "اختياري (تقويم)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriodType(opt.id)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      periodType === opt.id
                        ? "bg-[#1B5DA6] text-white"
                        : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {periodType === "daily" && (
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs tabular-nums"
                />
              )}
              {periodType === "monthly" && (
                <input
                  type="month"
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs tabular-nums"
                />
              )}
              {periodType === "yearly" && (
                <input
                  type="number"
                  min="2020"
                  max="2040"
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs tabular-nums"
                />
              )}
              {periodType === "custom" && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500">من:</span>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums"
                  />
                  <span className="text-slate-500">إلى:</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums"
                  />
                </div>
              )}
            </div>

            {/* ملخص الرصيد المرحّل والحركات */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-semibold text-slate-600">
                  الرصيد المرحّل
                </p>
                <p className="mt-1 text-base font-extrabold text-[#111827] tabular-nums">
                  {reportData.openingBalance.toLocaleString("en-US")} ر.س
                </p>
              </div>
              <div className="rounded-xl border border-[#1B5DA6]/20 bg-[#EFF6FF] p-3 text-center">
                <p className="text-[11px] font-semibold text-[#1B5DA6]">
                  (+) إيرادات الفترة
                </p>
                <p className="mt-1 text-base font-extrabold text-[#1B5DA6] tabular-nums">
                  +{reportData.periodIncome.toLocaleString("en-US")} ر.س
                </p>
              </div>
              <div className="rounded-xl border border-[#E85D2A]/20 bg-[#FFF7ED] p-3 text-center">
                <p className="text-[11px] font-semibold text-[#E85D2A]">
                  (-) منصرف وعُهد ورواتب
                </p>
                <p className="mt-1 text-base font-extrabold text-[#E85D2A] tabular-nums">
                  -{reportData.periodOutflow.toLocaleString("en-US")} ر.س
                </p>
              </div>
              <div className="rounded-xl bg-[#111827] p-3 text-center text-white">
                <p className="text-[11px] font-semibold text-slate-300">
                  المتبقي الختامي
                </p>
                <p className="mt-1 text-base font-extrabold tabular-nums">
                  {reportData.closingBalance.toLocaleString("en-US")} ر.س
                </p>
              </div>
            </div>

            {/* تفاصيل كل حركة */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                <h4 className="font-bold text-[#1B5DA6]">
                  إيرادات الفترة ({reportData.incomeEntries.length})
                </h4>
                {reportData.incomeEntries.length === 0 ? (
                  <p className="text-slate-400">لا توجد إيرادات في هذه الفترة.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {reportData.incomeEntries.map((item, idx) => (
                      <li
                        key={idx}
                        className="py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-slate-700">
                          <span className="text-slate-400 tabular-nums ml-1">
                            {item.date}
                          </span>
                          {item.label}
                        </span>
                        <strong className="text-[#1B5DA6] tabular-nums shrink-0">
                          +{item.amount.toLocaleString("en-US")}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                <h4 className="font-bold text-[#E85D2A]">
                  المصروفات والعُهد والرواتب (
                  {reportData.expenseEntries.length +
                    reportData.custodyEntries.length +
                    reportData.payrollEntries.length}
                  )
                </h4>
                {reportData.expenseEntries.length +
                  reportData.custodyEntries.length +
                  reportData.payrollEntries.length ===
                0 ? (
                  <p className="text-slate-400">لا توجد منصرفات في هذه الفترة.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {[
                      ...reportData.expenseEntries,
                      ...reportData.custodyEntries,
                      ...reportData.payrollEntries,
                    ].map((item, idx) => (
                      <li
                        key={idx}
                        className="py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-slate-700">
                          <span className="text-slate-400 tabular-nums ml-1">
                            {item.date}
                          </span>
                          {item.label}
                        </span>
                        <strong className="text-[#E85D2A] tabular-nums shrink-0">
                          -{item.amount.toLocaleString("en-US")}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
