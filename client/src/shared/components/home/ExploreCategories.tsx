'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Heart,
  Landmark,
  Trees,
  Home,
  Hotel,
  Cake,
  Gem,
  PartyPopper,
  Briefcase,
  Wine,
  Compass,
  type LucideIcon,
} from 'lucide-react';

function WeddingVenueIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21h18" />
      <path d="M5 21V9l7-5 7 5v12" />
      <path d="M9 21v-6a3 3 0 0 1 6 0v6" />
      <path d="M12 8.5c-.6-.7-1.7-.7-2.2 0-.5.6-.4 1.5.2 2.1L12 12.5l2-1.9c.6-.6.7-1.5.2-2.1-.5-.7-1.6-.7-2.2 0Z" />
    </svg>
  );
}

function MarriageGardenIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 21h16" />
      <path d="M6 21V11a6 6 0 0 1 12 0v10" />
      <path d="M12 10.5c-.6-.7-1.7-.7-2.2 0-.5.6-.4 1.5.2 2.1L12 14.5l2-1.9c.6-.6.7-1.5.2-2.1-.5-.7-1.6-.7-2.2 0Z" />
      <path d="M4 13c1.2 0 2-.8 2-2" />
      <path d="M20 13c-1.2 0-2-.8-2-2" />
    </svg>
  );
}

function FarmhouseIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21h18" />
      <path d="M4 21V11l6-5 6 5v10" />
      <path d="M8 21v-5h4v5" />
      <path d="M18 21v-6" />
      <circle cx="18" cy="12" r="3" />
    </svg>
  );
}

function HotelResortIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 21h16" />
      <rect x="6" y="4" width="12" height="17" rx="1" />
      <path d="M10 21v-4h4v4" />
      <path d="M9 8h2" />
      <path d="M13 8h2" />
      <path d="M9 12h2" />
      <path d="M13 12h2" />
    </svg>
  );
}

function BirthdayVenueIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21h18" />
      <path d="M5 21V10l7-4 7 4v11" />
      <path d="M9 21v-5a3 3 0 0 1 6 0v5" />
      <path d="M12 3v3" />
      <circle cx="12" cy="10" r="1.2" />
    </svg>
  );
}

function ResortIcon({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2 20h20" />
      <path d="M4 20v-7l5-4 5 4v7" />
      <path d="M8 20v-4h2v4" />
      <path d="M18 20v-8" />
      <path d="M18 12c-1.4-1.8-3.2-1.8-4.2-.8" />
      <path d="M18 12c1.4-1.8 3.2-1.8 4.2-.8" />
      <path d="M18 12c-.5-2-1.5-3.2-2.8-3.6" />
      <path d="M18 12c.5-2 1.5-3.2 2.8-3.6" />
    </svg>
  );
}

export interface CategoryCardItem {
  name: string;
  icon: LucideIcon | React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  href: string;
  iconColor: string;
  bgColor: string;
}

const EXPLORE_CATEGORIES: CategoryCardItem[] = [
  {
    name: 'Wedding Venues',
    icon: WeddingVenueIcon,
    href: '/venues/uttarakhand/wedding-venues',
    iconColor: 'text-rose-600',
    bgColor: 'bg-rose-50 border-rose-100',
  },
  {
    name: 'Banquet Halls',
    icon: Landmark,
    href: '/venues/uttarakhand/banquet-halls',
    iconColor: 'text-amber-600',
    bgColor: 'bg-amber-50 border-amber-100',
  },
  {
    name: 'Marriage Gardens',
    icon: MarriageGardenIcon,
    href: '/venues/uttarakhand/marriage-gardens',
    iconColor: 'text-emerald-600',
    bgColor: 'bg-emerald-50 border-emerald-100',
  },
  {
    name: 'Farmhouses',
    icon: FarmhouseIcon,
    href: '/venues/uttarakhand/farmhouses',
    iconColor: 'text-teal-600',
    bgColor: 'bg-teal-50 border-teal-100',
  },
  {
    name: 'Hotels & Resorts',
    icon: HotelResortIcon,
    href: '/venues/uttarakhand/hotels-resorts',
    iconColor: 'text-indigo-600',
    bgColor: 'bg-indigo-50 border-indigo-100',
  },
  {
    name: 'Birthday Party Venues',
    icon: BirthdayVenueIcon,
    href: '/venues/uttarakhand/birthday-party-venues',
    iconColor: 'text-pink-600',
    bgColor: 'bg-pink-50 border-pink-100',
  },
  {
    name: 'Party Lawns',
    icon: PartyPopper,
    href: '/venues/uttarakhand/party-lawns',
    iconColor: 'text-orange-600',
    bgColor: 'bg-orange-50 border-orange-100',
  },
  {
    name: 'Cafes & Restaurants',
    icon: Gem,
    href: '/venues/uttarakhand/cafes-restaurants',
    iconColor: 'text-violet-600',
    bgColor: 'bg-violet-50 border-violet-100',
  },
  {
    name: 'Corporate Event Venues',
    icon: Briefcase,
    href: '/venues/uttarakhand/corporate-event-venues',
    iconColor: 'text-blue-600',
    bgColor: 'bg-blue-50 border-blue-100',
  },
  {
    name: 'Rooftops & Lounges',
    icon: Wine,
    href: '/venues/uttarakhand/rooftops-lounges',
    iconColor: 'text-purple-600',
    bgColor: 'bg-purple-50 border-purple-100',
  },
  {
    name: 'Resorts',
    icon: ResortIcon,
    href: '/venues/uttarakhand/resorts',
    iconColor: 'text-sky-600',
    bgColor: 'bg-sky-50 border-sky-100',
  },
  {
    name: 'Event Planners',
    icon: Compass,
    href: '/venues/uttarakhand/event-planners',
    iconColor: 'text-cyan-600',
    bgColor: 'bg-cyan-50 border-cyan-100',
  },
];

export default function ExploreCategories() {
  return (
    <section
      aria-labelledby="explore-categories-heading"
      className="w-full bg-white py-4 md:py-6"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-4">
          <h2
            id="explore-categories-heading"
            className="text-xl sm:text-2xl font-bold text-[#202124] tracking-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            Explore by Category
          </h2>
          <Link
            href="/categories"
            prefetch={false}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#e11d48] hover:text-[#be123c] transition-colors"
          >
            <span>See All</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Category Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {EXPLORE_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                href={category.href}
                prefetch={false}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-center group-hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)] transition-all duration-300 ${category.bgColor}`}
                >
                  <Icon
                    size={25}
                    strokeWidth={1.75}
                    className={`${category.iconColor} group-hover:scale-110 transition-transform duration-300`}
                  />
                </div>
                <span
                  className="mt-2 text-xs sm:text-[13px] font-medium text-[#202124] group-hover:text-[#e11d48] leading-snug transition-colors whitespace-nowrap"
                  style={{ fontFamily: 'Poppins, sans-serif' }}
                >
                  {category.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
