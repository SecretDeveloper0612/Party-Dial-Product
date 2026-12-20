'use client';

import React, { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import { ChevronLeft, ChevronRight, Calendar, MapPin, ArrowRight, Ticket, Plus } from 'lucide-react';
import { PartyEvent, getLowestPartyPrice } from '@/data/parties';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

import 'swiper/css';

interface PartyBannerCarouselProps {
  parties: PartyEvent[];
  filterKey?: string;
  activeCity?: string;
}

export default function PartyBannerCarousel({
  parties,
  filterKey = 'all',
  activeCity = '',
}: PartyBannerCarouselProps) {
  const swiperRef = useRef<SwiperType | null>(null);
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const bannerParties = React.useMemo(() => {
    if (!parties || parties.length === 0) return [];
    const featuredFirst = [
      ...parties.filter((p) => p.featured),
      ...parties.filter((p) => !p.featured),
    ];
    return featuredFirst.slice(0, 5);
  }, [parties]);

  const totalSlides = bannerParties.length + 1;
  const currentKey = `${filterKey}-${bannerParties.length}`;
  const [slideState, setSlideState] = useState({ key: currentKey, index: 0 });
  const activeIndex = slideState.key === currentKey ? slideState.index : 0;

  const cleanCity =
    activeCity && activeCity !== 'All Cities' && activeCity !== 'All Locations'
      ? activeCity
      : '';

  const slideMeta = [
    ...bannerParties.map((p) => ({ id: p.id, label: p.title })),
    {
      id: 'host-your-party-banner',
      label: cleanCity ? `Host a Party in ${cleanCity}` : 'Host Your Own Party',
    },
  ];

  return (
    <section
      aria-label="Featured Party Banners"
      className="w-full pt-3 sm:pt-4 pb-1 overflow-hidden relative"
    >
      <div className="relative w-full">
        <Swiper
          key={currentKey}
          modules={[Autoplay]}
          slidesPerView="auto"
          centeredSlides
          loop={totalSlides > 2}
          spaceBetween={12}
          breakpoints={{
            640: { spaceBetween: 16 },
            1024: { spaceBetween: 20 },
          }}
          speed={600}
          autoplay={
            totalSlides > 1
              ? {
                  delay: 4800,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true,
                }
              : false
          }
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            if (isMountedRef.current) {
              setSlideState({ key: currentKey, index: swiper.realIndex });
            }
          }}
          className="w-full"
        >
          {bannerParties.map((party) => {
            const lowestPrice = getLowestPartyPrice(party);
            const startTime = party.timeLabel.split('–')[0]?.trim() || party.timeLabel;
            const venueLabel = party.venueName || party.locality;

            return (
              <SwiperSlide
                key={party.id}
                className="!w-[88vw] sm:!w-[80vw] md:!w-[70vw] lg:!w-[64vw] max-w-[940px]"
              >
                <Link
                  href={`/parties/${party.slug}`}
                  className="group relative flex flex-col sm:flex-row w-full sm:h-[224px] md:h-[248px] rounded-2xl overflow-hidden bg-[#120e1c] border border-slate-200/20 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.32)]"
                >
                  {/* Mobile top photo showcase (smooth alpha fade into card bottom, zero seam) */}
                  <div
                    aria-hidden="true"
                    className="sm:hidden relative w-full h-[116px] shrink-0 overflow-hidden"
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                      maskImage:
                        'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={party.coverImage}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Mobile category pill floating cleanly on top-left */}
                  <span className="sm:hidden absolute top-2.5 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-medium text-rose-200">
                    <Ticket size={10} aria-hidden="true" />
                    <span>{party.category}</span>
                  </span>

                  {/* Subtle theme glow */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(244,63,94,0.18),transparent_48%),radial-gradient(circle_at_45%_90%,rgba(124,58,237,0.16),transparent_50%)] pointer-events-none"
                  />

                  {/* Left Editorial Info Column (Bottom area on mobile, Left column on sm+) */}
                  <div
                    className="relative z-10 flex-1 sm:max-w-[60%] px-4 pb-3.5 pt-1 sm:px-7 md:px-8 sm:py-5 flex flex-col justify-between min-w-0"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  >
                    {/* Top Row (sm+): Category + Date */}
                    <div className="hidden sm:flex flex-wrap items-center gap-2 text-[11px] font-medium">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-rose-200">
                        <Ticket size={11} aria-hidden="true" />
                        <span>{party.category}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Calendar size={11} className="text-amber-300 shrink-0" aria-hidden="true" />
                        <span>
                          {party.dateLabel} • {startTime}
                        </span>
                      </span>
                    </div>

                    {/* Title & Desktop Tagline */}
                    <div className="sm:my-auto sm:py-1">
                      <h2
                        className="text-[15px] sm:text-[21px] md:text-[25px] font-semibold tracking-tight text-white leading-[1.24] line-clamp-1 sm:line-clamp-2"
                        style={{ fontFamily: 'Poppins, sans-serif' }}
                      >
                        {party.title}
                      </h2>
                      {party.tagline && (
                        <p className="hidden sm:block mt-1 text-xs sm:text-[13px] text-slate-300/90 line-clamp-1 font-normal">
                          {party.tagline}
                        </p>
                      )}
                    </div>

                    {/* Bottom Row: Date/City (mobile) or Venue/City (sm+) + CTA Price Pill */}
                    <div className="mt-2 sm:mt-0 flex items-center justify-between gap-2.5 sm:gap-3">
                      <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-300 min-w-0 truncate">
                        <MapPin size={12} className="text-rose-400 shrink-0" aria-hidden="true" />
                        <span className="sm:hidden truncate">
                          {party.dateLabel} • {party.city}
                        </span>
                        <span className="hidden sm:inline truncate">
                          {venueLabel}, {party.city}
                        </span>
                      </p>

                      <span className="inline-flex items-center gap-1 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-gradient-to-r from-[#f43f5e] to-[#7c3aed] text-white text-[11px] sm:text-xs font-semibold shrink-0 shadow-sm group-hover:brightness-110 transition-all">
                        <span>
                          {lowestPrice === 0
                            ? 'Free RSVP'
                            : `From ₹${lowestPrice.toLocaleString('en-IN')}`}
                        </span>
                        <ArrowRight
                          size={12}
                          className="group-hover:translate-x-0.5 transition-transform"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>

                  {/* Right Photo Showcase (Feathered alpha mask for seamless blend, zero seam) */}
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
                      src={party.coverImage}
                      alt={party.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                </Link>
              </SwiperSlide>
            );
          })}

          {/* Host Your Party Promotional Slide */}
          <SwiperSlide className="!w-[88vw] sm:!w-[80vw] md:!w-[70vw] lg:!w-[64vw] max-w-[940px]">
            <Link
              href="/host-party"
              className="group relative flex flex-col sm:flex-row w-full sm:h-[224px] md:h-[248px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#200d24] via-[#190e26] to-[#110e1c] border border-rose-400/25 shadow-[0_14px_34px_-12px_rgba(225,29,72,0.3)]"
            >
              {/* Mobile top photo showcase (smooth alpha fade into card bottom, zero seam) */}
              <div
                aria-hidden="true"
                className="sm:hidden relative w-full h-[116px] shrink-0 overflow-hidden"
                style={{
                  WebkitMaskImage:
                    'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                  maskImage:
                    'linear-gradient(to bottom, black 52%, rgba(0,0,0,0.4) 84%, transparent 100%)',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={STOCK_PHOTOS.celebrationToast}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Mobile category pill floating cleanly on top-left */}
              <span className="sm:hidden absolute top-2.5 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-medium text-rose-200">
                <Plus size={10} aria-hidden="true" />
                <span>Host &amp; Venues</span>
              </span>

              {/* Subtle theme glow */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(244,63,94,0.28),transparent_52%),radial-gradient(circle_at_55%_85%,rgba(124,58,237,0.24),transparent_55%)] pointer-events-none"
              />

              {/* Left Editorial Info Column */}
              <div
                className="relative z-10 flex-1 sm:max-w-[60%] px-4 pb-3.5 pt-1 sm:px-7 md:px-8 sm:py-5 flex flex-col justify-between min-w-0"
                style={{ fontFamily: 'Inter, sans-serif' }}
              >
                <div className="hidden sm:flex flex-wrap items-center gap-2 text-[11px] font-medium">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#f43f5e]/25 to-[#7c3aed]/25 border border-rose-300/30 text-rose-200">
                    <Plus size={11} aria-hidden="true" />
                    <span>For Venue Owners &amp; Hosts</span>
                  </span>
                </div>

                <div className="sm:my-auto sm:py-1">
                  <h2
                    className="text-[15px] sm:text-[21px] md:text-[25px] font-semibold tracking-tight text-white leading-[1.24] line-clamp-1 sm:line-clamp-2"
                    style={{ fontFamily: 'Poppins, sans-serif' }}
                  >
                    {cleanCity
                      ? `Host & List Your Party in ${cleanCity}`
                      : 'Host Your Own Party & Sell QR Passes'}
                  </h2>
                  <p className="hidden sm:block mt-1 text-xs sm:text-[13px] text-slate-300/90 line-clamp-2 font-normal">
                    Publish club nights, rooftop mixers, house parties or private RSVPs in minutes with instant QR tickets.
                  </p>
                </div>

                <div className="mt-2 sm:mt-0 flex items-center justify-between gap-2.5 sm:gap-3">
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                    <span className="sm:hidden">Free Listing • QR Passes</span>
                    <span className="hidden sm:inline">
                      Free Listing • Custom Ticket Tiers • T+1 Payouts
                    </span>
                  </p>

                  <span className="inline-flex items-center gap-1 px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-white text-slate-950 text-[11px] sm:text-xs font-bold shrink-0 shadow-sm group-hover:bg-rose-50 transition-colors">
                    <Plus size={12} className="text-[#e11d48]" aria-hidden="true" />
                    <span>Host a Party</span>
                    <ArrowRight
                      size={12}
                      className="text-[#e11d48] group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>

              {/* Right Photo Showcase (Feathered alpha mask for seamless blend, zero seam) */}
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
                  src={STOCK_PHOTOS.celebrationToast}
                  alt="Host your party on PartyDial"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>
            </Link>
          </SwiperSlide>
        </Swiper>

        {/* Left & Right Navigation Arrows */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={() => swiperRef.current?.slidePrev()}
              aria-label="Previous party banner"
              className="hidden sm:flex absolute left-2 md:left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-lg bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs items-center justify-center transition-colors shadow-lg"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => swiperRef.current?.slideNext()}
              aria-label="Next party banner"
              className="hidden sm:flex absolute right-2 md:right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-lg bg-black/55 hover:bg-black/80 text-white backdrop-blur-xs items-center justify-center transition-colors shadow-lg"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>
        )}

        {/* Bottom Center Pagination Dots */}
        {totalSlides > 1 && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            {slideMeta.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`dot-${slide.id}`}
                  type="button"
                  onClick={() => swiperRef.current?.slideToLoop(idx)}
                  aria-label={`View banner ${idx + 1}: ${slide.label}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isActive ? 'w-5 bg-[#e11d48]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
