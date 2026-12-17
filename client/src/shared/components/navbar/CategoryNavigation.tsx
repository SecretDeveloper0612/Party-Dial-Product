'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

export interface CategoryNavItem {
  label: string;
  slug: string;
  hasDropdown?: boolean;
}

const CATEGORY_ITEMS: CategoryNavItem[] = [
  { label: 'Wedding Venues', slug: 'Wedding Venues', hasDropdown: true },
  { label: 'Banquet Halls', slug: 'Banquet Halls', hasDropdown: true },
  { label: 'Marriage Gardens', slug: 'Marriage Gardens' },
  { label: 'Farmhouses', slug: 'Farmhouses' },
  { label: 'Hotels & Resorts', slug: 'Hotels & Resorts', hasDropdown: true },
  { label: 'Birthday Venues', slug: 'Birthday Venues' },
  { label: 'Party Halls', slug: 'Party Halls' },
  { label: 'Corporate Venues', slug: 'Corporate Venues' },
];

interface CategoryNavigationProps {
  activeCategory?: string;
  selectedCity?: string;
}

export default function CategoryNavigation({
  activeCategory = '',
  selectedCity = '',
}: CategoryNavigationProps) {
  return (
    <div className="w-full bg-white border-t border-[#EAEAEA]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <nav
          aria-label="Venue Categories"
          className="flex items-center gap-6 lg:gap-8 overflow-x-auto scrollbar-hide py-2.5"
        >
          {CATEGORY_ITEMS.map((item) => {
            const isActive =
              activeCategory.toLowerCase() === item.slug.toLowerCase();
            const href = selectedCity
              ? `/venues?category=${encodeURIComponent(item.slug)}&city=${encodeURIComponent(selectedCity)}`
              : `/venues?category=${encodeURIComponent(item.slug)}`;
            return (
              <Link
                key={item.slug}
                href={href}
                className={`group relative flex items-center gap-1 text-[13px] font-medium whitespace-nowrap py-1 transition-colors duration-200 ${
                  isActive
                    ? 'text-[#e11d48] font-semibold'
                    : 'text-[#202124] hover:text-[#e11d48]'
                }`}
              >
                <span>{item.label}</span>
                {item.hasDropdown && (
                  <ChevronDown
                    size={13}
                    className="text-[#777777] group-hover:text-[#e11d48] transition-colors"
                  />
                )}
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
