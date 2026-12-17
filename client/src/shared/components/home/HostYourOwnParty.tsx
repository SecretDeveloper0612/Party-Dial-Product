'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import { ArrowRight } from 'lucide-react';

import 'swiper/css';

interface PromoSlideData {
  id: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  image: string;
  alt: string;
}

const PROMO_SLIDES: PromoSlideData[] = [
  {
    id: 'promo-1',
    headline: 'Host Your Own Party',
    description: 'Discover the perfect venue for your next celebration.',
    ctaText: 'Explore Venues',
    ctaHref: '/venues',
    image: '/venues/royal-ballroom.png',
    alt: 'Luxury banquet hall for hosting parties',
  },
  {
    id: 'promo-2',
    headline: 'Make Every Celebration Special',
    description: 'Find beautiful spaces for birthdays, anniversaries and special moments.',
    ctaText: 'Find Your Venue',
    ctaHref: '/venues?category=Birthday%20Venues',
    image: '/venues/rooftop.png',
    alt: 'Rooftop celebration venue',
  },
  {
    id: 'promo-3',
    headline: 'Your Celebration, Your Venue',
    description: 'Explore banquet halls, farmhouses, resorts and party spaces.',
    ctaText: 'Discover Now',
    ctaHref: '/venues?category=Farmhouses',
    image: '/venues/garden.png',
    alt: 'Outdoor garden and farmhouse venue',
  },
  {
    id: 'promo-4',
    headline: 'Plan Your Perfect Event',
    description: 'Discover amazing venues and make your next celebration unforgettable.',
    ctaText: 'Explore Venues',
    ctaHref: '/venues',
    image: '/venues/palace-hotel.png',
    alt: 'Grand palace hotel celebration space',
  },
];

export default function HostYourOwnParty() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section
      aria-label="Host Your Own Party"
      className="w-full bg-white py-8 md:py-12"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="relative rounded-[28px] md:rounded-[32px] overflow-hidden shadow-[0_12px_36px_-10px_rgba(0,0,0,0.14)] border border-[#EAEAEA]">
          <Swiper
            modules={[Autoplay]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              setActiveIndex(swiper.realIndex);
            }}
            autoplay={{
              delay: 5500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            loop
            speed={600}
            className="w-full h-[175px] sm:h-[195px] md:h-[225px]"
          >
            {PROMO_SLIDES.map((slide) => (
              <SwiperSlide key={slide.id} className="relative w-full h-full">
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 1280px"
                  className="object-cover"
                />
                {/* Subtle dark overlay for centered headline readability */}
                <div className="absolute inset-0 bg-black/55" />

                {/* Centered Content */}
                <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6 pb-6">
                  <h2
                    className="text-2xl sm:text-3xl md:text-[38px] font-bold text-white tracking-tight leading-tight"
                    style={{ fontFamily: 'Poppins, sans-serif' }}
                  >
                    {slide.headline}
                  </h2>
                  <p className="mt-1.5 text-[13px] sm:text-sm md:text-base text-white/90 font-normal max-w-xl line-clamp-1">
                    {slide.description}
                  </p>
                  <div className="mt-3.5">
                    <Link
                      href={slide.ctaHref}
                      className="inline-flex items-center gap-1.5 bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold px-5 py-2 rounded-full shadow-sm transition-all duration-200 active:scale-[0.98]"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      <span>{slide.ctaText}</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Centered Pagination Indicators */}
          <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
            {PROMO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => swiperRef.current?.slideToLoop(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'bg-[#e11d48] scale-110'
                      : 'bg-white/60 hover:bg-white'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
