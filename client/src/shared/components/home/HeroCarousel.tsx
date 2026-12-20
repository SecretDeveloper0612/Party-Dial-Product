'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import { ChevronLeft, ChevronRight, ArrowRight, ShieldCheck } from 'lucide-react';

import 'swiper/css';
import 'swiper/css/navigation';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

export interface HeroSlideData {
  id: string;
  tag: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  secondaryText: string;
  secondaryHref: string;
  image: string;
  alt: string;
}

const HERO_SLIDES: HeroSlideData[] = [
  {
    id: 'slide-1',
    tag: 'Verified Venues • Zero Brokerage',
    headline: 'Find & Book Verified Venues',
    description: 'Compare banquet halls, resorts, lawns & rooftops with direct quotes.',
    ctaText: 'Explore Venues',
    ctaHref: '/venues',
    secondaryText: 'Free Quotes',
    secondaryHref: '/event-inquiry',
    image: STOCK_PHOTOS.palaceHotel,
    alt: 'Luxury hotel and banquet venue',
  },
  {
    id: 'slide-2',
    tag: 'Instant QR Passes',
    headline: 'Host Parties & Sell Passes',
    description: 'Launch live parties in minutes with custom tickets & bank payouts.',
    ctaText: 'Host a Party',
    ctaHref: '/host-party',
    secondaryText: 'Live Parties',
    secondaryHref: '/parties',
    image: STOCK_PHOTOS.cocktailLounge,
    alt: 'Warm celebration lounge and hosted party atmosphere',
  },
  {
    id: 'slide-3',
    tag: 'Verified Hosts',
    headline: 'Discover Live Parties Near You',
    description: 'Book verified passes for DJ nights, mixers & curated house parties.',
    ctaText: 'Browse Parties',
    ctaHref: '/parties',
    secondaryText: 'My Tickets',
    secondaryHref: '/my-tickets',
    image: STOCK_PHOTOS.celebrationToast,
    alt: 'Guests toasting at a live celebration',
  },
  {
    id: 'slide-4',
    tag: 'Weddings • Birthdays • Corporate',
    headline: 'Grand Spaces for Every Event',
    description: 'Wedding lawns, birthday lounges & corporate venues matched to your budget.',
    ctaText: 'Wedding Venues',
    ctaHref: '/venues/uttarakhand/wedding-venues',
    secondaryText: 'Plan With Us',
    secondaryHref: '/event-inquiry',
    image: STOCK_PHOTOS.royalBallroom,
    alt: 'Grand royal ballroom decorated for weddings and events',
  },
];

export default function HeroCarousel() {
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
      aria-label="Featured Venues"
      className="w-full bg-white px-3.5 pt-3 pb-3 sm:p-0 sm:pb-6"
    >
      <div className="relative w-full overflow-hidden bg-slate-950 rounded-2xl sm:rounded-none shadow-sm sm:shadow-none">
        <Swiper
          modules={[Autoplay, Navigation]}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            if (!isMountedRef.current) return;
            setActiveIndex(swiper.realIndex);
          }}
          autoplay={{
            delay: 5500,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          loop
          speed={650}
          className="w-full h-[185px] sm:h-[270px] md:h-[300px] lg:h-[330px]"
        >
          {HERO_SLIDES.map((slide, idx) => (
            <SwiperSlide key={slide.id} className="relative w-full h-full">
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={idx === 0}
                sizes="100vw"
                className="object-cover"
              />
              {/* Smooth gradient overlay for clean readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/20 sm:bg-gradient-to-r sm:from-slate-950/90 sm:via-slate-950/55 sm:to-transparent" />

              {/* Clean text container */}
              <div className="relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex flex-col justify-end sm:justify-center pb-5 sm:pb-8">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-medium text-rose-300 tracking-wide uppercase mb-1 sm:mb-2">
                    <ShieldCheck size={12} className="text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{slide.tag}</span>
                  </div>

                  {idx === 0 ? (
                    <h1
                      className="text-[19px] sm:text-3xl lg:text-[38px] font-semibold text-white leading-[1.18] tracking-tight mb-1 sm:mb-2"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      {slide.headline}
                    </h1>
                  ) : (
                    <h2
                      className="text-[19px] sm:text-3xl lg:text-[38px] font-semibold text-white leading-[1.18] tracking-tight mb-1 sm:mb-2"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      {slide.headline}
                    </h2>
                  )}

                  <p className="text-[11px] sm:text-sm text-slate-200/90 font-normal leading-snug mb-3 sm:mb-4 max-w-md line-clamp-1 sm:line-clamp-2">
                    {slide.description}
                  </p>

                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <Link
                      href={slide.ctaHref}
                      prefetch={false}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[34px] sm:min-h-[42px] bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold px-4 sm:px-5 py-1.5 sm:py-2 rounded-full shadow-md shadow-rose-950/30 transition-all active:scale-[0.98]"
                    >
                      <span>{slide.ctaText}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                    <Link
                      href={slide.secondaryHref}
                      prefetch={false}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-white/90 hover:text-white underline underline-offset-4 decoration-white/40 transition-colors sm:no-underline sm:px-4 sm:py-2 sm:min-h-[42px] sm:rounded-full sm:bg-white/15 sm:hover:bg-white/25 sm:backdrop-blur-md sm:border sm:border-white/25"
                    >
                      {slide.secondaryText}
                    </Link>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>

        {/* Desktop Overlaid Bottom Control Strip */}
        <div className="hidden sm:block absolute bottom-4 inset-x-0 z-20 pointer-events-none">
          <div className="max-w-7xl mx-auto px-8 lg:px-12 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => swiperRef.current?.slideToLoop(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    aria-current={isActive ? 'true' : undefined}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-7 bg-[#e11d48]'
                        : 'w-2 bg-white/55 hover:bg-white'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => swiperRef.current?.slidePrev()}
                aria-label="Previous slide"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => swiperRef.current?.slideNext()}
                aria-label="Next slide"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md border border-white/25 flex items-center justify-center transition-all"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Dots Outside Card for Clean Visual Hierarchy */}
      <div className="flex sm:hidden items-center justify-center gap-1.5 mt-2.5">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={`mob-${slide.id}`}
              type="button"
              onClick={() => swiperRef.current?.slideToLoop(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={isActive ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                isActive ? 'w-5 bg-[#e11d48]' : 'w-1.5 bg-slate-300'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
}
