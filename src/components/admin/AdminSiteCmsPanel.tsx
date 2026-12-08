"use client";

import React, { useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { compressImageFile } from "@/lib/imageCompression";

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
  const { siteContent, updateSiteContent, settings, updateSettings } =
    useSchoolBus();
  const [savedToast, setSavedToast] = useState("");
  const [errorToast, setErrorToast] = useState("");

  const notifySaved = (msg = "تم حفظ التعديلات وتطبيقها على الموقع فوراً.") => {
    setErrorToast("");
    setSavedToast(msg);
    setTimeout(() => setSavedToast(""), 2800);
  };

  const handleUploadImage = async (
    file: File,
    onUrl: (dataUrl: string) => void
  ) => {
    setErrorToast("");
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1000,
        quality: 0.7,
        maxBytes: 200 * 1024,
      });
      onUrl(compressed.dataUrl);
      const kb = Math.max(1, Math.round(compressed.compressedBytes / 1024));
      notifySaved(`تم ضغط الصورة (${kb} KB) وتحديثها على الموقع.`);
    } catch (err) {
      setErrorToast(
        err instanceof Error ? err.message : "تعذر ضغط الصورة المرفوعة."
      );
    }
  };

  const servicePillars = siteContent.servicePillars ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#111827]">
            مركز التحكم الشامل في الصفحة الرئيسية والموقع
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            تعديل كامل الصور، النصوص، الأزرار، ووجهات الانتقال لكل قسم في الصفحة الرئيسية وباقي الصفحات فورياً.
          </p>
        </div>
        {savedToast && (
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
            {savedToast}
          </span>
        )}
        {errorToast && (
          <span className="rounded-full bg-red-50 border border-red-200 px-3.5 py-1.5 text-xs font-bold text-red-700">
            {errorToast}
          </span>
        )}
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
              value={settings.schoolName}
              onChange={(e) => {
                updateSettings((p) => ({ ...p, schoolName: e.target.value }));
                notifySaved();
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
              value={siteContent.headerPortalBtnText}
              onChange={(e) => {
                updateSiteContent((p) => ({
                  ...p,
                  headerPortalBtnText: e.target.value,
                }));
                notifySaved();
              }}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1B5DA6] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              وجهة زر السهم البرتقالي في الهيدر
            </label>
            <select
              value={siteContent.headerActionHref || "/subscribe"}
              onChange={(e) => {
                updateSiteContent((p) => ({
                  ...p,
                  headerActionHref: e.target.value,
                }));
                notifySaved();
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
              value={settings.fleetSupervisorPhone}
              onChange={(e) => {
                const val = e.target.value;
                updateSettings((p) => ({
                  ...p,
                  fleetSupervisorPhone: val,
                  whatsappNumber: val.replace(/\D/g, ""),
                }));
                notifySaved();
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
              value={settings.accountingPhone}
              onChange={(e) => {
                updateSettings((p) => ({
                  ...p,
                  accountingPhone: e.target.value,
                }));
                notifySaved();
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
              value={settings.social.x}
              onChange={(e) =>
                updateSettings((p) => ({
                  ...p,
                  social: { ...p.social, x: e.target.value },
                }))
              }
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
              value={settings.social.instagram}
              onChange={(e) =>
                updateSettings((p) => ({
                  ...p,
                  social: { ...p.social, instagram: e.target.value },
                }))
              }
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
              value={settings.social.snapchat}
              onChange={(e) =>
                updateSettings((p) => ({
                  ...p,
                  social: { ...p.social, snapchat: e.target.value },
                }))
              }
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
              value={settings.social.tiktok}
              onChange={(e) =>
                updateSettings((p) => ({
                  ...p,
                  social: { ...p.social, tiktok: e.target.value },
                }))
              }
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
                updateSiteContent((p) => ({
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
            {siteContent.navLinks.map((nav, idx) => (
              <div
                key={nav.id}
                className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={nav.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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
                  disabled={siteContent.navLinks.length <= 1}
                  onClick={() =>
                    updateSiteContent((p) => ({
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
              updateSiteContent((p) => ({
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
              value={siteContent.heroTitleLine1}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  heroTitleLine1: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              السطر الثاني للعنوان (الأزرق)
            </label>
            <input
              type="text"
              value={siteContent.heroTitleLine2}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  heroTitleLine2: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              نص شارة الثقة أعلى الهيرو
            </label>
            <input
              type="text"
              value={siteContent.heroTrustLabel}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  heroTrustLabel: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              تقييم النجوم النصي
            </label>
            <input
              type="text"
              value={siteContent.heroTrustStars}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  heroTrustStars: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              الصفحة التي ينتقل إليها زر السهم داخل صورة الهيرو
            </label>
            <select
              value={siteContent.heroCutoutHref || "/subscribe"}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  heroCutoutHref: e.target.value,
                }))
              }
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
          {siteContent.heroSlides.map((slide, idx) => (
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
                            updateSiteContent((p) => ({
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
                  {siteContent.heroSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSiteContent((p) => ({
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
                      updateSiteContent((p) => ({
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
                      updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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

      {/* 3. Photo Cards Section (Header, Cards Add/Delete/Edit/Route/Auth) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            3. البطاقات المائلة والصور والأزرار في الصفحة الرئيسية
          </h3>
          <button
            type="button"
            onClick={() =>
              updateSiteContent((p) => ({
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
              value={siteContent.cardsSectionBadge}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  cardsSectionBadge: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              العنوان الرئيسي لقسم البطاقات
            </label>
            <input
              type="text"
              value={siteContent.cardsSectionTitle}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  cardsSectionTitle: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {siteContent.photoCards.map((card, idx) => (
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
                            updateSiteContent((p) => ({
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
                  {siteContent.photoCards.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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

      {/* 4. Radial Services Hub Editor (Every Pillar Image, Text, CTA & Target Page) */}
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
              value={siteContent.servicesSectionBadge || ""}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  servicesSectionBadge: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              عنوان القسم الرئيسي
            </label>
            <input
              type="text"
              value={siteContent.servicesSectionTitle || ""}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  servicesSectionTitle: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              نص الرابط الجانبي
            </label>
            <input
              type="text"
              value={siteContent.servicesSectionLinkLabel || ""}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  servicesSectionLinkLabel: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              وجهة الرابط الجانبي
            </label>
            <select
              value={siteContent.servicesSectionLinkHref || "/packages"}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  servicesSectionLinkHref: e.target.value,
                }))
              }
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
                          updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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

      {/* 5. Bottom CTA Section (Background Image, Headline, Subtitle, Both Buttons & Routes) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <h3 className="border-b border-slate-200 pb-3 text-sm font-bold text-[#111827]">
          5. القسم السفلي في الصفحة الرئيسية (صورة الخلفية والنصوص والأزرار)
        </h3>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <img
            src={siteContent.ctaBackgroundImage || "/hero-3.webp"}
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
                    updateSiteContent((p) => ({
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
            value={siteContent.ctaHeadline}
            onChange={(e) =>
              updateSiteContent((p) => ({ ...p, ctaHeadline: e.target.value }))
            }
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">
            النص التوضيحي أسفل العنوان
          </label>
          <textarea
            rows={2}
            value={siteContent.ctaSubtitle}
            onChange={(e) =>
              updateSiteContent((p) => ({ ...p, ctaSubtitle: e.target.value }))
            }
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
              value={siteContent.ctaPrimaryLabel}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  ctaPrimaryLabel: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
            />
            <select
              value={siteContent.ctaPrimaryHref}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  ctaPrimaryHref: e.target.value,
                }))
              }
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
              value={siteContent.ctaSecondaryLabel}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  ctaSecondaryLabel: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
            />
            <select
              value={siteContent.ctaSecondaryHref}
              onChange={(e) =>
                updateSiteContent((p) => ({
                  ...p,
                  ctaSecondaryHref: e.target.value,
                }))
              }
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

      {/* 6. Safety Guidelines Editor (/subscribe) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            6. ضوابط السلامة والاعتماد (تظهر في صفحة الاشتراك)
          </h3>
          <button
            type="button"
            onClick={() =>
              updateSiteContent((p) => ({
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
          {siteContent.safetyGuidelines.map((rule, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={rule}
                onChange={(e) => {
                  const val = e.target.value;
                  updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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

      {/* 7. FAQ Items Editor (/faq) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-sm font-bold text-[#111827]">
            7. إدارة الأسئلة الشائعة (/faq)
          </h3>
          <button
            type="button"
            onClick={() =>
              updateSiteContent((p) => ({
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
          {siteContent.faqItems.map((item, idx) => (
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
                    updateSiteContent((p) => ({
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
                    updateSiteContent((p) => ({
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
                  updateSiteContent((p) => ({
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
