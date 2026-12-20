'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buildCleanCategoryUrl, slugify } from '@/shared/utils/seo-utils';

export interface CategoryNavItem {
  label: string;
  slug: string;
}

const CATEGORY_ITEMS: CategoryNavItem[] = [
  { label: 'All Venues', slug: '' },
  { label: 'Banquet Halls', slug: 'banquet-halls' },
  { label: 'Wedding Venues', slug: 'wedding-venues' },
  { label: 'Marriage Gardens', slug: 'marriage-gardens' },
  { label: 'Hotels & Resorts', slug: 'hotels-resorts' },
  { label: 'Farmhouses', slug: 'farmhouses' },
  { label: 'Cafes & Restaurants', slug: 'cafes-restaurants' },
  { label: 'Rooftops & Lounges', slug: 'rooftops-lounges' },
  { label: 'Birthday Party Venues', slug: 'birthday-party-venues' },
  { label: 'Corporate Event Venues', slug: 'corporate-event-venues' },
];

interface CategoryNavigationProps {
  activeCategory?: string;
  selectedCity?: string;
}

export default function CategoryNavigation({
  activeCategory = '',
  selectedCity = '',
}: CategoryNavigationProps) {
  const pathname = usePathname();
  const pathSegments = (pathname || '').split('/').filter(Boolean);
  const currentRouteCategorySlug =
    pathSegments.length >= 2 ? pathSegments[1].toLowerCase() : '';

  return (
    <div className="w-full bg-white border-t border-[#EAEAEA]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <nav
          aria-label="Venue Categories"
          className="flex items-center justify-start lg:justify-between gap-5 lg:gap-4 overflow-x-auto scrollbar-hide py-2.5"
        >
          {CATEGORY_ITEMS.map((item) => {
            const isAllVenues = item.slug === '';
            const isActive = isAllVenues
              ? pathname === '/venues' && !activeCategory
              : currentRouteCategorySlug === item.slug ||
                slugify(activeCategory) === item.slug;

            const href = isAllVenues
              ? '/venues'
              : buildCleanCategoryUrl(item.slug, selectedCity);

            return (
              <Link
                key={item.label}
                href={href}
                prefetch={false}
                className={`group relative flex items-center text-[13px] font-medium whitespace-nowrap py-1.5 transition-colors duration-200 ${
                  isActive
                    ? 'text-[#e11d48] font-semibold'
                    : 'text-[#202124] hover:text-[#e11d48]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#e11d48] transition-transform duration-200 origin-left ${
                    isActive
                      ? 'scale-x-100'
                      : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
