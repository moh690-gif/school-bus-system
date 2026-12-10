"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import { useSchoolBus } from "@/context/SchoolBusContext";
import { INITIAL_SITE_CONTENT } from "@/data/seedData";

const CARD_TILT_CLASSES = [
  "lg:-rotate-3",
  "lg:rotate-2 lg:translate-y-3",
  "lg:-rotate-2",
  "lg:rotate-3 lg:translate-y-3",
];

const CARD_BADGE_CLASSES = [
  "bg-white text-[#111827]",
  "bg-[#E85D2A] text-white",
  "bg-white text-[#111827]",
  "bg-[#1B5DA6] text-white",
];

export default function HomePage() {
  const { buses, packages, parentAuth, siteContent } = useSchoolBus();

  const resolvedContent = useMemo(
    () => ({
      ...INITIAL_SITE_CONTENT,
      ...(siteContent ?? {}),
    }),
    [siteContent]
  );

  const slides = useMemo(() => {
    const incoming = resolvedContent.heroSlides;
    return Array.isArray(incoming) && incoming.length > 0
      ? incoming
      : INITIAL_SITE_CONTENT.heroSlides;
  }, [resolvedContent.heroSlides]);

  const photoCards = useMemo(() => {
    const incoming = Array.isArray(resolvedContent.photoCards)
      ? resolvedContent.photoCards
      : [];
    const merged = [...incoming];
    for (const fallbackCard of INITIAL_SITE_CONTENT.photoCards) {
      if (merged.length >= 4) break;
      if (!merged.some((item) => item.id === fallbackCard.id)) {
        merged.push(fallbackCard);
      }
    }
    return merged.slice(0, 4);
  }, [resolvedContent.photoCards]);

  const servicePillars = useMemo(() => {
    const incoming = Array.isArray(resolvedContent.servicePillars)
      ? resolvedContent.servicePillars
      : [];
    const merged = [...incoming];
    for (const fallbackPillar of INITIAL_SITE_CONTENT.servicePillars) {
      if (merged.length >= 4) break;
      if (!merged.some((item) => item.id === fallbackPillar.id)) {
        merged.push(fallbackPillar);
      }
    }
    return merged.slice(0, 4);
  }, [resolvedContent.servicePillars]);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [cardsPaused, setCardsPaused] = useState(false);
  const [activePillarId, setActivePillarId] = useState<string>(
    servicePillars[0]?.id ?? "pillar-map"
  );

  useEffect(() => {
    if (activeSlideIndex >= slides.length) setActiveSlideIndex(0);
  }, [slides.length, activeSlideIndex]);

  useEffect(() => {
    if (activeCardIndex >= photoCards.length) setActiveCardIndex(0);
  }, [photoCards.length, activeCardIndex]);

  useEffect(() => {
    if (
      servicePillars.length > 0 &&
      !servicePillars.some((p) => p.id === activePillarId)
    ) {
      setActivePillarId(servicePillars[0].id);
    }
  }, [servicePillars, activePillarId]);

  useEffect(() => {
    if (heroPaused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroPaused, slides.length]);

  useEffect(() => {
    if (cardsPaused || photoCards.length <= 1) return;
    const timer = setInterval(() => {
      setActiveCardIndex((prev) => (prev + 1) % photoCards.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [cardsPaused, photoCards.length]);

  const currentSlide = slides[activeSlideIndex] ?? slides[0];
  const currentCard = photoCards[activeCardIndex] ?? photoCards[0];
  const currentPillar =
    servicePillars.find((p) => p.id === activePillarId) ?? servicePillars[0];
  const isParentLoggedIn = Boolean(parentAuth?.parentId);

  const minMonthly = packages.length
    ? Math.min(...packages.map((p) => p.monthlyPrice))
    : 320;

  const leftPillars = servicePillars.slice(0, 2);
  const rightPillars = servicePillars.slice(2, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 space-y-16 md:space-y-24">
      {/* ========================================================= */}
      {/* 1. ARCHITECTURAL CUTOUT HERO WITH AUTO-ROTATING PHOTOS    */}
      {/* ========================================================= */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-[#111827] sm:text-5xl lg:text-[3.5rem]">
              {resolvedContent.heroTitleLine1}
              <span className="block text-[#1B5DA6]">
                {resolvedContent.heroTitleLine2}
              </span>
            </h1>
          </motion.div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-right shadow-xs">
              <div className="text-xs font-bold text-[#E85D2A]">
                {resolvedContent.heroTrustStars}
              </div>
              <div className="text-xs font-semibold text-slate-700">
                {resolvedContent.heroTrustLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Curved Cutout Frame with Auto-Rotating Photography */}
        {currentSlide && (
          <div
            className="space-y-4"
            onMouseEnter={() => setHeroPaused(true)}
            onMouseLeave={() => setHeroPaused(false)}
          >
            <div className="relative overflow-hidden rounded-[30px] bg-[#E2E5EA] h-[290px] sm:h-[440px] lg:h-[480px]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentSlide.id}
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  initial={{ opacity: 0.25, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.45 }}
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>

              {/* Top-Left Cutout Badge */}
              <div className="cutout-top-left hidden sm:flex absolute top-0 left-0 items-center gap-2 rounded-br-[28px] bg-[#F4F5F7] px-6 py-3.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E85D2A]" />
                <span className="text-xs font-bold text-[#111827]">
                  {currentSlide.tag}
                </span>
              </div>

              {/* Bottom-Right Cutout Info Block (Desktop/Tablet) */}
              <div className="cutout-bottom-right hidden sm:block absolute bottom-0 right-0 w-80 rounded-tl-[28px] bg-[#F4F5F7] pt-5 pl-6 pr-2 pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-2xl font-extrabold text-[#111827]">
                      {currentSlide.title}
                    </h2>
                    <p className="text-xs font-semibold text-[#1B5DA6] tabular-nums">
                      تبدأ من {minMonthly} ر.س شهرياً
                      {buses.length > 0 ? ` • ${buses.length} مسارات نشطة` : ""}
                    </p>
                  </div>
                  <Link
                    href={resolvedContent.heroCutoutHref || "/subscribe"}
                    aria-label="الانتقال السريع"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E85D2A] text-white shadow-md transition-transform hover:scale-105 hover:bg-[#D14B1A]"
                  >
                    <ArrowUpLeft className="h-4 w-4" />
                  </Link>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {currentSlide.subtitle}
                </p>
              </div>

              {/* Bottom-Left Fleet Switcher Thumbnails (Desktop) */}
              <div className="hidden lg:flex absolute bottom-5 left-5 items-center gap-2 rounded-2xl bg-white/90 p-2 backdrop-blur-md shadow-lg">
                {slides.map((slide, idx) => {
                  const active = activeSlideIndex === idx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-right transition-colors ${
                        active
                          ? "bg-[#111827] text-white"
                          : "bg-transparent text-[#111827] hover:bg-slate-100"
                      }`}
                    >
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="h-9 w-12 rounded-lg object-cover"
                      />
                      <div>
                        <p className="text-[11px] font-bold">{slide.title}</p>
                        <p
                          className={`text-[10px] ${
                            active ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {slide.tag.split(" ").slice(0, 2).join(" ")}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Info & Thumbnail Bar Below Hero Image */}
            <div className="sm:hidden rounded-2xl bg-white p-4 border border-slate-200 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-[#1B5DA6]">
                    {currentSlide.tag}
                  </span>
                  <h2 className="text-lg font-extrabold text-[#111827]">
                    {currentSlide.title}
                  </h2>
                </div>
                <Link
                  href={resolvedContent.heroCutoutHref || "/subscribe"}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E85D2A] text-white"
                >
                  <ArrowUpLeft className="h-4 w-4" />
                </Link>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {currentSlide.subtitle}
              </p>
              <div className="flex items-center gap-2 pt-1">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`flex-1 rounded-xl border py-1.5 text-[11px] font-bold ${
                      activeSlideIndex === idx
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-slate-200 bg-[#F4F5F7] text-slate-700"
                    }`}
                  >
                    {slide.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 2. FANNED REAL-PHOTOGRAPHY CARDS (4 Cards on Desktop)     */}
      {/* ========================================================= */}
      {photoCards.length > 0 && currentCard && (
        <section className="space-y-8">
          <div className="flex flex-col items-center text-center space-y-2">
            <span className="inline-block rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-bold text-[#1B5DA6]">
              {resolvedContent.cardsSectionBadge}
            </span>
            <h2 className="text-2xl font-extrabold text-[#111827] sm:text-4xl">
              {resolvedContent.cardsSectionTitle}
            </h2>
          </div>

          {/* Desktop: 4 Fanned Tilted Cards */}
          <div className="hidden lg:grid lg:grid-cols-4 gap-5 pt-3">
            {photoCards.map((card, i) => {
              const tiltClass = CARD_TILT_CLASSES[i % CARD_TILT_CLASSES.length];
              const badgeBg = CARD_BADGE_CLASSES[i % CARD_BADGE_CLASSES.length];
              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: i * 0.06 }}
                  whileHover={{ y: -12, rotate: 0, scale: 1.03 }}
                  className={`group relative h-72 overflow-hidden rounded-[26px] shadow-md transition-shadow hover:z-20 hover:shadow-xl ${tiltClass}`}
                >
                  <Link href={card.href} className="block h-full w-full">
                    <img
                      src={card.image || "/hero-1.webp"}
                      alt={card.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <span
                      className={`absolute top-4 left-4 flex h-9 w-9 items-center justify-center rounded-full shadow transition-transform group-hover:scale-110 ${badgeBg}`}
                    >
                      {card.requiresAuth && !isParentLoggedIn ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpLeft className="h-4 w-4" />
                      )}
                    </span>
                    <div className="absolute bottom-5 right-5 left-5 text-white">
                      <h3 className="text-base font-bold">{card.title}</h3>
                      <p className="mt-1 text-xs text-slate-200">{card.subtitle}</p>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {/* Mobile & Tablet (< lg): Fanned Tilted Peeking Card Deck */}
          <div
            className="lg:hidden space-y-5"
            onTouchStart={() => setCardsPaused(true)}
            onTouchEnd={() => setCardsPaused(false)}
          >
            <div className="relative h-80 overflow-hidden py-4">
              {(() => {
                const prevIdx =
                  activeCardIndex === 0
                    ? photoCards.length - 1
                    : activeCardIndex - 1;
                const nextIdx = (activeCardIndex + 1) % photoCards.length;
                const prevCard = photoCards[prevIdx];
                const nextCard = photoCards[nextIdx];
                const badgeBg =
                  CARD_BADGE_CLASSES[activeCardIndex % CARD_BADGE_CLASSES.length];

                return (
                  <div className="relative mx-auto flex h-full max-w-sm items-center justify-center">
                    {photoCards.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveCardIndex(prevIdx)}
                          aria-label={prevCard.title}
                          className="absolute right-[-14%] z-10 h-60 w-[68%] overflow-hidden rounded-[24px] opacity-80 shadow-md transition-transform duration-300 rotate-[9deg] scale-90"
                        >
                          <img
                            src={prevCard.image || "/hero-1.webp"}
                            alt={prevCard.title}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/35" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveCardIndex(nextIdx)}
                          aria-label={nextCard.title}
                          className="absolute left-[-14%] z-10 h-60 w-[68%] overflow-hidden rounded-[24px] opacity-80 shadow-md transition-transform duration-300 -rotate-[9deg] scale-90"
                        >
                          <img
                            src={nextCard.image || "/hero-2.webp"}
                            alt={nextCard.title}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/35" />
                        </button>
                      </>
                    )}

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentCard.id}
                        initial={{ opacity: 0.4, scale: 0.92, rotate: 4 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          rotate: activeCardIndex % 2 === 0 ? -2.5 : 2.5,
                        }}
                        exit={{ opacity: 0.4, scale: 0.92, rotate: -4 }}
                        transition={{ type: "spring", stiffness: 280, damping: 24 }}
                        className="relative z-20 h-68 w-[76%] overflow-hidden rounded-[26px] shadow-2xl border-2 border-white/80"
                      >
                        <Link href={currentCard.href} className="block h-full w-full">
                          <img
                            src={currentCard.image || "/hero-1.webp"}
                            alt={currentCard.title}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                          <span
                            className={`absolute top-3.5 left-3.5 flex h-9 w-9 items-center justify-center rounded-full shadow ${badgeBg}`}
                          >
                            {currentCard.requiresAuth && !isParentLoggedIn ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpLeft className="h-4 w-4" />
                            )}
                          </span>
                          <div className="absolute bottom-4 right-4 left-4 text-white">
                            <h3 className="text-base font-bold">
                              {currentCard.title}
                            </h3>
                            <p className="mt-1 text-[11px] text-slate-200">
                              {currentCard.subtitle}
                            </p>
                          </div>
                        </Link>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() =>
                  setActiveCardIndex((prev) =>
                    prev === 0 ? photoCards.length - 1 : prev - 1
                  )
                }
                aria-label="البطاقة السابقة"
                className="rounded-full border border-slate-200 bg-white p-2 text-[#111827]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2">
                {photoCards.map((card, idx) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveCardIndex(idx)}
                    aria-label={card.title}
                    className={`h-2 rounded-full transition-all ${
                      activeCardIndex === idx
                        ? "w-7 bg-[#E85D2A]"
                        : "w-2 bg-slate-300"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveCardIndex((prev) => (prev + 1) % photoCards.length)
                }
                aria-label="البطاقة التالية"
                className="rounded-full border border-slate-200 bg-white p-2 text-[#111827]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 3. 4 TEXT PILLARS + CENTER CIRCULAR PHOTO HUB              */}
      {/* ========================================================= */}
      {currentPillar && (
        <section className="rounded-[30px] bg-white p-6 sm:p-12 border border-slate-200/80">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold text-[#1B5DA6]">
                {resolvedContent.servicesSectionBadge}
              </span>
              <h2 className="mt-1.5 text-2xl font-extrabold text-[#111827] sm:text-3xl">
                {resolvedContent.servicesSectionTitle}
              </h2>
            </div>
            <Link
              href={resolvedContent.servicesSectionLinkHref || "/packages"}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E85D2A] hover:underline"
            >
              <span>{resolvedContent.servicesSectionLinkLabel}</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Right/First 2 Text Boxes */}
            <div className="lg:col-span-3 space-y-5">
              {leftPillars.map((item) => {
                const active = activePillarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePillarId(item.id)}
                    className={`w-full rounded-2xl p-4 text-right transition-colors ${
                      active ? "bg-[#F4F5F7]" : "hover:bg-[#F4F5F7]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#111827]">
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            active ? "bg-[#E85D2A]" : "bg-slate-300"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.requiresAuth && !isParentLoggedIn && (
                        <Lock className="h-3 w-3 text-slate-400" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.text}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Center Circular Image */}
            <div className="lg:col-span-6 flex items-center justify-center py-4">
              <div className="relative flex h-64 w-64 sm:h-72 sm:w-72 items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-slate-200/80" />
                <div className="absolute inset-7 rounded-full border border-slate-200" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentPillar.id}
                    initial={{ opacity: 0.4, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.25 }}
                    className="relative h-44 w-44 overflow-hidden rounded-full border-4 border-white shadow-xl bg-[#F4F5F7]"
                  >
                    <img
                      src={currentPillar.image || "/door-sample.webp"}
                      alt={currentPillar.label}
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Left/Second 2 Text Boxes */}
            <div className="lg:col-span-3 space-y-5">
              {rightPillars.map((item) => {
                const active = activePillarId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePillarId(item.id)}
                    className={`w-full rounded-2xl p-4 text-right transition-colors ${
                      active ? "bg-[#F4F5F7]" : "hover:bg-[#F4F5F7]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#111827]">
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            active ? "bg-[#1B5DA6]" : "bg-slate-300"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.requiresAuth && !isParentLoggedIn && (
                        <Lock className="h-3 w-3 text-slate-400" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.text}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#F4F5F7] px-6 py-4 sm:flex-row">
            <div className="text-xs text-slate-700">
              <strong className="text-[#111827]">{currentPillar.label}:</strong>{" "}
              {currentPillar.text}
            </div>
            <Link
              href={currentPillar.href || "/parent"}
              className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#111827] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1B5DA6]"
            >
              {currentPillar.requiresAuth && !isParentLoggedIn && (
                <Lock className="h-3 w-3" />
              )}
              <span>
                {currentPillar.requiresAuth && isParentLoggedIn
                  ? "فتح بوابة ولي الأمر"
                  : currentPillar.cta}
              </span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* 4. DYNAMIC CMS PHOTO CTA SECTION                          */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden rounded-[30px] bg-[#111827] text-white">
        <img
          src={resolvedContent.ctaBackgroundImage || "/hero-3.webp"}
          alt={resolvedContent.ctaHeadline}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative z-10 flex flex-col items-center justify-center px-6 py-16 text-center space-y-5">
          <h2 className="max-w-2xl text-2xl font-extrabold leading-snug sm:text-4xl">
            {resolvedContent.ctaHeadline}
          </h2>
          <p className="max-w-lg text-xs leading-relaxed text-slate-200 sm:text-sm">
            {resolvedContent.ctaSubtitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={resolvedContent.ctaPrimaryHref || "/subscribe"}
              className="inline-flex items-center gap-3 rounded-full bg-[#E85D2A] pr-6 pl-2 py-2 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#D14B1A]"
            >
              <span>{resolvedContent.ctaPrimaryLabel}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111827]">
                <ArrowUpLeft className="h-4 w-4" />
              </span>
            </Link>
            <Link
              href={resolvedContent.ctaSecondaryHref || "/packages"}
              className="rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20"
            >
              {resolvedContent.ctaSecondaryLabel}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
