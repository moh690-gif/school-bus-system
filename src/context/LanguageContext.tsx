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

// قاموس المصطلحات الإدارية والمدرسية المعتمد (صياغة رسمية دقيقة)
const AR_TO_EN_PHRASES: [string, string][] = [
  // الهوية والصفحة الرئيسية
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
  ["كيف تعمل المنظومة", "How the System Works"],
  ["مميزات النقل المدرسي", "Transport Features"],
  ["ابدأ رحلتك الآن", "Start Your Journey Now"],
  ["تواصل معنا", "Contact Us"],

  // القوائم والتنقل
  ["الرئيسية", "Home"],
  ["الباقات", "Packages"],
  ["الاشتراك", "Subscribe"],
  ["الأسئلة والتواصل", "FAQ & Contact"],
  ["الأسئلة الشائعة", "FAQ"],
  ["بوابة الدخول", "Portal Login"],
  ["تسجيل الدخول", "Sign In"],
  ["تسجيل الخروج", "Sign Out"],
  ["العودة للرئيسية", "Back to Home"],

  // البوابات الثلاث
  ["لوحة تحكم الإدارة", "Admin Control Panel"],
  ["لوحة الإدارة", "Admin Portal"],
  ["بوابة ولي الأمر", "Parent Portal"],
  ["لوحة ولي الأمر", "Parent Dashboard"],
  ["بوابة السائق", "Driver Portal"],
  ["لوحة السائق", "Driver Dashboard"],
  ["إدارة النقل المدرسي", "Transport Management"],
  ["اختر البوابة المناسبة للمتابعة", "Select the appropriate portal to continue"],
  ["دخول الإدارة", "Admin Access"],
  ["دخول ولي الأمر", "Parent Access"],
  ["دخول السائق", "Driver Access"],
  ["رمز الدخول", "Access Code"],
  ["كلمة المرور", "Password"],
  ["بيانات الدخول غير صحيحة", "Invalid login credentials"],

  // الاشتراك والباقات
  ["اشترك الآن", "Subscribe Now"],
  ["طلب اشتراك جديد", "New Subscription Request"],
  ["إرسال الطلب", "Submit Request"],
  ["إرسال طلب الاشتراك", "Submit Subscription Request"],
  ["تم إرسال طلبك بنجاح", "Your request has been submitted successfully"],
  ["بيانات ولي الأمر", "Parent Information"],
  ["بيانات الطالب", "Student Information"],
  ["اسم الطالب الرباعي", "Student Full Name"],
  ["اسم الطالب", "Student Name"],
  ["اسم ولي الأمر", "Parent Name"],
  ["رقم الجوال", "Mobile Number"],
  ["رقم جوال ولي الأمر", "Parent Mobile Number"],
  ["الحي السكني", "District / Neighborhood"],
  ["اختر الحي", "Select District"],
  ["المرحلة الدراسية", "Educational Stage"],
  ["الصف الدراسي", "Grade / Class"],
  ["تحديد الموقع على الخريطة", "Pin Location on Map"],
  ["تحديد موقعي الحالي", "Use My Current Location"],
  ["صورة باب المنزل", "Home Entrance Photo"],
  ["إرفاق صورة", "Attach Photo"],
  ["إيصال التحويل البنكي", "Bank Transfer Receipt"],
  ["إيصال التحويل", "Transfer Receipt"],
  ["اختر الباقة", "Select Package"],
  ["باقات الاشتراك", "Subscription Packages"],
  ["الباقة الشهرية", "Monthly Package"],
  ["الباقة الفصلية", "Term Package"],
  ["الباقة السنوية", "Annual Package"],
  ["نوع الرحلة", "Trip Type"],
  ["ذهاب وعودة", "Round Trip"],
  ["ذهاب فقط", "Morning Pickup Only"],
  ["عودة فقط", "Afternoon Drop-off Only"],
  ["ريال سعودي", "SAR"],
  ["ر.س", "SAR"],

  // لوحة السائق وولي الأمر
  ["قائمة الركاب", "Passengers List"],
  ["ركاب الحافلة", "Bus Passengers"],
  ["تحضير الطلاب", "Student Attendance"],
  ["حاضر", "Present"],
  ["غائب", "Absent"],
  ["تم التحضير", "Checked In"],
  ["إبلاغ عن غياب", "Report Absence"],
  ["إلغاء الغياب", "Cancel Absence"],
  ["تأكيد الغياب", "Confirm Absence"],
  ["حالة الطالب اليوم", "Today's Student Status"],
  ["بدء الرحلة", "Start Trip"],
  ["إنهاء الرحلة", "End Trip"],
  ["رحلة الذهاب", "Morning Trip"],
  ["رحلة العودة", "Afternoon Trip"],
  ["موقع المنزل", "Home Location"],
  ["فتح في الخرائط", "Open in Maps"],
  ["اتصال بولي الأمر", "Call Parent"],
  ["واتساب", "WhatsApp"],
  ["إرسال إشعار", "Send Notification"],
  ["الإشعارات", "Notifications"],
  ["لا توجد إشعارات", "No notifications"],

  // لوحة الإدارة والتبويبات
  ["نظرة عامة", "Overview"],
  ["إجمالي الطلاب", "Total Students"],
  ["الحافلات النشطة", "Active Buses"],
  ["الطلبات المعلقة", "Pending Requests"],
  ["إجمالي الإيرادات", "Total Revenue"],
  ["الطلاب", "Students"],
  ["أولياء الأمور", "Parents"],
  ["الحافلات", "Buses"],
  ["السائقين", "Drivers"],
  ["المالية والحوالات", "Finance & Transfers"],
  ["المالية", "Finance"],
  ["إعدادات الموقع", "Site Settings"],
  ["تخصيص النصوص", "Customize Content"],
  ["استيراد ذكي", "Smart Import"],
  ["تصدير البيانات", "Export Data"],
  ["قيد المراجعة", "Pending Review"],
  ["معتمد", "Approved"],
  ["قبول الطلب", "Approve Request"],
  ["رفض الطلب", "Reject Request"],
  ["مرفوض", "Rejected"],
  ["مدفوع", "Paid"],
  ["غير مدفوع", "Unpaid"],
  ["تعيين حافلة", "Assign Bus"],
  ["رقم الحافلة", "Bus Number"],
  ["اسم السائق", "Driver Name"],
  ["السعة الاستيعابية", "Capacity"],

  // أزرار وعناصر عامة
  ["ابحث بالاسم أو الجوال أو الحي...", "Search by name, mobile, or district..."],
  ["بحث...", "Search..."],
  ["لا توجد نتائج مطابقة", "No matching results found"],
  ["إخفاء", "Dismiss"],
  ["حفظ التغييرات", "Save Changes"],
  ["تم الحفظ بنجاح", "Saved successfully"],
  ["إلغاء", "Cancel"],
  ["تأكيد", "Confirm"],
  ["إغلاق", "Close"],
  ["التالي", "Next"],
  ["السابق", "Previous"],
  ["عرض التفاصيل", "View Details"],
  ["تعديل", "Edit"],
  ["حذف", "Delete"],
  ["إضافة جديد", "Add New"],
  ["إضافة", "Add"],
  ["جميع الحقوق محفوظة", "All Rights Reserved"],
];

