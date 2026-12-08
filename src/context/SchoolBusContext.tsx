"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  X,
} from "lucide-react";
import { NAJRAN_NEIGHBORHOODS } from "@/data/seedData";
import {
  isValidSaudiPhone,
  normalizeDigits,
  normalizeSaudiPhone,
  sanitizeText,
  validateSpreadsheetFile,
} from "@/lib/security";
import type { BulkStudentRowInput } from "@/context/SchoolBusContext";

interface SmartStudentImporterProps {
  onImportValidRows: (rows: BulkStudentRowInput[]) => {
    approvedCount: number;
    pendingCount: number;
  };
}

type FieldKey =
  | "studentName"
  | "parentName"
  | "primaryPhone"
  | "grade"
  | "gender"
  | "neighborhood"
  | "busNumber"
  | "paidAmount"
  | "totalAmount";

const FIELD_LABELS: Record<FieldKey, string> = {
  studentName: "اسم الطالب",
  parentName: "اسم ولي الأمر",
  primaryPhone: "رقم الجوال",
  grade: "الصف الدراسي",
  gender: "الجنس",
  neighborhood: "الحي / الموقع",
  busNumber: "رقم الباص",
  paidAmount: "المبلغ المدفوع مسبقاً",
  totalAmount: "إجمالي الرسوم / العقد",
};

function normalizeHeader(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[_-]+/g, " ")
    .trim();
}

function detectColumnMapping(headers: string[]): Record<FieldKey, string> {
  const mapping: Record<FieldKey, string> = {
    studentName: "",
    parentName: "",
    primaryPhone: "",
    grade: "",
    gender: "",
    neighborhood: "",
    busNumber: "",
    paidAmount: "",
    totalAmount: "",
  };

  const usedHeaders = new Set<string>();

  const pickByKeywords = (
    keywords: string[],
    excludeKeywords: string[] = []
  ): string => {
    for (const raw of headers) {
      if (usedHeaders.has(raw)) continue;
      const norm = normalizeHeader(raw);
      if (excludeKeywords.some((ex) => norm.includes(ex))) continue;
      if (keywords.some((kw) => norm.includes(kw))) {
        usedHeaders.add(raw);
        return raw;
      }
    }
    return "";
  };

  mapping.parentName = pickByKeywords([
    "ولي الامر",
    "ولي",
    "الاب",
    "والد",
    "parent",
    "guardian",
    "father",
  ]);
  mapping.studentName = pickByKeywords(
    ["اسم الطالب", "الطالب", "طالب", "student", "اسم", "name"],
    ["ولي", "parent", "guardian", "الاب", "صف"]
  );
  mapping.primaryPhone = pickByKeywords([
    "جوال",
    "هاتف",
    "موبايل",
    "تلفون",
    "رقم",
    "phone",
    "mobile",
    "tel",
  ]);
  mapping.grade = pickByKeywords([
    "صف",
    "مرحله",
    "الصف",
    "grade",
    "level",
    "class",
  ]);
  mapping.gender = pickByKeywords(["جنس", "نوع", "gender", "sex"]);
  mapping.neighborhood = pickByKeywords([
    "حي",
    "موقع",
    "عنوان",
    "منطقه",
    "neighborhood",
    "district",
    "address",
    "location",
  ]);
  mapping.busNumber = pickByKeywords(["باص", "حافله", "مسار", "bus", "route"]);
  mapping.paidAmount = pickByKeywords([
    "مدفوع",
    "دفع",
    "حاسب",
    "مسدد",
    "واصل",
    "paid",
    "amount",
  ]);
  mapping.totalAmount = pickByKeywords([
    "اجمالي",
    "رسوم",
    "عقد",
    "مطلوب",
    "total",
    "fee",
  ]);

  return mapping;
}

