"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "ar" | "en";

interface LanguageContextType {
  lang: Lang;
  toggleLang: () => void;
  setLang: (l: Lang) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "ar",
  toggleLang: () => {},
  setLang: () => {},
});

// قاموس المصطلحات المعتمد للمنصة (صياغة احترافية لمدارس الإبداع في التطوير CDS)
const AR_TO_EN_PHRASES: [string, string][] = [
  ["مدارس الإبداع في التطوير (CDS)", "Creativity in Development Schools (CDS)"],
  ["مدارس الإبداع في التطوير", "Creativity in Development Schools"],
  ["منظومة إدارة النقل المدرسي", "School Transport Management System"],
  ["نقل مدرسي ذكي بمعايير أمان موثقة", "Smart School Transport with Certified Safety Standards"],
  ["لباب البيت", "Door-to-Door"],
  ["التوصيل المباشر", "Direct Pickup & Drop-off"],
  ["أمان 100%", "100% Safety"],
  ["المقصورة الذكية", "Smart Cabin"],
  ["أسطول حافلات", "Bus Fleet"],
  ["ثقة أولياء الأمور", "Trusted by Parents"],
  ["أسر مدارس الإبداع في التطوير", "CDS School Families"],
  ["الرئيسية", "Home"],
  ["الباقات", "Packages"],
  ["الاشتراك", "Subscribe"],
  ["الأسئلة والتواصل", "FAQ & Contact"],
  ["الأسئلة الشائعة", "FAQ"],
  ["بوابة الدخول", "Portal Login"],
  ["تسجيل الدخول", "Sign In"],
  ["تسجيل الخروج", "Sign Out"],
  ["لوحة الإدارة", "Admin Portal"],
  ["بوابة ولي الأمر", "Parent Portal"],
  ["بوابة السائق", "Driver Portal"],
  ["إدارة النقل المدرسي", "Transport Management"],
  ["اشترك الآن", "Subscribe Now"],
  ["طلب اشتراك جديد", "New Subscription Request"],
  ["إرسال الطلب", "Submit Request"],
  ["بيانات ولي الأمر", "Parent Information"],
  ["بيانات الطالب", "Student Information"],
  ["اسم الطالب", "Student Name"],
  ["اسم ولي الأمر", "Parent Name"],
  ["رقم الجوال", "Mobile Number"],
  ["الحي السكني", "District / Neighborhood"],
  ["تحديد الموقع على الخريطة", "Pin Location on Map"],
  ["صورة باب المنزل", "Home Entrance Photo"],
  ["إيصال التحويل", "Transfer Receipt"],
  ["اختر الباقة", "Select Package"],
  ["الباقة الشهرية", "Monthly Package"],
  ["الباقة الفصلية", "Term Package"],
  ["الباقة السنوية", "Annual Package"],
  ["ذهاب وعودة", "Round Trip"],
  ["ذهاب فقط", "One Way (Morning)"],
  ["عودة فقط", "One Way (Afternoon)"],
  ["ريال سعودي", "SAR"],
  ["ر.س", "SAR"],
  ["حاضر", "Present"],
  ["غائب", "Absent"],
  ["إبلاغ عن غياب", "Report Absence"],
  ["إلغاء الغياب", "Cancel Absence"],
  ["قيد المراجعة", "Pending Review"],
  ["معتمد", "Approved"],
  ["مرفوض", "Rejected"],
  ["مدفوع", "Paid"],
  ["غير مدفوع", "Unpaid"],
  ["الطلاب", "Students"],
  ["الحافلات", "Buses"],
  ["السائقين", "Drivers"],
  ["الطلبات المعلقة", "Pending Requests"],
  ["المالية", "Finance"],
  ["إعدادات الموقع", "Site Settings"],
  ["استيراد ذكي", "Smart Import"],
  ["بحث...", "Search..."],
  ["إخفاء", "Dismiss"],
  ["حفظ التغييرات", "Save Changes"],
  ["إلغاء", "Cancel"],
  ["تأكيد", "Confirm"],
  ["إغلاق", "Close"],
  ["التالي", "Next"],
  ["السابق", "Previous"],
  ["عرض التفاصيل", "View Details"],
  ["جميع الحقوق محفوظة", "All Rights Reserved"],
];

