'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

export interface HeroSlideData {
  id: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaHref: string;
  image: string;
  alt: string;
}

const HERO_SLIDES: HeroSlideData[] = [
  {
    id: 'slide-1',
    headline: 'Find the Perfect Venue for Your Special Day',
    description:
      'Discover beautiful venues for weddings, celebrations and unforgettable moments.',
    ctaText: 'Explore Venues',
    ctaHref: '/venues',
    image: '/venues/palace-hotel.png',
    alt: 'Luxury wedding palace hotel venue',
  },
  {
    id: 'slide-2',
    headline: 'Your Dream Wedding Starts Here',
    description:
      'Explore stunning wedding venues and find the perfect place to celebrate.',
    ctaText: 'Explore Wedding Venues',
    ctaHref: '/venues?category=Wedding%20Venues',
    image: '/venues/royal-ballroom.png',
    alt: 'Grand royal ballroom wedding venue',
  },
  {
    id: 'slide-3',
    headline: 'Celebrate Every Moment, Your Way',
    description:
      'From birthdays to anniversaries, discover spaces made for special memories.',
    ctaText: 'Find Your Venue',
    ctaHref: '/venues?category=Birthday%20Venues',
    image: '/venues/rooftop.png',
    alt: 'Elegant rooftop celebration venue',
  },
  {
    id: 'slide-4',
    headline: 'The Perfect Space for Every Celebration',
    description:
      'Discover banquet halls, farmhouses, resorts and more in your city.',
    ctaText: 'Discover Now',
    ctaHref: '/venues?category=Banquet%20Halls',
    image: '/venues/garden.png',
    alt: 'Outdoor marriage garden and farmhouse venue',
  },
];

export default function HeroCarousel() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section
      aria-label="Featured Venues"
      className="w-full bg-white pt-4 pb-6 md:pt-6 md:pb-8"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="relative rounded-[24px] overflow-hidden shadow-[0_12px_36px_-10px_rgba(0,0,0,0.14)] border border-[#EAEAEA] group">
          <Swiper
            modules={[Autoplay, Pagination, Navigation]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              setActiveIndex(swiper.realIndex);
            }}
            autoplay={{
              delay: 5000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            loop
            speed={650}
            className="w-full h-[260px] sm:h-[300px] md:h-[340px] lg:h-[360px]"
          >
            {HERO_SLIDES.map((slide, idx) => (
              <SwiperSlide key={slide.id} className="relative w-full h-full">
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 768px) 100vw, 1280px"
                  className="object-cover"
                />
                {/* Subtle dark overlay for crisp text readability */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15" />

                {/* Left / Bottom-Left Content */}
                <div className="relative z-10 h-full flex flex-col justify-end md:justify-center px-6 pb-12 sm:px-10 md:px-14 lg:px-16 max-w-2xl">
                  <h1
                    className="text-2xl sm:text-3xl md:text-4xl lg:text-[42px] font-bold text-white leading-[1.15] tracking-tight mb-3"
                    style={{ fontFamily: 'Poppins, sans-serif' }}
                  >
                    {slide.headline}
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 font-normal leading-relaxed mb-5 max-w-lg">
                    {slide.description}
                  </p>
                  <div>
                    <Link
                      href={slide.ctaHref}
                      className="inline-flex items-center gap-2 bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold px-6 py-3 rounded-full shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.98]"
                    >
                      <span>{slide.ctaText}</span>
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Left / Right Navigation Arrows (Desktop) */}
          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            aria-label="Previous slide"
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#202124] items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            aria-label="Next slide"
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#202124] items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          >
            <ChevronRight size={20} />
          </button>

          {/* Centered Pagination Dots */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => swiperRef.current?.slideToLoop(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-7 bg-[#e11d48]'
                      : 'w-2.5 bg-white/65 hover:bg-white'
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