const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();
const dynamicCache: Record<string, string> = {};
const pendingTranslations = new Set<string>();

// تحميل الكاش المحفوظ في المتصفح
if (typeof window !== "undefined") {
  try {
    const stored = localStorage.getItem("cds_en_cache_v1");
    if (stored) Object.assign(dynamicCache, JSON.parse(stored));
  } catch {
    // تجاهل أخطاء التخزين
  }
}

function saveCache() {
  try {
    localStorage.setItem("cds_en_cache_v1", JSON.stringify(dynamicCache));
  } catch {
    // تجاهل أخطاء الامتلاء
  }
}

function translateLocal(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || !/[\u0600-\u06FF]/.test(trimmed)) return raw;

  if (dynamicCache[trimmed]) {
    return raw.replace(trimmed, dynamicCache[trimmed]);
  }

  let result = raw;
  for (const [ar, en] of AR_TO_EN_PHRASES) {
    if (result.includes(ar)) {
      result = result.split(ar).join(en);
    }
  }
  return result;
}

// ترجمة تلقائية لأي نص عربي جديد أو معدّل من لوحة الإدارة لم يُغطَّ في القاموس
async function fetchAutoTranslation(
  arabicText: string,
  onComplete: () => void
) {
  const key = arabicText.trim();
  if (!key || dynamicCache[key] || pendingTranslations.has(key)) return;
  if (key.length > 400) return;

  pendingTranslations.add(key);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(
      key
    )}`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((part: [string]) => part?.[0] || "").join("")
      : "";

    if (translated && translated.trim()) {
      dynamicCache[key] = translated.trim();
      saveCache();
      onComplete();
    }
  } catch {
    // في حال انقطاع الإنترنت يعتمد على القاموس المحلي فقط
  } finally {
    pendingTranslations.delete(key);
  }
}

function applyDomTranslation(targetLang: Lang, retrigger: () => void) {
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
      const translated = translateLocal(source);

      if (translated !== currentVal) {
        textNode.nodeValue = translated;
      }

      // إذا بقي أي حرف عربي (مثل نص أضفته من لوحة الإدارة)، يترجمه تلقائياً ويحفظه
      if (/[\u0600-\u06FF]/.test(translated)) {
        fetchAutoTranslation(translated, retrigger);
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
      const translated = translateLocal(source);
      el.setAttribute("placeholder", translated);
      if (/[\u0600-\u06FF]/.test(translated)) {
        fetchAutoTranslation(translated, retrigger);
      }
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

    const runTranslation = () => applyDomTranslation(lang, runTranslation);
    runTranslation();

    const observer = new MutationObserver(() => {
      if (lang === "en") {
        runTranslation();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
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
