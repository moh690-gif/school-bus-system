"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { compressImageFile } from "@/lib/imageCompression";
import { InstitutionalSettings, SiteContentConfig } from "@/types/transport";

const PAGE_ROUTES = [
  { value: "/", label: "الصفحة الرئيسية (/)" },
  { value: "/packages", label: "صفحة الباقات (/packages)" },
  { value: "/subscribe", label: "صفحة الاشتراك (/subscribe)" },
  { value: "/faq", label: "الأسئلة الشائعة (/faq)" },
  { value: "/parent", label: "بوابة ولي الأمر (/parent)" },
  { value: "/driver", label: "واجهة السائق (/driver)" },
  { value: "/admin", label: "لوحة الإدارة (/admin)" },
];

export function AdminSiteCmsPanel() {
  const {
    siteContent,
    updateSiteContent,
    settings,
    updateSettings,
    storageWarning,
  } = useSchoolBus();

  const [draftContent, setDraftContent] =
    useState<SiteContentConfig>(siteContent);
  const [draftSettings, setDraftSettings] =
    useState<InstitutionalSettings>(settings);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraftContent(siteContent);
    }
  }, [siteContent, hasUnsavedChanges]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraftSettings(settings);
    }
  }, [settings, hasUnsavedChanges]);

  const patchContent = (
    updater: (prev: SiteContentConfig) => SiteContentConfig
  ) => {
    setDraftContent((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const patchSettings = (
    updater: (prev: InstitutionalSettings) => InstitutionalSettings
  ) => {
    setDraftSettings((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const handleSaveAll = () => {
    setErrorToast("");
    const payloadSize = new Blob([
      JSON.stringify({ draftContent, draftSettings }),
    ]).size;

    if (payloadSize > 850 * 1024) {
      setErrorToast(
        `حجم البيانات والصور كبير جداً (${Math.round(
          payloadSize / 1024
        )} KB). الحد الأقصى المسموح في قاعدة البيانات هو 850 KB. قلل عدد الصور المرفوعة أو أعد رفعها بجودة أصغر.`
      );
      return;
    }

    setIsSaving(true);
    updateSiteContent(() => draftContent);
    setTimeout(() => {
      updateSettings(() => draftSettings);
      setHasUnsavedChanges(false);
      setIsSaving(false);
      setSavedToast("تم حفظ جميع التعديلات وتثبيتها على الموقع بنجاح.");
      setTimeout(() => setSavedToast(""), 4000);
    }, 150);
  };

  const handleDiscardChanges = () => {
    setDraftContent(siteContent);
    setDraftSettings(settings);
    setHasUnsavedChanges(false);
    setErrorToast("");
  };

  const handleUploadImage = async (
    file: File,
    onUrl: (dataUrl: string) => void
  ) => {
    setErrorToast("");
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 800,
        quality: 0.6,
        maxBytes: 90 * 1024,
      });
      onUrl(compressed.dataUrl);
      const kb = Math.max(1, Math.round(compressed.compressedBytes / 1024));
      setSavedToast(
        `تم تجهيز الصورة (${kb} KB) — اضغط «حفظ واعتماد التغييرات» لتثبيتها.`
      );
    } catch (err) {
      setErrorToast(
        err instanceof Error ? err.message : "تعذر ضغط الصورة المرفوعة."
      );
    }
  };

  const servicePillars = draftContent.servicePillars ?? [];

  return (
    <div className="space-y-6">
      <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md px-5 py-4 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-[#111827]">
            مركز التحكم الشامل في الصفحة الرئيسية والموقع
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            عدّل النصوص والصور والبطاقات بحرية، ثم اضغط زر الحفظ لتثبيت التعديلات في قاعدة البيانات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedToast && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
              {savedToast}
            </span>
          )}
          {(errorToast || storageWarning) && (
            <span className="rounded-full bg-red-50 border border-red-200 px-3.5 py-1.5 text-xs font-bold text-red-700">
              {errorToast || storageWarning}
            </span>
          )}

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleDiscardChanges}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>تراجع</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={!hasUnsavedChanges || isSaving}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white transition-colors ${
              hasUnsavedChanges && !isSaving
                ? "bg-[#E85D2A] hover:bg-[#D14B1A] shadow-sm"
                : "bg-slate-400 cursor-not-allowed"
            }`}
          >
            <Check className="h-4 w-4" />
            <span>
              {isSaving
                ? "جاري الحفظ..."
                : hasUnsavedChanges
                ? "حفظ واعتماد التغييرات"
                : "جميع التغييرات محفوظة"}
            </span>
          </button>
        </div>
      </div>

      {/* 1. Header, Phone Numbers & Social Accounts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
        <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
          1. الهيدر، زر الانتقال السريع، أرقام التواصل، وحسابات السوشال ميديا
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              اسم المدرسة الرسمي
            </label>
            <input
              type="text"
              value={draftSettings.schoolName}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({ ...p, schoolName: val }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              نص زر الدخول في الهيدر
            </label>
            <input
              type="text"
              value={draftContent.headerPortalBtnText}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  headerPortalBtnText: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              وجهة زر السهم البرتقالي في الهيدر
            </label>
            <select
              value={draftContent.headerActionHref || "/subscribe"}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  headerActionHref: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B5DA6]"
            >
              {PAGE_ROUTES.map((r) => (
                <option key={r.value} value={r.value}>
                  ينتقل إلى: {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم الإدارة والواتساب
            </label>
            <input
              type="text"
              dir="ltr"
              value={draftSettings.fleetSupervisorPhone}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  fleetSupervisorPhone: val,
                  whatsappNumber: val.replace(/\D/g, ""),
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رقم المحاسب
            </label>
            <input
              type="text"
              dir="ltr"
              value={draftSettings.accountingPhone}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  accountingPhone: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-right text-xs tabular-nums focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
        </div>

        {/* Social Media Links */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رابط حساب X
            </label>
            <input
              type="url"
              dir="ltr"
              value={draftSettings.social.x}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  social: { ...p.social, x: val },
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رابط Instagram
            </label>
            <input
              type="url"
              dir="ltr"
              value={draftSettings.social.instagram}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  social: { ...p.social, instagram: val },
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رابط Snapchat
            </label>
            <input
              type="url"
              dir="ltr"
              value={draftSettings.social.snapchat}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  social: { ...p.social, snapchat: val },
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              رابط TikTok
            </label>
            <input
              type="url"
              dir="ltr"
              value={draftSettings.social.tiktok}
              onChange={(e) => {
                const val = e.target.value;
                patchSettings((p) => ({
                  ...p,
                  social: { ...p.social, tiktok: val },
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
        </div>

        {/* Header Nav Links Editor */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#111827]">
              روابط القائمة العلوية (الهيدر) والصفحات المنتقلة إليها:
            </p>
            <button
              type="button"
              onClick={() =>
                patchContent((p) => ({
                  ...p,
                  navLinks: [
                    ...p.navLinks,
                    { id: `nav-${Date.now()}`, label: "رابط جديد", href: "/packages" },
                  ],
                }))
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#1B5DA6] px-3 py-1 text-[11px] font-bold text-[#1B5DA6] hover:bg-[#1B5DA6] hover:text-white"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة رابط</span>
            </button>
          </div>
          <div className="space-y-2">
            {draftContent.navLinks.map((nav, idx) => (
              <div
                key={nav.id}
                className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={nav.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      navLinks: p.navLinks.map((n, i) =>
                        i === idx ? { ...n, label: val } : n
                      ),
                    }));
                  }}
                  placeholder="اسم الرابط"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold sm:col-span-5"
                />
                <select
                  value={nav.href}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      navLinks: p.navLinks.map((n, i) =>
                        i === idx ? { ...n, href: val } : n
                      ),
                    }));
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:col-span-5"
                >
                  {PAGE_ROUTES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={draftContent.navLinks.length <= 1}
                  onClick={() =>
                    patchContent((p) => ({
                      ...p,
                      navLinks: p.navLinks.filter((_, i) => i !== idx),
                    }))
                  }
                  className="flex items-center justify-center rounded-lg border border-red-200 bg-white px-2 py-1.5 text-xs text-red-700 disabled:opacity-40 sm:col-span-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Hero Text, Cutout Button Route & Rotating Hero Images */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            2. نصوص وصور واجهة البداية (الهيرو)
          </h3>
          <button
            type="button"
            onClick={() =>
              patchContent((p) => ({
                ...p,
                heroSlides: [
                  ...p.heroSlides,
                  {
                    id: `slide-${Date.now()}`,
                    image: "/hero-1.webp",
                    tag: "شريحة جديدة",
                    title: "عنوان مختصر",
                    subtitle: "وصف مختصر يظهر أسفل الصورة",
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#1B5DA6] px-3 py-1.5 text-[11px] font-bold text-white"
          >
            <Plus className="h-3 w-3" />
            <span>إضافة صورة عرض</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              السطر الأول للعنوان الرئيسي
            </label>
            <input
              type="text"
              value={draftContent.heroTitleLine1}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  heroTitleLine1: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              السطر الثاني للعنوان (الأزرق)
            </label>
            <input
              type="text"
              value={draftContent.heroTitleLine2}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  heroTitleLine2: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              نص شارة الثقة أعلى الهيرو
            </label>
            <input
              type="text"
              value={draftContent.heroTrustLabel}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  heroTrustLabel: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              تقييم النجوم النصي
            </label>
            <input
              type="text"
              value={draftContent.heroTrustStars}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  heroTrustStars: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              الصفحة التي ينتقل إليها زر السهم داخل صورة الهيرو
            </label>
            <select
              value={draftContent.heroCutoutHref || "/subscribe"}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  heroCutoutHref: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B5DA6]"
            >
              {PAGE_ROUTES.map((r) => (
                <option key={r.value} value={r.value}>
                  ينتقل إلى: {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {draftContent.heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-4 space-y-2">
                <span className="inline-block rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1B5DA6]">
                  موقع الظهور: واجهة البداية — صورة {idx + 1}
                </span>
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="h-28 w-full rounded-xl border border-slate-200 object-cover"
                />
                <div className="flex items-center gap-2">
                  <label className="flex-1 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-[#111827] hover:border-[#1B5DA6]">
                    <Upload className="h-3 w-3 text-[#1B5DA6]" />
                    <span>تغيير الصورة</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleUploadImage(f, (url) =>
                            patchContent((p) => ({
                              ...p,
                              heroSlides: p.heroSlides.map((s, i) =>
                                i === idx ? { ...s, image: url } : s
                              ),
                            }))
                          );
                        }
                      }}
                    />
                  </label>
                  {draftContent.heroSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        patchContent((p) => ({
                          ...p,
                          heroSlides: p.heroSlides.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-full border border-red-200 bg-white p-1.5 text-red-700"
                      title="حذف الصورة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-8 space-y-2.5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={slide.tag}
                    onChange={(e) => {
                      const val = e.target.value;
                      patchContent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) =>
                          i === idx ? { ...s, tag: val } : s
                        ),
                      }));
                    }}
                    placeholder="الشارة العلوية"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={slide.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      patchContent((p) => ({
                        ...p,
                        heroSlides: p.heroSlides.map((s, i) =>
                          i === idx ? { ...s, title: val } : s
                        ),
                      }));
                    }}
                    placeholder="العنوان الرئيسي للصورة"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
                <textarea
                  rows={2}
                  value={slide.subtitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      heroSlides: p.heroSlides.map((s, i) =>
                        i === idx ? { ...s, subtitle: val } : s
                      ),
                    }));
                  }}
                  placeholder="الوصف"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Photo Cards Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            3. البطاقات المائلة والصور والأزرار في الصفحة الرئيسية
          </h3>
          <button
            type="button"
            onClick={() =>
              patchContent((p) => ({
                ...p,
                photoCards: [
                  ...p.photoCards,
                  {
                    id: `card-${Date.now()}`,
                    title: "بطاقة جديدة",
                    subtitle: "وصف مختصر يظهر فوق الصورة",
                    image: "/hero-1.webp",
                    href: "/subscribe",
                    requiresAuth: false,
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#1B5DA6] px-3 py-1.5 text-[11px] font-bold text-white"
          >
            <Plus className="h-3 w-3" />
            <span>إضافة بطاقة</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              شارة قسم البطاقات
            </label>
            <input
              type="text"
              value={draftContent.cardsSectionBadge}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  cardsSectionBadge: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              العنوان الرئيسي لقسم البطاقات
            </label>
            <input
              type="text"
              value={draftContent.cardsSectionTitle}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  cardsSectionTitle: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {draftContent.photoCards.map((card, idx) => (
            <div
              key={card.id}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#E85D2A]">
                  موقع الظهور: البطاقة المائلة {idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <label className="cursor-pointer rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-bold text-[#111827] hover:border-[#1B5DA6]">
                    تغيير الصورة
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleUploadImage(f, (url) =>
                            patchContent((p) => ({
                              ...p,
                              photoCards: p.photoCards.map((c, i) =>
                                i === idx ? { ...c, image: url } : c
                              ),
                            }))
                          );
                        }
                      }}
                    />
                  </label>
                  {draftContent.photoCards.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        patchContent((p) => ({
                          ...p,
                          photoCards: p.photoCards.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded-full border border-red-200 bg-white p-1 text-red-700"
                      title="حذف البطاقة"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
              <img
                src={card.image}
                alt={card.title}
                className="h-24 w-full rounded-xl object-cover border border-slate-200"
              />
              <input
                type="text"
                value={card.title}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    photoCards: p.photoCards.map((c, i) =>
                      i === idx ? { ...c, title: val } : c
                    ),
                  }));
                }}
                placeholder="عنوان البطاقة"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
              />
              <input
                type="text"
                value={card.subtitle}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    photoCards: p.photoCards.map((c, i) =>
                      i === idx ? { ...c, subtitle: val } : c
                    ),
                  }));
                }}
                placeholder="النص الفرعي"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <select
                value={card.href}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    photoCards: p.photoCards.map((c, i) =>
                      i === idx ? { ...c, href: val } : c
                    ),
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1B5DA6]"
              >
                {PAGE_ROUTES.map((r) => (
                  <option key={r.value} value={r.value}>
                    ينقل إلى: {r.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-600 pt-1">
                <input
                  type="checkbox"
                  checked={card.requiresAuth}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    patchContent((p) => ({
                      ...p,
                      photoCards: p.photoCards.map((c, i) =>
                        i === idx ? { ...c, requiresAuth: checked } : c
                      ),
                    }));
                  }}
                  className="h-3.5 w-3.5 accent-[#1B5DA6]"
                />
                <span>إظهار أيقونة القفل للزوار (يتطلب تسجيل دخول)</span>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Radial Services Hub Editor */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
        <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
          4. مركز الخدمات التفاعلي (الدائرة الوسطى والروابط في الصفحة الرئيسية)
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              الشارة العلوية للقسم
            </label>
            <input
              type="text"
              value={draftContent.servicesSectionBadge || ""}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  servicesSectionBadge: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              عنوان القسم الرئيسي
            </label>
            <input
              type="text"
              value={draftContent.servicesSectionTitle || ""}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  servicesSectionTitle: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              نص الرابط الجانبي
            </label>
            <input
              type="text"
              value={draftContent.servicesSectionLinkLabel || ""}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  servicesSectionLinkLabel: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              وجهة الرابط الجانبي
            </label>
            <select
              value={draftContent.servicesSectionLinkHref || "/packages"}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  servicesSectionLinkHref: val,
                }));
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B5DA6]"
            >
              {PAGE_ROUTES.map((r) => (
                <option key={r.value} value={r.value}>
                  ينتقل إلى: {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {servicePillars.map((pillar, idx) => (
            <div
              key={pillar.id}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#1B5DA6]">
                  الخدمة رقم {idx + 1} (داخل مركز الخدمات)
                </span>
                <label className="cursor-pointer rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[10px] font-bold text-[#111827] hover:border-[#1B5DA6]">
                  تغيير الصورة
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadImage(f, (url) =>
                          patchContent((p) => ({
                            ...p,
                            servicePillars: (p.servicePillars ?? []).map(
                              (sp, i) => (i === idx ? { ...sp, image: url } : sp)
                            ),
                          }))
                        );
                      }
                    }}
                  />
                </label>
              </div>
              <img
                src={pillar.image}
                alt={pillar.label}
                className="h-24 w-full rounded-xl object-cover border border-slate-200"
              />
              <input
                type="text"
                value={pillar.label}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    servicePillars: (p.servicePillars ?? []).map((sp, i) =>
                      i === idx ? { ...sp, label: val } : sp
                    ),
                  }));
                }}
                placeholder="عنوان الخدمة"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
              />
              <textarea
                rows={2}
                value={pillar.text}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    servicePillars: (p.servicePillars ?? []).map((sp, i) =>
                      i === idx ? { ...sp, text: val } : sp
                    ),
                  }));
                }}
                placeholder="وصف الخدمة"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={pillar.cta}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      servicePillars: (p.servicePillars ?? []).map((sp, i) =>
                        i === idx ? { ...sp, cta: val } : sp
                      ),
                    }));
                  }}
                  placeholder="نص الزر"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                />
                <select
                  value={pillar.href}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      servicePillars: (p.servicePillars ?? []).map((sp, i) =>
                        i === idx ? { ...sp, href: val } : sp
                      ),
                    }));
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1B5DA6]"
                >
                  {PAGE_ROUTES.map((r) => (
                    <option key={r.value} value={r.value}>
                      ينقل إلى: {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Bottom CTA Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
          5. القسم السفلي في الصفحة الرئيسية (صورة الخلفية والنصوص والأزرار)
        </h3>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <img
            src={draftContent.ctaBackgroundImage || "/hero-3.webp"}
            alt="خلفية القسم السفلي"
            className="h-16 w-28 rounded-lg border border-slate-200 object-cover"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#1B5DA6]">
            <Upload className="h-3.5 w-3.5 text-[#1B5DA6]" />
            <span>تغيير صورة خلفية القسم السفلي</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  handleUploadImage(f, (url) =>
                    patchContent((p) => ({
                      ...p,
                      ctaBackgroundImage: url,
                    }))
                  );
                }
              }}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">
            العنوان الرئيسي للقسم السفلي
          </label>
          <input
            type="text"
            value={draftContent.ctaHeadline}
            onChange={(e) => {
              const val = e.target.value;
              patchContent((p) => ({ ...p, ctaHeadline: val }));
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">
            النص التوضيحي أسفل العنوان
          </label>
          <textarea
            rows={2}
            value={draftContent.ctaSubtitle}
            onChange={(e) => {
              const val = e.target.value;
              patchContent((p) => ({ ...p, ctaSubtitle: val }));
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <label className="block text-[11px] font-bold text-[#E85D2A]">
              الزر البرتقالي الرئيسي
            </label>
            <input
              type="text"
              value={draftContent.ctaPrimaryLabel}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  ctaPrimaryLabel: val,
                }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
            />
            <select
              value={draftContent.ctaPrimaryHref}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  ctaPrimaryHref: val,
                }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              {PAGE_ROUTES.map((r) => (
                <option key={r.value} value={r.value}>
                  ينتقل إلى: {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <label className="block text-[11px] font-bold text-[#1B5DA6]">
              الزر الثانوي
            </label>
            <input
              type="text"
              value={draftContent.ctaSecondaryLabel}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  ctaSecondaryLabel: val,
                }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
            />
            <select
              value={draftContent.ctaSecondaryHref}
              onChange={(e) => {
                const val = e.target.value;
                patchContent((p) => ({
                  ...p,
                  ctaSecondaryHref: val,
                }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              {PAGE_ROUTES.map((r) => (
                <option key={r.value} value={r.value}>
                  ينتقل إلى: {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 6. Safety Guidelines Editor */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            6. ضوابط السلامة والاعتماد (تظهر في صفحة الاشتراك)
          </h3>
          <button
            type="button"
            onClick={() =>
              patchContent((p) => ({
                ...p,
                safetyGuidelines: [...p.safetyGuidelines, "بند سلامة جديد"],
              }))
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#1B5DA6] px-3 py-1 text-[11px] font-bold text-[#1B5DA6]"
          >
            <Plus className="h-3 w-3" />
            <span>إضافة بند</span>
          </button>
        </div>

        <div className="space-y-2">
          {draftContent.safetyGuidelines.map((rule, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={rule}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    safetyGuidelines: p.safetyGuidelines.map((r, i) =>
                      i === idx ? val : r
                    ),
                  }));
                }}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  patchContent((p) => ({
                    ...p,
                    safetyGuidelines: p.safetyGuidelines.filter((_, i) => i !== idx),
                  }))
                }
                className="rounded-xl border border-red-200 p-2 text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 7. FAQ Items Editor */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            7. إدارة الأسئلة الشائعة (/faq)
          </h3>
          <button
            type="button"
            onClick={() =>
              patchContent((p) => ({
                ...p,
                faqItems: [
                  ...p.faqItems,
                  {
                    id: `faq-${Date.now()}`,
                    q: "سؤال جديد؟",
                    a: "الإجابة التفصيلية هنا.",
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#1B5DA6] px-3 py-1.5 text-[11px] font-bold text-white"
          >
            <Plus className="h-3 w-3" />
            <span>إضافة سؤال</span>
          </button>
        </div>

        <div className="space-y-3">
          {draftContent.faqItems.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.q}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchContent((p) => ({
                      ...p,
                      faqItems: p.faqItems.map((f, i) =>
                        i === idx ? { ...f, q: val } : f
                      ),
                    }));
                  }}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchContent((p) => ({
                      ...p,
                      faqItems: p.faqItems.filter((_, i) => i !== idx),
                    }))
                  }
                  className="rounded-xl border border-red-200 bg-white p-2 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={item.a}
                onChange={(e) => {
                  const val = e.target.value;
                  patchContent((p) => ({
                    ...p,
                    faqItems: p.faqItems.map((f, i) =>
                      i === idx ? { ...f, a: val } : f
                    ),
                  }));
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
