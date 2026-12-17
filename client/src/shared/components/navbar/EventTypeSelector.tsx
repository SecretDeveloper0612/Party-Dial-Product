'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CalendarHeart, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const EVENT_TYPES = [
  'Wedding',
  'Birthday',
  'Engagement',
  'Anniversary',
  'Corporate Event',
  'Reception',
  'Other Celebrations',
];

interface EventTypeSelectorProps {
  selectedEventType: string;
  onSelectEventType: (eventType: string) => void;
  className?: string;
}

export default function EventTypeSelector({
  selectedEventType,
  onSelectEventType,
  className = '',
}: EventTypeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Select Event Type"
        className={`h-11 px-3.5 rounded-full border flex items-center gap-2 text-sm font-medium transition-all duration-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${
          selectedEventType
            ? 'bg-white border-[#e11d48]/40 text-[#202124]'
            : 'bg-[#F8F9FA] hover:bg-white border-[#EAEAEA] text-[#777777] hover:text-[#202124]'
        }`}
      >
        <CalendarHeart
          size={16}
          className={selectedEventType ? 'text-[#e11d48] shrink-0' : 'text-[#777777] shrink-0'}
        />
        <span className="max-w-[115px] truncate">
          {selectedEventType || 'Event Type'}
        </span>
        <ChevronDown
          size={15}
          className={`text-[#777777] transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white border border-[#EAEAEA] rounded-2xl shadow-[0_12px_36px_-8px_rgba(0,0,0,0.12)] z-50 py-2"
          >
            <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
              Event Type
            </div>
            {EVENT_TYPES.map((type) => {
              const active = selectedEventType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    onSelectEventType(active ? '' : type);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-sm transition-colors ${
                    active
                      ? 'bg-[#e11d48]/10 text-[#e11d48] font-semibold'
                      : 'text-[#202124] font-medium hover:bg-[#F8F9FA]'
                  }`}
                >
                  <span>{type}</span>
                  {active && <Check size={14} className="text-[#e11d48]" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
