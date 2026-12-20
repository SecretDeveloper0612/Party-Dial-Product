'use client';

import React, { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import {
  ChevronLeft,
  ChevronRight,
  Phone,
  FileText,
  ArrowRight,
  PartyPopper,
} from 'lucide-react';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

import 'swiper/css';

interface PlanningSlide {
  id: string;
  badge: string;
  title: string;
  tagline: string;
  highlights: string;
  formHref: string;
  image: string;
  alt: string;
  accentGradient: string;
}

const PLANNING_SLIDES: PlanningSlide[] = [
  {
    id: 'plan-wedding',
    badge: 'Weddings • Zero Brokerage',
    title: 'Plan a Wedding With Us',
    tagline:
      'Discover grand marriage gardens, royal banquet halls, destination resorts, catering & decor tailored to your guest count.',
    highlights: 'Banquet Halls • Marriage Gardens • Resorts',
    formHref: '/event-inquiry?category=wedding-venues',
    image: STOCK_PHOTOS.weddingCeremony,
    alt: 'Grand Indian wedding venue setup',
    accentGradient: 'from-[#220d1c] via-[#1a0f26] to-[#110e1c]',
  },
  {
    id: 'plan-birthday',
    badge: 'Birthdays & Milestones',
    title: 'Plan a Birthday With Us',
    tagline:
      'Celebrate kids birthdays, 1st birthdays, sweet 16s & milestone nights at rooftop lounges, farmhouses, cafes & party halls.',
    highlights: 'Rooftops • Party Halls • Poolside Farmhouses',
    formHref: '/event-inquiry?category=birthday-party-venues',
    image: STOCK_PHOTOS.birthdayBalloons,
    alt: 'Birthday party celebration venue with balloons and lights',
    accentGradient: 'from-[#1a1026] via-[#1c0f24] to-[#110e1c]',
  },
  {
    id: 'plan-corporate',
    badge: 'Corporate Events & Offsites',
    title: 'Plan a Corporate Event With Us',
    tagline:
      'Book conference halls, product launch spaces, award nights & hillside team offsites with custom per-plate and hall packages.',
    highlights: 'Conference Halls • Luxury Resorts • Offsites',
    formHref: '/event-inquiry?category=corporate-event-venues',
    image: STOCK_PHOTOS.corporateHall,
    alt: 'Corporate conference and event hall',
    accentGradient: 'from-[#0f172a] via-[#16132b] to-[#120e1c]',
  },
  {
    id: 'plan-sangeet',
    badge: 'Engagement • Sangeet • Reception',
    title: 'Plan Your Pre-Wedding Functions With Us',
    tagline:
      'Compare curated venues for Roka, Ring Ceremony, Haldi, Mehendi, Sangeet nights & grand receptions with direct venue rates.',
    highlights: 'Ring Ceremony • Sangeet • Reception Lawns',
    formHref: '/event-inquiry?category=Engagement%20Ceremony',
    image: STOCK_PHOTOS.engagementFlorals,
    alt: 'Floral stage and pre-wedding celebration decor',
    accentGradient: 'from-[#200d24] via-[#190e26] to-[#110e1c]',
  },
  {
    id: 'plan-anniversary',
    badge: 'Anniversaries & Private Galas',
    title: 'Plan an Anniversary or Family Gala With Us',
    tagline:
      'Host intimate silver jubilees, baby showers, housewarmings & private family celebrations with zero hidden fees.',
    highlights: 'Private Dining • Boutique Villas • Lawns',
    formHref: '/event-inquiry?category=Anniversary%20Celebration',
    image: STOCK_PHOTOS.celebrationToast,
    alt: 'Celebration dinner and gala toast',
    accentGradient: 'from-[#190f24] via-[#1e1022] to-[#110e1c]',
  },
];

export default function EventPlanningCarousel() {
  const swiperRef = useRef<SwiperType | null>(null);
  const isMountedRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return (
    <section
      aria-label="Plan Weddings, Birthdays and Grand Events With PartyDial"
      className="w-full py-6 sm:py-8 bg-white overflow-hidden relative"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            Plan Your Big Event <span className="pd-gradient-text">With Us</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Talk directly with our event team or fill our quick one-page inquiry form for free venue quotes.
          </p>
        </div>
      </div>

      <div className="relative w-full">
        <Swiper
          modules={[Autoplay]}
          slidesPerView="auto"
          centeredSlides
          loop
          spaceBetween={12}
          breakpoints={{
            640: { spaceBetween: 16 },
            1024: { spaceBetween: 20 },
          }}
          speed={600}
          autoplay={{
            delay: 5000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            if (isMountedRef.current) {
              setActiveIndex(swiper.realIndex);
            }
          }}
          className="w-full"
        >
          {PLANNING_SLIDES.map((slide) => (
            <SwiperSlide
              key={slide.id}
              className="!w-[88vw] sm:!w-[80vw] md:!w-[70vw] lg:!w-[64vw] max-w-[940px]"
            >
              <div
                className={`group relative flex flex-col sm:flex-row w-full sm:h-[236px] md:h-[256px] rounded-2xl overflow-hidden bg-gradient-to-br ${slide.accentGradient} border border-rose-400/20 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.32)]`}
              >
                {/* Mobile top photo showcase */}
                <div
                  aria-hidden="true"
                  className="sm:hidden relative w-full h-[120px] shrink-0 overflow-hidden"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Mobile badge */}
                <span className="sm:hidden absolute top-2.5 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-medium text-rose-200">
                  <PartyPopper size={10} aria-hidden="true" />
                  <span>{slide.badge}</span>
                </span>

                {/* Subtle theme glow */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(244,63,94,0.22),transparent_52%),radial-gradient(circle_at_55%_85%,rgba(124,58,237,0.2),transparent_55%)] pointer-events-none"
                />

                {/* Left Editorial Info Column */}
                <div
                  className="relative z-10 flex-1 sm:max-w-[62%] px-4 pb-4 pt-1 sm:px-7 md:px-8 sm:py-5 flex flex-col justify-between min-w-0"
                  style={{ fontFamily: 'Inter, sans-serif' }}
                >
                  <div className="hidden sm:flex flex-wrap items-center gap-2 text-[11px] font-medium">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#f43f5e]/25 to-[#7c3aed]/25 border border-rose-300/30 text-rose-200">
                      <PartyPopper size={11} aria-hidden="true" />
                      <span>{slide.badge}</span>
                    </span>
                    <span className="text-slate-300 truncate">{slide.highlights}</span>
                  </div>

                  <div className="sm:my-auto sm:py-1">
                    <h3
                      className="text-[16px] sm:text-[22px] md:text-[26px] font-semibold tracking-tight text-white leading-[1.24]"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      {slide.title}
                    </h3>
                    <p className="mt-1 text-xs sm:text-[13px] text-slate-300/95 line-clamp-2 font-normal leading-relaxed">
                      {slide.tagline}
                    </p>
                  </div>

                  {/* Call Button + One-Page Inquiry Form Link */}
                  <div className="mt-3 sm:mt-0 flex flex-wrap items-center gap-2.5">
                    <a
                      href="tel:+918679933302"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 rounded-full bg-white text-slate-950 text-[11px] sm:text-xs font-semibold shadow-sm hover:bg-rose-50 transition-colors"
                    >
                      <Phone size={13} className="text-[#e11d48] shrink-0" aria-hidden="true" />
                      <span>Call Now</span>
                    </a>

                    <Link
                      href={slide.formHref}
                      prefetch={false}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 rounded-full bg-gradient-to-r from-[#f43f5e] to-[#7c3aed] text-white text-[11px] sm:text-xs font-semibold shadow-sm hover:brightness-110 transition-all"
                    >
                      <FileText size={13} aria-hidden="true" />
                      <span>Fill Inquiry Form</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Right Photo Showcase (Feathered alpha mask for seamless blend) */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-y-0 right-0 w-[56%] overflow-hidden pointer-events-none"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 26%, black 62%)',
                    maskImage:
                      'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 26%, black 62%)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={slide.alt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Left & Right Navigation Arrows */}
        <button
          type="button"
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Previous event planning slide"
          className="hidden sm:flex absolute left-2 md:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-lg bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs items-center justify-center transition-colors shadow-lg cursor-pointer"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Next event planning slide"
          className="hidden sm:flex absolute right-2 md:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-lg bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs items-center justify-center transition-colors shadow-lg cursor-pointer"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>

        {/* Bottom Center Pagination Dots */}
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {PLANNING_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`plan-dot-${slide.id}`}
                type="button"
                onClick={() => swiperRef.current?.slideToLoop(idx)}
                aria-label={`View slide ${idx + 1}: ${slide.title}`}
                aria-current={isActive ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive ? 'w-5 bg-[#e11d48]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
