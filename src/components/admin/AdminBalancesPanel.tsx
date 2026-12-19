"use client";

import React, { useMemo } from "react";
import { Building2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";

export function AdminBalancesPanel() {
  const { bankAccounts, subscriptions, expenses, custodies } = useSchoolBus();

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

    const totalOutflow = totalExpenses + totalCustodyOut;
    const netBalance = totalIncome - totalOutflow;

    return {
      totalIncome,
      totalExpenses,
      totalCustodyOut,
      totalOutflow,
      netBalance,
    };
  }, [subscriptions, expenses, custodies]);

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

      const balance = bankIncome - (bankExpenses + bankCustodyOut);

      return {
        bank,
        bankIncome,
        bankExpenses,
        bankCustodyOut,
        balance,
      };
    });
  }, [bankAccounts, subscriptions, expenses, custodies]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#111827]">
          الأرصدة والتدفق المالي
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          ملخص مباشر للإيرادات المحصّلة والمصروفات والعُهد المسحوبة من كل حساب بنكي.
        </p>

        {/* 3 مؤشرات علوية */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#1B5DA6]/20 bg-[#EFF6FF] p-4">
            <div className="flex items-center justify-between text-[#1B5DA6]">
              <span className="text-xs font-bold">إجمالي الإيرادات المحصّلة</span>
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {summary.totalIncome.toLocaleString("en-US")}{" "}
              <span className="text-xs font-bold text-slate-500">ر.س</span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#E85D2A]/20 bg-[#FFF7ED] p-4">
            <div className="flex items-center justify-between text-[#E85D2A]">
              <span className="text-xs font-bold">المصروفات والعُهد</span>
              <TrendingDown className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#111827] tabular-nums">
              {summary.totalOutflow.toLocaleString("en-US")}{" "}
              <span className="text-xs font-bold text-slate-500">ر.س</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
              مصروفات: {summary.totalExpenses.toLocaleString("en-US")} • عُهد:{" "}
              {summary.totalCustodyOut.toLocaleString("en-US")}
            </p>
          </div>

          <div className="rounded-2xl border border-[#111827]/15 bg-[#111827] p-4 text-white">
            <div className="flex items-center justify-between text-slate-200">
              <span className="text-xs font-bold">صافي الرصيد المتاح</span>
              <Wallet className="h-4 w-4 text-[#E85D2A]" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {summary.netBalance.toLocaleString("en-US")}{" "}
              <span className="text-xs font-semibold text-slate-300">ر.س</span>
            </p>
          </div>
        </div>
      </div>

      {/* بطاقات البنوك المدخلة */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {bankCards.map(
          ({ bank, bankIncome, bankExpenses, bankCustodyOut, balance }) => (
            <div
              key={bank.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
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
                    مصروف وعُهد
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#E85D2A] tabular-nums">
                    -{(bankExpenses + bankCustodyOut).toLocaleString("en-US")}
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
            </div>
          )
        )}
      </div>
    </div>
  );
}
