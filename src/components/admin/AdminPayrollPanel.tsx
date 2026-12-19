"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { getRiyadhDateISO } from "@/lib/dateTime";
import {
  EmployeeRecord,
  PayrollAbsenceRecord,
  PayrollAbsenceType,
  PayrollEntry,
  PayrollRun,
} from "@/types/transport";

export function AdminPayrollPanel() {
  const {
    bankAccounts,
    buses,
    employees,
    payrollAbsences,
    payrollRuns,
    settings,
    addEmployee,
    deleteEmployee,
    recordPayrollAbsence,
    updatePayrollAbsence,
    deletePayrollAbsence,
    approveAndPayPayroll,
  } = useSchoolBus();

  const todayISO = getRiyadhDateISO();
  const [selectedMonth, setSelectedMonth] = useState(todayISO.slice(0, 7));
  const [feedback, setFeedback] = useState("");

  // نموذج إضافة عامل جديد
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("سائق حافلة");
  const [phone, setPhone] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [startDate, setStartDate] = useState(todayISO);
  const [baseSalary, setBaseSalary] = useState("");
  const [allowances, setAllowances] = useState("");
  const [assignedBusPlate, setAssignedBusPlate] = useState("");
  const [iban, setIban] = useState("");

  // نافذة تسجيل غياب / خصم
  const [absenceTarget, setAbsenceTarget] = useState<EmployeeRecord | null>(
    null
  );
  const [absDate, setAbsDate] = useState(todayISO);
  const [absType, setAbsType] = useState<PayrollAbsenceType>("unexcused");
  const [absDeduction, setAbsDeduction] = useState("");
  const [absReason, setAbsReason] = useState("");

  // نافذة تعديل غياب (إرجاع بعذر أو تعديل الخصم)
  const [editingAbs, setEditingAbs] = useState<PayrollAbsenceRecord | null>(
    null
  );
  const [editType, setEditType] = useState<PayrollAbsenceType>("excused");
  const [editDeduction, setEditDeduction] = useState("0");
  const [editReason, setEditReason] = useState("");

  // نافذة اعتماد وصرف الرواتب
  const [showPayModal, setShowPayModal] = useState(false);
  const [payBankId, setPayBankId] = useState(bankAccounts[0]?.id ?? "");
  const [payDate, setPayDate] = useState(todayISO);
  const [deliveredBy, setDeliveredBy] = useState("");

  // نافذة خيارات الطباعة بعد الاعتماد
  const [justApprovedRun, setJustApprovedRun] = useState<PayrollRun | null>(
    null
  );

  // حساب مسير الشهر الحالي لكل موظف
  const payrollEntries: PayrollEntry[] = useMemo(() => {
    const activeEmployees = (employees ?? []).filter((e) => e.active !== false);
    const monthAbsences = (payrollAbsences ?? []).filter(
      (a) => a.month === selectedMonth
    );

    return activeEmployees.map((emp) => {
      const empAbs = monthAbsences.filter((a) => a.employeeId === emp.id);
      const excusedDays = empAbs.filter((a) => a.type === "excused").length;
      const unexcusedDays = empAbs.filter((a) => a.type === "unexcused").length;
      const deductionAmount = empAbs.reduce(
        (sum, a) => sum + (a.type === "unexcused" ? Number(a.deductionAmount) || 0 : 0),
        0
      );
      const deductionReasons = empAbs
        .filter((a) => a.type === "unexcused" && a.reason)
        .map((a) => a.reason);

      const base = Number(emp.baseSalary) || 0;
      const allow = Number(emp.allowances) || 0;
      const netSalary = Math.max(0, base + allow - deductionAmount);

      return {
        employeeId: emp.id,
        employeeName: emp.fullName,
        role: emp.role,
        baseSalary: base,
        allowances: allow,
        excusedDays,
        unexcusedDays,
        deductionAmount,
        deductionReasons,
        netSalary,
      };
    });
  }, [employees, payrollAbsences, selectedMonth]);

  const monthTotals = useMemo(() => {
    return payrollEntries.reduce(
      (acc, e) => ({
        base: acc.base + e.baseSalary,
        allow: acc.allow + e.allowances,
        deductions: acc.deductions + e.deductionAmount,
        net: acc.net + e.netSalary,
      }),
      { base: 0, allow: 0, deductions: 0, net: 0 }
    );
  }, [payrollEntries]);

  const monthAbsencesList = useMemo(() => {
    return (payrollAbsences ?? []).filter((a) => a.month === selectedMonth);
  }, [payrollAbsences, selectedMonth]);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const numericSalary = Number(baseSalary);
    if (!fullName.trim() || !numericSalary || numericSalary <= 0) {
      setFeedback("يرجى إدخال اسم العامل والراتب المتفق عليه.");
      return;
    }

    addEmployee({
      fullName: fullName.trim(),
      role: role.trim() || "موظف",
      phone: phone.trim(),
      nationalId: nationalId.trim(),
      startDate,
      baseSalary: numericSalary,
      allowances: Number(allowances) || 0,
      assignedBusPlate: assignedBusPlate.trim() || undefined,
      iban: iban.trim() || undefined,
    });

    setFullName("");
    setPhone("");
    setNationalId("");
    setBaseSalary("");
    setAllowances("");
    setAssignedBusPlate("");
    setIban("");
    setStartDate(todayISO);
    setFeedback("تمت إضافة العامل ونزل اسمه مباشرةً في كشف مسيرات الرواتب.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const openAbsenceModal = (emp: EmployeeRecord) => {
    setAbsenceTarget(emp);
    setAbsDate(todayISO);
    setAbsType("unexcused");
    setAbsDeduction(String(Math.round((emp.baseSalary || 0) / 30)));
    setAbsReason("");
  };

  const handleSaveAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!absenceTarget) return;
    recordPayrollAbsence({
      employeeId: absenceTarget.id,
      month: selectedMonth,
      date: absDate,
      type: absType,
      deductionAmount: absType === "unexcused" ? Number(absDeduction) || 0 : 0,
      reason:
        absReason.trim() ||
        (absType === "excused" ? "غياب بعذر مقبول" : "غياب بدون عذر"),
    });
    setAbsenceTarget(null);
    setFeedback("تم اعتماد الغياب وتحديث مسير الرواتب مباشرةً.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const openEditAbsence = (abs: PayrollAbsenceRecord) => {
    setEditingAbs(abs);
    setEditType(abs.type === "unexcused" ? "excused" : "unexcused");
    setEditDeduction(String(abs.deductionAmount || 0));
    setEditReason(abs.reason || "");
  };

  const handleSaveEditAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAbs) return;
    updatePayrollAbsence({
      id: editingAbs.id,
      type: editType,
      deductionAmount: editType === "unexcused" ? Number(editDeduction) || 0 : 0,
      reason:
        editReason.trim() ||
        (editType === "excused" ? "تم قبول العذر وإرجاع المبلغ" : "غياب بدون عذر"),
    });
    setEditingAbs(null);
    setFeedback("تم تعديل حالة الغياب وتحديث صافي الراتب فوراً.");
    setTimeout(() => setFeedback(""), 3500);
  };

  const handleConfirmPayPayroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payBankId || !deliveredBy.trim() || payrollEntries.length === 0) {
      setFeedback("يرجى اختيار البنك وإدخال اسم المسلّم.");
      return;
    }

    const run = approveAndPayPayroll({
      month: selectedMonth,
      bankId: payBankId,
      paymentDate: payDate,
      deliveredBy: deliveredBy.trim(),
      entries: payrollEntries,
    });

    setShowPayModal(false);
    setDeliveredBy("");
    setJustApprovedRun(run);
    setFeedback(
      `تم اعتماد وصرف رواتب شهر ${run.month} وخصمها من ${run.bankName} مباشرةً.`
    );
    setTimeout(() => setFeedback(""), 4500);
  };

  const printPayrollDocument = (opts: {
    title: string;
    month: string;
    entries: PayrollEntry[];
    bankName?: string;
    paymentDate?: string;
    deliveredBy?: string;
  }) => {
    const totalBase = opts.entries.reduce((s, e) => s + e.baseSalary, 0);
    const totalAllow = opts.entries.reduce((s, e) => s + e.allowances, 0);
    const totalDed = opts.entries.reduce((s, e) => s + e.deductionAmount, 0);
    const totalNet = opts.entries.reduce((s, e) => s + e.netSalary, 0);

    const rowsHtml = opts.entries
      .map(
        (e) => `
        <tr>
          <td style="font-weight:bold">${e.employeeName}</td>
          <td>${e.role}</td>
          <td>${e.baseSalary.toLocaleString("en-US")} ر.س</td>
          <td>${e.allowances.toLocaleString("en-US")} ر.س</td>
          <td>${e.excusedDays}</td>
          <td style="color:${e.unexcusedDays > 0 ? "#E85D2A" : "#111827"};font-weight:${e.unexcusedDays > 0 ? "bold" : "normal"}">${e.unexcusedDays}</td>
          <td style="color:#E85D2A;font-weight:bold">${e.deductionAmount > 0 ? `-${e.deductionAmount.toLocaleString("en-US")} ر.س` : "0"}</td>
          <td>${e.deductionReasons.join(" / ") || "—"}</td>
          <td style="font-weight:bold;color:#1B5DA6">${e.netSalary.toLocaleString("en-US")} ر.س</td>
        </tr>`
      )
      .join("");

    const printWindow = window.open("", "_blank", "width=1150,height=780");
    if (!printWindow) return;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ar" dir="rtl">
        <head>
          <meta charset="utf-8" />
          <title>${opts.title} - ${opts.month}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; padding: 28px; direction: rtl; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #1B5DA6; padding-bottom: 14px; margin-bottom: 18px; }
            .header h1 { margin: 0; font-size: 20px; color: #1B5DA6; }
            .header p { margin: 4px 0 0; font-size: 12px; color: #475569; }
            .meta { display: flex; flex-wrap: wrap; gap: 18px; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px 14px; font-size: 12px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { border: 1px solid #CBD5E1; padding: 7px 8px; text-align: right; }
            th { background: #F1F5F9; font-weight: bold; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 18px; }
            .box { border: 1px solid #CBD5E1; border-radius: 8px; padding: 10px; background: #F8FAFC; text-align: center; font-size: 12px; }
            .box strong { display: block; font-size: 15px; margin-top: 4px; }
            .footer { margin-top: 52px; display: flex; justify-content: space-between; font-size: 12px; border-top: 1px solid #CBD5E1; padding-top: 16px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>${settings.schoolName}</h1>
              <p>${settings.address ?? ""} | الإدارة: ${settings.fleetSupervisorPhone} | المحاسبة: ${settings.accountingPhone}</p>
            </div>
            <div style="text-align:left">
              <strong>${opts.title}</strong>
              <p>شهر: ${opts.month}</p>
            </div>
          </div>

          ${
            opts.bankName
              ? `<div class="meta">
                  <span><strong>البنك الصارف:</strong> ${opts.bankName}</span>
                  <span><strong>تاريخ التسليم:</strong> ${opts.paymentDate}</span>
                  <span><strong>اسم المسلّم:</strong> ${opts.deliveredBy}</span>
                </div>`
              : ""
          }

          <table>
            <thead>
              <tr>
                <th>اسم العامل</th>
                <th>الوظيفة</th>
                <th>الراتب الأساسي</th>
                <th>البدلات</th>
                <th>غياب بعذر</th>
                <th>غياب بدون عذر</th>
                <th>الخصم</th>
                <th>سبب الخصم</th>
                <th>صافي الراتب</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || `<tr><td colspan="9" style="text-align:center">لا يوجد موظفون مسجلون.</td></tr>`}
            </tbody>
          </table>

          <div class="summary">
            <div class="box">إجمالي الأساسي<strong>${totalBase.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي البدلات<strong>${totalAllow.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box">إجمالي الخصومات<strong style="color:#E85D2A">-${totalDed.toLocaleString("en-US")} ر.س</strong></div>
            <div class="box" style="background:#111827;color:#fff">صافي الرواتب المصروفة<strong>${totalNet.toLocaleString("en-US")} ر.س</strong></div>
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
      {/* إضافة عامل / موظف جديد */}
      <form
        onSubmit={handleAddEmployee}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#1B5DA6]" />
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                إضافة عامل / موظف جديد
              </h2>
              <p className="text-xs text-slate-500">
                بمجرد الإضافة ينزل اسم الموظف مباشرةً في كشف مسيرات الرواتب الشهرية.
              </p>
            </div>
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
              اسم العامل الكامل *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: سالم القحطاني"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              المهنة / الوظيفة *
            </label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="مثال: سائق حافلة / مشرف"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم الجوال *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="05XXXXXXXX"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم الهوية / الإقامة *
            </label>
            <input
              type="text"
              required
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="10XXXXXXXX / 2XXXXXXXXX"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              تاريخ مباشرة العمل
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              الراتب الأساسي المتفق عليه (ر.س) *
            </label>
            <input
              type="number"
              min="1"
              required
              value={baseSalary}
              onChange={(e) => setBaseSalary(e.target.value)}
              placeholder="مثال: 3500"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              بدلات إضافية (ر.س)
            </label>
            <input
              type="number"
              min="0"
              value={allowances}
              onChange={(e) => setAllowances(e.target.value)}
              placeholder="مثال: 500"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              لوحة الباص المخصص (اختياري)
            </label>
            <select
              value={assignedBusPlate}
              onChange={(e) => setAssignedBusPlate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">غير محدد</option>
              {buses.map((b) => (
                <option key={b.id} value={b.plateNumber || b.busNumber}>
                  {b.busNumber} — {b.plateNumber}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[240px] flex-1 max-w-md">
            <label className="block text-xs font-semibold text-slate-600">
              رقم الآيبان البنكي للموظف (اختياري)
            </label>
            <input
              type="text"
              dir="ltr"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="SA00 0000 0000 0000 0000 0000"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums text-left"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1B5DA6] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#154A85]"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة</span>
          </button>
        </div>
      </form>

      {/* كشف مسيرات الرواتب الشهري */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#1B5DA6]" />
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                كشف مسيرات الرواتب الشهرية ({payrollEntries.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                الشهر المحدد: {selectedMonth}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                printPayrollDocument({
                  title: "كشف مسير الرواتب الشهري",
                  month: selectedMonth,
                  entries: payrollEntries,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1B5DA6]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>طباعة المسير الشهري</span>
            </button>
          </div>
        </div>

        {payrollEntries.length === 0 ? (
          <p className="rounded-xl bg-[#F8FAFC] py-8 text-center text-xs text-slate-500">
            لا يوجد موظفون مضافون بعد. أضف أول عامل من النموذج أعلاه.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">اسم العامل</th>
                  <th className="py-2.5 px-3 font-semibold">الوظيفة</th>
                  <th className="py-2.5 px-3 font-semibold">الراتب</th>
                  <th className="py-2.5 px-3 font-semibold">البدلات</th>
                  <th className="py-2.5 px-3 font-semibold">غياب بعذر</th>
                  <th className="py-2.5 px-3 font-semibold">غياب بدون عذر</th>
                  <th className="py-2.5 px-3 font-semibold">الخصم</th>
                  <th className="py-2.5 px-3 font-semibold">سبب الخصم</th>
                  <th className="py-2.5 px-3 font-semibold">صافي الراتب</th>
                  <th className="py-2.5 px-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrollEntries.map((entry) => {
                  const empObj = (employees ?? []).find(
                    (e) => e.id === entry.employeeId
                  );
                  return (
                    <tr key={entry.employeeId} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-3 font-bold text-[#111827]">
                        {entry.employeeName}
                        {entry.unexcusedDays > 0 && (
                          <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                            <AlertCircle className="h-3 w-3" />
                            غائب
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{entry.role}</td>
                      <td className="py-3 px-3 tabular-nums font-semibold">
                        {entry.baseSalary.toLocaleString("en-US")} ر.س
                      </td>
                      <td className="py-3 px-3 tabular-nums text-slate-600">
                        {entry.allowances.toLocaleString("en-US")} ر.س
                      </td>
                      <td className="py-3 px-3 tabular-nums text-emerald-700 font-bold">
                        {entry.excusedDays}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#E85D2A] font-bold">
                        {entry.unexcusedDays}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#E85D2A] font-bold">
                        {entry.deductionAmount > 0
                          ? `-${entry.deductionAmount.toLocaleString("en-US")} ر.س`
                          : "0"}
                      </td>
                      <td className="py-3 px-3 text-slate-600 max-w-[180px] truncate">
                        {entry.deductionReasons.join(" / ") || "—"}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-extrabold text-[#1B5DA6]">
                        {entry.netSalary.toLocaleString("en-US")} ر.س
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {empObj && (
                            <button
                              type="button"
                              onClick={() => openAbsenceModal(empObj)}
                              className="rounded-full border border-[#E85D2A]/30 bg-[#FFF7ED] px-2.5 py-1 text-[11px] font-bold text-[#E85D2A] hover:bg-orange-100"
                            >
                              غياب / خصم
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteEmployee(entry.employeeId)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            title="حذف الموظف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ملخص وزر اعتماد وصرف الرواتب */}
        {payrollEntries.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F4F5F7] p-4 border border-slate-200">
            <div className="flex flex-wrap gap-4 text-xs tabular-nums">
              <span>
                الأساسي: <strong>{monthTotals.base.toLocaleString("en-US")}</strong>
              </span>
              <span>
                البدلات: <strong>{monthTotals.allow.toLocaleString("en-US")}</strong>
              </span>
              <span className="text-[#E85D2A]">
                الخصومات:{" "}
                <strong>-{monthTotals.deductions.toLocaleString("en-US")}</strong>
              </span>
              <span className="text-[#1B5DA6] text-sm font-extrabold">
                صافي الصرف: {monthTotals.net.toLocaleString("en-US")} ر.س
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPayModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#D14B1A]"
            >
              <Wallet className="h-4 w-4" />
              <span>اعتماد وصرف الرواتب</span>
            </button>
          </div>
        )}
      </div>

      {/* سجل الغيابات والتعديلات (إرجاع بعذر) */}
      {monthAbsencesList.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#111827]">
            سجل غيابات وخصومات شهر {selectedMonth} ({monthAbsencesList.length})
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {monthAbsencesList.map((abs) => {
              const emp = (employees ?? []).find((e) => e.id === abs.employeeId);
              return (
                <div
                  key={abs.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <strong className="text-[#111827]">
                      {emp?.fullName ?? "موظف"}
                    </strong>{" "}
                    <span className="text-slate-400 tabular-nums">
                      ({abs.date})
                    </span>{" "}
                    <span
                      className={`mr-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        abs.type === "excused"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {abs.type === "excused" ? "غياب بعذر" : "بدون عذر"}
                    </span>
                    <span className="mr-2 text-slate-600">{abs.reason}</span>
                    {abs.type === "unexcused" && (
                      <strong className="mr-2 text-[#E85D2A] tabular-nums">
                        خصم: {abs.deductionAmount.toLocaleString("en-US")} ر.س
                      </strong>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditAbsence(abs)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#1B5DA6]/30 bg-[#EFF6FF] px-3 py-1 text-[11px] font-bold text-[#1B5DA6]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>
                        {abs.type === "unexcused"
                          ? "إرجاع بعذر"
                          : "تعديل لبدون عذر"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePayrollAbsence(abs.id)}
                      className="rounded-lg border border-red-200 p-1 text-red-700 hover:bg-red-50"
                      title="حذف السجل"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* سجل المسيرات المعتمدة (الطباعة الإدارية) */}
      {(payrollRuns ?? []).length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-[#111827]">
            سجل الرواتب المصروفة / الطباعة الإدارية ({(payrollRuns ?? []).length})
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(payrollRuns ?? []).map((run) => (
              <div
                key={run.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <strong className="text-[#111827]">
                    مسير شهر {run.month}
                  </strong>{" "}
                  — <span className="text-slate-600">{run.bankName}</span> —{" "}
                  <span className="text-slate-500 tabular-nums">
                    {run.paymentDate}
                  </span>{" "}
                  — <span className="text-slate-600">المسلّم: {run.deliveredBy}</span>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="text-[#1B5DA6] tabular-nums">
                    {run.totalNetPaid.toLocaleString("en-US")} ر.س
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      printPayrollDocument({
                        title: "كشف صرف رواتب معتمد (طباعة إدارية)",
                        month: run.month,
                        entries: run.entries,
                        bankName: run.bankName,
                        paymentDate: run.paymentDate,
                        deliveredBy: run.deliveredBy,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1B5DA6]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>طباعة إدارية</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* نافذة تسجيل غياب / خصم */}
      {absenceTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setAbsenceTarget(null)}
        >
          <form
            onSubmit={handleSaveAbsence}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                تسجيل غياب / خصم: {absenceTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setAbsenceTarget(null)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                تاريخ الغياب
              </label>
              <input
                type="date"
                required
                value={absDate}
                onChange={(e) => setAbsDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAbsType("excused")}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  absType === "excused"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                غياب بعذر
              </button>
              <button
                type="button"
                onClick={() => setAbsType("unexcused")}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  absType === "unexcused"
                    ? "border-[#E85D2A] bg-[#FFF7ED] text-[#E85D2A]"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                بدون عذر (مع خصم)
              </button>
            </div>

            {absType === "unexcused" && (
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  مبلغ الخصم (ر.س)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={absDeduction}
                  onChange={(e) => setAbsDeduction(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                السبب / الملاحظة
              </label>
              <input
                type="text"
                required
                value={absReason}
                onChange={(e) => setAbsReason(e.target.value)}
                placeholder={
                  absType === "excused"
                    ? "مثال: عذر طبي مقبول"
                    : "مثال: غياب بدون إشعار مسبق"
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAbsenceTarget(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white"
              >
                اعتماد
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تعديل حالة الغياب (إرجاع بعذر) */}
      {editingAbs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setEditingAbs(null)}
        >
          <form
            onSubmit={handleSaveEditAbsence}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                تعديل حالة الغياب ({editingAbs.date})
              </h3>
              <button
                type="button"
                onClick={() => setEditingAbs(null)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditType("excused")}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  editType === "excused"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                إرجاع بعذر (إلغاء الخصم)
              </button>
              <button
                type="button"
                onClick={() => setEditType("unexcused")}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  editType === "unexcused"
                    ? "border-[#E85D2A] bg-[#FFF7ED] text-[#E85D2A]"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                بدون عذر (مع خصم)
              </button>
            </div>

            {editType === "unexcused" && (
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  مبلغ الخصم (ر.س)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editDeduction}
                  onChange={(e) => setEditDeduction(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold tabular-nums"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                السبب / مبرر التعديل
              </label>
              <input
                type="text"
                required
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="مثال: أحضر تقريراً طبياً وتم قبول العذر"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAbs(null)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#1B5DA6] px-5 py-2 text-xs font-bold text-white"
              >
                اعتماد التعديل
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة تأكيد اعتماد وصرف الرواتب */}
      {showPayModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowPayModal(false)}
        >
          <form
            onSubmit={handleConfirmPayPayroll}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-[#111827]">
                اعتماد وصرف رواتب شهر {selectedMonth}
              </h3>
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#EFF6FF] p-3 text-xs flex justify-between items-center">
              <span className="text-slate-700 font-semibold">
                إجمالي الصافي الذي سيُخصم من البنك:
              </span>
              <strong className="text-base text-[#1B5DA6] tabular-nums">
                {monthTotals.net.toLocaleString("en-US")} ر.س
              </strong>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                البنك الذي ستُصرف منه الرواتب
              </label>
              <select
                value={payBankId}
                onChange={(e) => setPayBankId(e.target.value)}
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
                تاريخ التسليم
              </label>
              <input
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                اسم المسلّم (الموظف المسؤول عن التسليم)
              </label>
              <input
                type="text"
                required
                value={deliveredBy}
                onChange={(e) => setDeliveredBy(e.target.value)}
                placeholder="مثال: خالد الشمري"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A]"
              >
                <Check className="h-4 w-4" />
                <span>اعتماد وخصم من البنك</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* نافذة خيار الطباعة الاختياري بعد الاعتماد */}
      {justApprovedRun && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setJustApprovedRun(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 text-center shadow-xl"
          >
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-[#111827]">
              تم اعتماد وصرف رواتب شهر {justApprovedRun.month}
            </h3>
            <p className="text-xs text-slate-600">
              تم خصم مبلغ{" "}
              <strong className="tabular-nums">
                {justApprovedRun.totalNetPaid.toLocaleString("en-US")} ر.س
              </strong>{" "}
              من <strong>{justApprovedRun.bankName}</strong> مباشرةً.
              <br />
              هل ترغب في طباعة الكشف الكامل الآن؟ (يمكنك طباعته لاحقاً من قسم «الطباعة الإدارية»).
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  printPayrollDocument({
                    title: "كشف صرف رواتب معتمد",
                    month: justApprovedRun.month,
                    entries: justApprovedRun.entries,
                    bankName: justApprovedRun.bankName,
                    paymentDate: justApprovedRun.paymentDate,
                    deliveredBy: justApprovedRun.deliveredBy,
                  });
                  setJustApprovedRun(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-5 py-2 text-xs font-bold text-white hover:bg-[#1B5DA6]"
              >
                <Printer className="h-4 w-4" />
                <span>طباعة الكشف الكامل</span>
              </button>
              <button
                type="button"
                onClick={() => setJustApprovedRun(null)}
                className="rounded-full border border-slate-300 px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                موافق (بدون طباعة)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
