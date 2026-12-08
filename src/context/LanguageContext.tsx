"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";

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

// قاموس الجمل الكاملة الثابتة لضمان صياغة إدارية فورية بدون انتظار
const EXACT_PHRASES: Record<string, string> = {
  "مدارس الإبداع في التطوير (CDS)": "Creativity in Development Schools (CDS)",
  "مدارس الإبداع في التطوير": "Creativity in Development Schools",
  "منظومة إدارة النقل المدرسي": "School Transport Management System",
  "نقل مدرسي ذكي بمعايير أمان موثقة": "Smart School Transport with Certified Safety Standards",
  "الرئيسية": "Home",
  "الباقات": "Packages",
  "الاشتراك": "Subscribe",
  "الأسئلة والتواصل": "FAQ & Contact",
  "الأسئلة الشائعة": "FAQ",
  "بوابة الدخول": "Portal Login",
  "تسجيل الدخول": "Sign In",
  "تسجيل الخروج": "Sign Out",
  "لوحة الإدارة": "Admin Portal",
  "بوابة ولي الأمر": "Parent Portal",
  "بوابة السائق": "Driver Portal",
  "حاضر": "Present",
  "غائب": "Absent",
  "قيد المراجعة": "Pending Review",
  "معتمد": "Approved",
  "مرفوض": "Rejected",
  "مدفوع": "Paid",
  "غير مدفوع": "Unpaid",
  "حفظ التغييرات": "Save Changes",
  "إلغاء": "Cancel",
  "تأكيد": "Confirm",
  "إغلاق": "Close",
  "إخفاء": "Dismiss",
};

const CACHE_KEY = "cds_full_sentence_en_v2";
const translationCache: Record<string, string> = { ...EXACT_PHRASES };
const inFlight = new Set<string>();

if (typeof window !== "undefined") {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    if (saved) Object.assign(translationCache, JSON.parse(saved));
  } catch {
    // ignore storage errors
  }
}

function persistCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(translationCache));
  } catch {
    // ignore quota errors
  }
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

// ترجمة جملة كاملة حقيقية دفعة واحدة بدون تقطيع الكلمات
async function translateBatch(sentences: string[], onDone: () => void) {
  const unique = Array.from(
    new Set(
      sentences
        .map((s) => s.trim())
        .filter((s) => s && hasArabic(s) && !translationCache[s] && !inFlight.has(s))
    )
  );

  if (unique.length === 0) return;

  // تقسيم الطلبات إلى دفعات (كل دفعة 15 جملة) لضمان سرعة الاستجابة وعدم رفض الطلب
  const CHUNK_SIZE = 15;
  for (let i = 0; i < unique.length; i += CHUNK_SIZE) {
    const chunk = unique.slice(i, i + CHUNK_SIZE);
    chunk.forEach((item) => inFlight.add(item));

    const separator = "\n|||\n";
    const joined = chunk.join(separator);

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(
        joined
      )}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const fullTranslated = Array.isArray(data?.[0])
          ? data[0].map((seg: [string]) => seg?.[0] || "").join("")
          : "";

        const parts = fullTranslated.split(/\s*\|\|\|\s*/);
        chunk.forEach((orig, idx) => {
          const trans = parts[idx]?.trim();
          if (trans) {
            translationCache[orig] = trans;
          }
        });
        persistCache();
        onDone();
      }
    } catch {
      // في حال فشل الطلب المجمّع، نترجم كل جملة على حدة كاحتياط
      for (const single of chunk) {
        try {
          const res = await fetch(
            `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(
              single
            )}`
          );
          if (res.ok) {
            const data = await res.json();
            const trans = Array.isArray(data?.[0])
              ? data[0].map((seg: [string]) => seg?.[0] || "").join("").trim()
              : "";
            if (trans) {
              translationCache[single] = trans;
              persistCache();
            }
          }
        } catch {
          // ignore
        }
      }
      onDone();
    } finally {
      chunk.forEach((item) => inFlight.delete(item));
    }
  }
}

const originalTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Record<string, string>>();

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");
  const isApplyingRef = useRef(false);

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

    const syncDom = () => {
      if (isApplyingRef.current) return;
      isApplyingRef.current = true;

      try {
        const missingSentences: string[] = [];
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          null
        );

        let node: Node | null;
        while ((node = walker.nextNode())) {
          const textNode = node as Text;
          const parentTag = textNode.parentElement?.tagName;
          if (parentTag === "SCRIPT" || parentTag === "STYLE" || parentTag === "NOSCRIPT") {
            continue;
          }

          const currentVal = textNode.nodeValue || "";
          if (!currentVal.trim()) continue;

          if (lang === "en") {
            if (!originalTextMap.has(textNode) && hasArabic(currentVal)) {
              originalTextMap.set(textNode, currentVal);
            }
            const orig = originalTextMap.get(textNode);
            if (!orig) continue;

            const trimmed = orig.trim();
            const cached = translationCache[trimmed];
            if (cached) {
              const leadingSpace = orig.match(/^\s*/)?.[0] || "";
              const trailingSpace = orig.match(/\s*$/)?.[0] || "";
              const nextVal = `${leadingSpace}${cached}${trailingSpace}`;
              if (textNode.nodeValue !== nextVal) {
                textNode.nodeValue = nextVal;
              }
            } else {
              missingSentences.push(trimmed);
            }
          } else {
            const orig = originalTextMap.get(textNode);
            if (orig && textNode.nodeValue !== orig) {
              textNode.nodeValue = orig;
            }
          }
        }

        // ترجمة النصوص التوضيحية (placeholder) وعناوين الأزرار (title / aria-label)
        const elements = document.querySelectorAll(
          "input[placeholder], textarea[placeholder], [title], [aria-label]"
        );
        elements.forEach((el) => {
          const attrs = ["placeholder", "title", "aria-label"] as const;
          let saved = originalAttrMap.get(el);

          attrs.forEach((attr) => {
            const val = el.getAttribute(attr);
            if (!val) return;

            if (lang === "en") {
              if (hasArabic(val)) {
                if (!saved) {
                  saved = {};
                  originalAttrMap.set(el, saved);
                }
                if (!saved[attr]) saved[attr] = val;
              }
              const origAttr = saved?.[attr];
              if (origAttr) {
                const cached = translationCache[origAttr.trim()];
                if (cached && el.getAttribute(attr) !== cached) {
                  el.setAttribute(attr, cached);
                } else if (!cached) {
                  missingSentences.push(origAttr.trim());
                }
              }
            } else {
              const origAttr = saved?.[attr];
              if (origAttr && el.getAttribute(attr) !== origAttr) {
                el.setAttribute(attr, origAttr);
              }
            }
          });
        });

        if (lang === "en" && missingSentences.length > 0) {
          translateBatch(missingSentences, () => {
            syncDom();
          });
        }
      } finally {
        isApplyingRef.current = false;
      }
    };

    syncDom();

    const observer = new MutationObserver(() => {
      if (lang === "en") {
        syncDom();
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
