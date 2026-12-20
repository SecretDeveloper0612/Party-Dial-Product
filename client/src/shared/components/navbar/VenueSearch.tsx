'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Building2, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SearchSuggestion {
  label: string;
  type: 'venue' | 'category';
  subtitle?: string;
}

const DEFAULT_SUGGESTIONS: SearchSuggestion[] = [
  { label: 'Wedding Venues', type: 'category', subtitle: 'Category' },
  { label: 'Banquet Halls', type: 'category', subtitle: 'Category' },
  { label: 'Marriage Gardens', type: 'category', subtitle: 'Category' },
  { label: 'Farmhouses', type: 'category', subtitle: 'Category' },
  { label: 'Hotels & Resorts', type: 'category', subtitle: 'Category' },
  { label: 'Birthday Venues', type: 'category', subtitle: 'Category' },
  { label: 'Corporate Venues', type: 'category', subtitle: 'Category' },
  { label: 'Royal Ballroom', type: 'venue', subtitle: 'Luxury Banquet Hall' },
  { label: 'Palace Hotel & Lawns', type: 'venue', subtitle: 'Heritage Wedding Venue' },
  { label: 'Oceanic Resort', type: 'venue', subtitle: 'Destination Resort' },
  { label: 'The Garden Pavilion', type: 'venue', subtitle: 'Outdoor Marriage Garden' },
  { label: 'Skyline Rooftop Lounge', type: 'venue', subtitle: 'Rooftop Party Venue' },
];

interface VenueSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  className?: string;
}

export default function VenueSearch({
  value,
  onChange,
  onSearch,
  className = '',
}: VenueSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredSuggestions = value.trim()
    ? DEFAULT_SUGGESTIONS.filter(
        (item) =>
          item.label.toLowerCase().includes(value.toLowerCase()) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(value.toLowerCase()))
      )
    : DEFAULT_SUGGESTIONS.slice(0, 7);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev < filteredSuggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : filteredSuggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && filteredSuggestions[activeIndex]) {
        const selected = filteredSuggestions[activeIndex].label;
        onChange(selected);
        onSearch(selected);
        setIsOpen(false);
      } else {
        onSearch(value);
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative flex-1 min-w-0 ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(value);
          setIsOpen(false);
        }}
        className="flex items-center w-full h-11 bg-[#F8F9FA] hover:bg-white border border-[#EAEAEA] rounded-full pl-3.5 pr-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)] focus-within:bg-white focus-within:border-[#e11d48] focus-within:ring-2 focus-within:ring-[#e11d48]/15 transition-all duration-200"
      >
        <Search size={18} className="text-[#777777] shrink-0 mr-2" />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search venues, banquet halls, farmhouses..."
          aria-label="Search venues, banquet halls, farmhouses"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="w-full bg-transparent text-sm font-medium text-[#202124] placeholder:text-[#777777] focus:outline-none truncate"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setActiveIndex(-1);
            }}
            aria-label="Clear search"
            className="p-1 text-[#777777] hover:text-[#202124] rounded-full transition-colors shrink-0 mr-1"
          >
            <X size={15} />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search venues"
          className="w-8 h-8 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <Search size={14} aria-hidden="true" />
        </button>
      </form>

      <AnimatePresence>
        {isOpen && filteredSuggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            role="listbox"
            className="absolute left-0 right-0 top-[calc(100%+8px)] bg-white border border-[#EAEAEA] rounded-2xl shadow-[0_12px_36px_-8px_rgba(0,0,0,0.12)] z-50 py-2 overflow-hidden"
          >
            <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
              {value.trim() ? 'Matching Results' : 'Popular Searches'}
            </div>
            <div className="max-h-64 overflow-y-auto">
              {filteredSuggestions.map((item, idx) => (
                <button
                  key={`${item.type}-${item.label}`}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  onClick={() => {
                    onChange(item.label);
                    onSearch(item.label);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors ${
                    idx === activeIndex ? 'bg-[#F8F9FA]' : 'hover:bg-[#F8F9FA]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.type === 'category' ? (
                      <Building2 size={15} className="text-[#e11d48] shrink-0" />
                    ) : (
                      <MapPin size={15} className="text-[#777777] shrink-0" />
                    )}
                    <span className="text-sm font-medium text-[#202124] truncate">
                      {item.label}
                    </span>
                  </div>
                  {item.subtitle && (
                    <span className="text-xs text-[#777777] shrink-0 ml-2">
                      {item.subtitle}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