// ترجمة ذكية للكلمات المفردة المتبقية حتى لا يظهر نص مختلط
const AR_TO_EN_WORDS: Record<string, string> = {
  "المسار": "Route",
  "مسار": "Route",
  "الحافلة": "Bus",
  "حافلة": "Bus",
  "السائق": "Driver",
  "الطالب": "Student",
  "المرحلة": "Grade",
  "الصف": "Class",
  "الفترة": "Period",
  "الحالة": "Status",
  "الإجراءات": "Actions",
  "تعديل": "Edit",
  "حذف": "Delete",
  "إضافة": "Add",
  "ملاحظات": "Notes",
  "التاريخ": "Date",
  "الوقت": "Time",
  "الصباح": "Morning",
  "المساء": "Afternoon",
  "الكل": "All",
  "نعم": "Yes",
  "لا": "No",
  "من": "From",
  "إلى": "To",
  "في": "in",
  "مع": "with",
  "عن": "about",
  "أو": "or",
  "و": "and",
};

const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();

function translateStringToEn(raw: string): string {
  if (!/[\u0600-\u06FF]/.test(raw)) return raw;
  let result = raw;

  for (const [ar, en] of AR_TO_EN_PHRASES) {
    if (result.includes(ar)) {
      result = result.split(ar).join(en);
    }
  }

  result = result.replace(/[\u0600-\u06FF]+/g, (word) => {
    const clean = word.replace(/^ال/, "");
    return AR_TO_EN_WORDS[word] || AR_TO_EN_WORDS[clean] || word;
  });

  return result;
}

function applyDomTranslation(targetLang: Lang) {
  if (typeof document === "undefined") return;

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null
  );

  let node: Node | null;
  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    const parentTag = textNode.parentElement?.tagName;
    if (parentTag === "SCRIPT" || parentTag === "STYLE") continue;

    const currentVal = textNode.nodeValue || "";
    if (!currentVal.trim()) continue;

    if (targetLang === "en") {
      if (!originalTextMap.has(textNode) && /[\u0600-\u06FF]/.test(currentVal)) {
        originalTextMap.set(textNode, currentVal);
      }
      const source = originalTextMap.get(textNode) ?? currentVal;
      const translated = translateStringToEn(source);
      if (translated !== currentVal) {
        textNode.nodeValue = translated;
      }
    } else {
      const savedAr = originalTextMap.get(textNode);
      if (savedAr && savedAr !== currentVal) {
        textNode.nodeValue = savedAr;
      }
    }
  }

  const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    "input[placeholder], textarea[placeholder]"
  );
  inputs.forEach((el) => {
    const ph = el.getAttribute("placeholder") || "";
    if (targetLang === "en") {
      if (!originalPlaceholderMap.has(el) && /[\u0600-\u06FF]/.test(ph)) {
        originalPlaceholderMap.set(el, ph);
      }
      const source = originalPlaceholderMap.get(el) ?? ph;
      el.setAttribute("placeholder", translateStringToEn(source));
    } else {
      const savedPh = originalPlaceholderMap.get(el);
      if (savedPh) el.setAttribute("placeholder", savedPh);
    }
  });
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    const saved = localStorage.getItem("cds_lang") as Lang | null;
    if (saved === "en" || saved === "ar") {
      setLangState(saved);
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";

    if (lang === "en") {
      document.body.classList.remove("text-right");
      document.body.classList.add("text-left");
    } else {
      document.body.classList.remove("text-left");
      document.body.classList.add("text-right");
    }

    applyDomTranslation(lang);

    const observer = new MutationObserver(() => {
      if (lang === "en") {
        applyDomTranslation("en");
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [lang]);

  const setLang = (newLang: Lang) => {
    setLangState(newLang);
    localStorage.setItem("cds_lang", newLang);
  };

  const toggleLang = () => {
    setLang(lang === "ar" ? "en" : "ar");
  };

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
