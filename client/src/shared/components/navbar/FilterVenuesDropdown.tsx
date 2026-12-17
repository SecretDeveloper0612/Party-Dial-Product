'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  MapPin,
  Calendar,
  Building2,
  IndianRupee,
  Users,
  Star,
  ChevronDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface VenueFiltersState {
  location: string;
  eventType: string;
  venueType: string;
  priceRange: string;
  guestCapacity: string;
  amenities: string;
}

export const INITIAL_VENUE_FILTERS: VenueFiltersState = {
  location: '',
  eventType: '',
  venueType: '',
  priceRange: '',
  guestCapacity: '',
  amenities: '',
};

const LOCATION_OPTIONS = [
  'Delhi NCR',
  'Mumbai',
  'Bangalore',
  'Jaipur',
  'Udaipur',
  'Goa',
  'Hyderabad',
  'Pune',
  'Chandigarh',
  'Dehradun',
  'Haldwani',
  'Nainital',
];

const EVENT_TYPE_OPTIONS = [
  'Wedding',
  'Birthday',
  'Engagement',
  'Anniversary',
  'Corporate Event',
  'Reception',
  'Sangeet & Mehendi',
  'Haldi Ceremony',
  'Cocktail Party',
  'Baby Shower',
  'Kitty Party',
  'Housewarming',
  'Bachelor / Bachelorette',
  'Farewell / Reunion',
  'Festival Party',
  'Other Celebrations',
];

const VENUE_TYPE_OPTIONS = [
  'Wedding Venues',
  'Banquet Halls',
  'Marriage Gardens',
  'Farmhouses',
  'Hotels & Resorts',
  'Birthday Venues',
  'Party Halls',
  'Corporate Venues',
  'Rooftop Venues',
  'Destination Wedding',
  'Heritage Palaces',
  'Poolside Venues',
  'Lawn & Courtyard',
  'Lounges & Clubs',
  'Convention Centers',
  'Boutique Villas',
];

const PRICE_RANGE_OPTIONS = [
  'Under ₹50,000',
  '₹50,000 - ₹1,50,000',
  '₹1,50,000 - ₹3,00,000',
  '₹3,00,000 - ₹5,00,000',
  '₹5,00,000+',
];

const GUEST_CAPACITY_OPTIONS = [
  'Up to 50 Guests',
  '50 - 100 Guests',
  '100 - 150 Guests',
  '150 - 300 Guests',
  '300 - 500 Guests',
  '500 - 800 Guests',
  '800 - 1,200 Guests',
  '1,200+ Guests',
];

const AMENITIES_OPTIONS = [
  'Parking',
  'Valet Parking',
  'AC / Climate Control',
  'In-house Catering',
  'Outside Catering Allowed',
  'Alcohol Permitted',
  'DJ & Sound',
  'Live Music / Stage',
  'Decor Services',
  'Rooms Available',
  'Bridal Suite',
  'Poolside',
  'Wi-Fi',
  'Power Backup',
  'Wheelchair Accessible',
  'Security & CCTV',
];

interface FilterVenuesDropdownProps {
  filters: VenueFiltersState;
  onChangeFilters: (filters: VenueFiltersState) => void;
  onApply: (filters: VenueFiltersState) => void;
  className?: string;
}

export default function FilterVenuesDropdown({
  filters,
  onChangeFilters,
  onApply,
  className = '',
}: FilterVenuesDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCount = Object.values(filters).filter(Boolean).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFieldChange = (key: keyof VenueFiltersState, value: string) => {
    onChangeFilters({ ...filters, [key]: value });
  };

  const handleClearAll = () => {
    onChangeFilters(INITIAL_VENUE_FILTERS);
  };

  const handleApply = () => {
    setIsOpen(false);
    onApply(filters);
  };

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Filter Venues"
        className={`h-11 px-4 rounded-full border flex items-center gap-2 text-sm font-medium transition-all duration-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${
          activeCount > 0 || isOpen
            ? 'bg-white border-[#e11d48]/50 text-[#202124]'
            : 'bg-[#F8F9FA] hover:bg-white border-[#EAEAEA] text-[#202124]'
        }`}
      >
        <SlidersHorizontal
          size={16}
          className={activeCount > 0 || isOpen ? 'text-[#e11d48]' : 'text-[#777777]'}
        />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#e11d48] text-white text-[11px] font-semibold flex items-center justify-center">
            {activeCount}
          </span>
        )}
        <ChevronDown
          size={15}
          className={`text-[#777777] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-[92vw] md:max-w-5xl top-[128px] bg-white border border-[#EAEAEA] rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.16)] z-50 p-5 sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#EAEAEA]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#e11d48] flex items-center justify-center shrink-0">
                  <SlidersHorizontal size={18} />
                </div>
                <div>
                  <h3
                    className="text-base font-bold text-[#202124]"
                    style={{ fontFamily: 'Poppins, sans-serif' }}
                  >
                    Filter Venues
                  </h3>
                  <p className="text-xs text-[#777777]">
                    Refine your search to find the perfect venue
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#e11d48] hover:text-[#be123c] transition-colors"
              >
                <span>Clear All</span>
                <RotateCcw size={14} />
              </button>
            </div>

            {/* 6 Filter Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {/* Location */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Location
                </label>
                <div className="relative flex items-center">
                  <MapPin
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.location}
                    onChange={(e) => handleFieldChange('location', e.target.value)}
                    aria-label="Location"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">Any Location</option>
                    {LOCATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>

              {/* Event Type */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Event Type
                </label>
                <div className="relative flex items-center">
                  <Calendar
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.eventType}
                    onChange={(e) => handleFieldChange('eventType', e.target.value)}
                    aria-label="Event Type"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">All Events</option>
                    {EVENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>

              {/* Venue Type */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Venue Type
                </label>
                <div className="relative flex items-center">
                  <Building2
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.venueType}
                    onChange={(e) => handleFieldChange('venueType', e.target.value)}
                    aria-label="Venue Type"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">All Types</option>
                    {VENUE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Price Range
                </label>
                <div className="relative flex items-center">
                  <IndianRupee
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.priceRange}
                    onChange={(e) => handleFieldChange('priceRange', e.target.value)}
                    aria-label="Price Range"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">Any Budget</option>
                    {PRICE_RANGE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>

              {/* Guest Capacity */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Guest Capacity
                </label>
                <div className="relative flex items-center">
                  <Users
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.guestCapacity}
                    onChange={(e) => handleFieldChange('guestCapacity', e.target.value)}
                    aria-label="Guest Capacity"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">Any Capacity</option>
                    {GUEST_CAPACITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>

              {/* Amenities */}
              <div>
                <label className="block text-xs font-semibold text-[#202124] mb-1.5">
                  Amenities
                </label>
                <div className="relative flex items-center">
                  <Star
                    size={15}
                    className="absolute left-3 text-[#e11d48] pointer-events-none"
                  />
                  <select
                    value={filters.amenities}
                    onChange={(e) => handleFieldChange('amenities', e.target.value)}
                    aria-label="Amenities"
                    className="w-full h-11 pl-9 pr-8 bg-white border border-[#EAEAEA] hover:border-[#d0d0d0] focus:border-[#e11d48] rounded-full text-xs font-medium text-[#202124] appearance-none focus:outline-none transition-colors cursor-pointer"
                  >
                    <option value="">Select Amenities</option>
                    {AMENITIES_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-3 text-[#777777] pointer-events-none"
                  />
                </div>
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-5 pt-4 border-t border-[#EAEAEA] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-[#777777] hover:text-[#202124] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-6 py-2.5 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