export function SmartStudentImporter({
  onImportValidRows,
}: SmartStudentImporterProps) {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Array<Record<string, unknown>>>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({
    studentName: "",
    parentName: "",
    primaryPhone: "",
    grade: "",
    gender: "",
    neighborhood: "",
    busNumber: "",
    paidAmount: "",
    totalAmount: "",
  });
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [importSuccess, setImportSuccess] = useState("");

  const handleDownloadCsvTemplate = () => {
    const csvContent =
      "\uFEFF" +
      [
        "ولي الأمر,الجوال,اسم الطالب,الصف,الجنس,الحي,الباص,المدفوع,الإجمالي",
        "عبدالله فهد الدوسري,0501234567,سلمان عبدالله فهد الدوسري,الرابع الابتدائي,ذكر,حي الفهد,باص 1,1000,1550",
        "نورة سعد القحطاني,0557654321,ريم سعد القحطاني,KG2 (كي جي تو),أنثى,حي العريسة,باص 2,1550,1550",
      ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cds-students-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMsg("");
    setImportSuccess("");

    const check = validateSpreadsheetFile(file);
    if (!check.valid) {
      setErrorMsg(check.error || "صيغة الملف غير صالحة.");
      return;
    }

    setParsing(true);
    try {
      const XLSX = await import("xlsx");
      const buffer = await file.arrayBuffer();
      const isCsv = file.name.toLowerCase().endsWith(".csv");
      let workbook;
      if (isCsv) {
        const bytes = new Uint8Array(buffer);
        let text = new TextDecoder("utf-8").decode(bytes);
        if (text.includes("\uFFFD")) {
          try {
            text = new TextDecoder("windows-1256").decode(bytes);
          } catch {
            // Keep UTF-8 text if windows-1256 decoder unavailable
          }
        }
        workbook = XLSX.read(text, { type: "string" });
      } else {
        workbook = XLSX.read(buffer, { type: "array" });
      }
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        setErrorMsg("الملف فارغ ولا يحتوي على أوراق عمل.");
        setParsing(false);
        return;
      }
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      if (!rows.length) {
        setErrorMsg("لم يتم العثور على صفوف بيانات في الملف.");
        setParsing(false);
        return;
      }

      const detectedHeaders = Array.from(
        new Set(rows.flatMap((row) => Object.keys(row)))
      ).filter((h) => h && !h.startsWith("__EMPTY"));

      setFileName(file.name);
      setHeaders(detectedHeaders);
      setRawRows(rows);
      setMapping(detectColumnMapping(detectedHeaders));
    } catch {
      setErrorMsg("تعذر قراءة الملف، يرجى التأكد من سلامة ملف Excel أو CSV.");
    } finally {
      setParsing(false);
    }
  };

  const parsedPreview = useMemo(() => {
    return rawRows
      .map((row, idx) => {
        const readField = (key: FieldKey) => {
          const col = mapping[key];
          return col ? String(row[col] ?? "").trim() : "";
        };

        const studentName = sanitizeText(readField("studentName"), 120);
        const rawPhone = normalizeDigits(readField("primaryPhone"));
        const normalizedPhone = normalizeSaudiPhone(rawPhone);
        const parentNameRaw = sanitizeText(readField("parentName"), 120);
        const gradeRaw = sanitizeText(readField("grade"), 60);
        const neighborhoodRaw = sanitizeText(readField("neighborhood"), 80);
        const busNumber = sanitizeText(readField("busNumber"), 30);

        const genderRaw = readField("gender");
        const gender: "ذكر" | "أنثى" =
          genderRaw.includes("أنثى") ||
          genderRaw.includes("انثى") ||
          genderRaw.toLowerCase() === "f" ||
          genderRaw.toLowerCase() === "female"
            ? "أنثى"
            : "ذكر";

        const paidStr = normalizeDigits(readField("paidAmount"));
        const totalStr = normalizeDigits(readField("totalAmount"));
        const paidAmount =
          paidStr !== "" && Number.isFinite(Number(paidStr))
            ? Math.max(0, Number(paidStr))
            : undefined;
        const totalAmount =
          totalStr !== "" && Number.isFinite(Number(totalStr))
            ? Math.max(0, Number(totalStr))
            : undefined;

        if (
          !studentName &&
          !parentNameRaw &&
          !rawPhone &&
          !gradeRaw &&
          !neighborhoodRaw
        ) {
          return null;
        }

        const missingReasons: string[] = [];
        if (!studentName) missingReasons.push("اسم الطالب");
        if (!parentNameRaw) missingReasons.push("اسم ولي الأمر");
        if (!isValidSaudiPhone(normalizedPhone)) {
          missingReasons.push("رقم الجوال (05XXXXXXXX)");
        }
        if (!neighborhoodRaw) missingReasons.push("الحي / الموقع");
        if (!gradeRaw) missingReasons.push("الصف الدراسي");

        const isComplete = missingReasons.length === 0;

        return {
          rowNumber: idx + 2,
          isComplete,
          missingReasons,
          payload: {
            parentName: parentNameRaw || "ولي أمر مستورد",
            primaryPhone: normalizedPhone,
            studentName: studentName || "طالب مستورد",
            grade: gradeRaw || "الأول الابتدائي",
            gender,
            neighborhood: neighborhoodRaw || NAJRAN_NEIGHBORHOODS[0],
            busNumber: busNumber || undefined,
            paidAmount,
            totalAmount,
            missingFields: isComplete ? undefined : missingReasons,
          } satisfies BulkStudentRowInput,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [rawRows, mapping]);

  const completeCount = useMemo(
    () => parsedPreview.filter((r) => r.isComplete).length,
    [parsedPreview]
  );
  const incompleteCount = parsedPreview.length - completeCount;

  const handleConfirmImport = () => {
    const rowsToImport = parsedPreview.map((r) => r.payload);
    if (!rowsToImport.length) return;
    const result = onImportValidRows(rowsToImport);
    setImportSuccess(
      `تمت معالجة ${
        result.approvedCount + result.pendingCount
      } سجل: (${result.approvedCount}) تم اعتمادهم مباشرة، و(${
        result.pendingCount
      }) انتقلوا إلى قائمة «قيد الاعتماد» لاستكمال نواقصهم والتواصل مع أولياء أمورهم.`
    );
    setRawRows([]);
    setHeaders([]);
    setFileName("");
  };

  const handleCancelPreview = () => {
    setRawRows([]);
    setHeaders([]);
    setFileName("");
    setErrorMsg("");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-base font-bold text-[#0A192F]">
            المستورد الذكي لقوائم الطلاب السابقين (Excel / CSV)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            يقرأ المبالغ المدفوعة مسبقاً تلقائياً، ويقبل الصفوف المكتملة فوراً بينما ينقل الصفوف الناقصة إلى «قيد الاعتماد» مع تحديد النواقص.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsvTemplate}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0A192F] hover:border-[#1B5DA6]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>تنزيل نموذج CSV</span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1B5DA6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A192F]">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>
              {parsing ? "جاري التحليل..." : "اختيار ملف Excel / CSV"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleSelectFile}
            />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {importSuccess && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{importSuccess}</span>
        </div>
      )}

      {rawRows.length > 0 && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-bold text-[#0A192F]">
                معاينة الملف: {fileName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="font-bold text-emerald-700 tabular-nums">
                  مكتمل (قبول مباشر): {completeCount}
                </span>
                {incompleteCount > 0 && (
                  <span className="font-bold text-[#E85D2A] tabular-nums">
                    ناقص بيانات (يذهب لقيد الاعتماد): {incompleteCount}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancelPreview}
              className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-600"
              aria-label="إغلاق المعاينة"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-bold text-slate-600">
              تطابق الأعمدة المكتشف تلقائياً (يمكنك التعديل يدوياً عند الحاجة):
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {(Object.keys(FIELD_LABELS) as FieldKey[]).map((key) => (
                <div key={key}>
                  <label className="block text-[10px] font-semibold text-slate-500">
                    {FIELD_LABELS[key]}
                  </label>
                  <select
                    value={mapping[key]}
                    onChange={(e) =>
                      setMapping((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] text-[#0A192F]"
                  >
                    <option value="">— غير محدد —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">الطالب وولي الأمر</th>
                  <th className="px-3 py-2 font-semibold">الجوال</th>
                  <th className="px-3 py-2 font-semibold">المدفوع</th>
                  <th className="px-3 py-2 font-semibold">المسار التلقائي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedPreview.slice(0, 50).map((item) => (
                  <tr
                    key={item.rowNumber}
                    className={item.isComplete ? "" : "bg-[#FFF3EE]/70"}
                  >
                    <td className="px-3 py-2 tabular-nums text-slate-500">
                      {item.rowNumber}
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-bold text-[#0A192F]">
                        {item.payload.studentName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.payload.parentName} • {item.payload.grade} •{" "}
                        {item.payload.neighborhood}
                      </p>
                    </td>
                    <td
                      className="px-3 py-2 tabular-nums text-[#0A192F]"
                      dir="ltr"
                    >
                      {item.payload.primaryPhone || "—"}
                    </td>
                    <td className="px-3 py-2 tabular-nums font-bold text-[#1B5DA6]">
                      {typeof item.payload.paidAmount === "number"
                        ? `${item.payload.paidAmount} ر.س`
                        : "تلقائي"}
                    </td>
                    <td className="px-3 py-2">
                      {item.isComplete ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>مقبول مباشر</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[10px] font-bold text-[#E85D2A]">
                          <AlertTriangle className="h-3 w-3" />
                          <span>
                            قيد الاعتماد — ينقص: {item.missingReasons.join("، ")}
                          </span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelPreview}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={parsedPreview.length === 0}
              onClick={handleConfirmImport}
              className="rounded-full bg-[#E85D2A] px-5 py-2 text-xs font-bold text-white hover:bg-[#D14B1A] disabled:opacity-40"
            >
              اعتماد واستيراد القائمة ({parsedPreview.length} سجل)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
