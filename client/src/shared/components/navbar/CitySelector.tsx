'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MapPin,
  ChevronDown,
  Search,
  LocateFixed,
  Loader2,
  Building2,
  Landmark,
  Castle,
  TowerControl,
  Trees,
  Palmtree,
  Check,
  X,
  type LucideIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PopularCityItem {
  name: string;
  icon: LucideIcon;
}

const POPULAR_CITIES: PopularCityItem[] = [
  { name: 'Mumbai', icon: Building2 },
  { name: 'Delhi-NCR', icon: Landmark },
  { name: 'Bengaluru', icon: Castle },
  { name: 'Hyderabad', icon: TowerControl },
  { name: 'Chandigarh', icon: Trees },
  { name: 'Ahmedabad', icon: Landmark },
  { name: 'Pune', icon: Building2 },
  { name: 'Chennai', icon: Castle },
  { name: 'Kolkata', icon: Landmark },
  { name: 'Kochi', icon: Palmtree },
];

const ALL_CITIES = [
  'Mumbai',
  'Delhi-NCR',
  'Bengaluru',
  'Hyderabad',
  'Chandigarh',
  'Ahmedabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Kochi',
  'Jaipur',
  'Udaipur',
  'Goa',
  'Dehradun',
  'Haldwani',
  'Nainital',
  'Rishikesh',
  'Lucknow',
  'Shimla',
  'Surat',
  'Indore',
  'Bhopal',
  'Nagpur',
];

const NEARBY_CITIES_MAP: Record<string, string[]> = {
  haldwani: ['Haldwani', 'Nainital', 'Dehradun', 'Rishikesh', 'Lucknow', 'Delhi-NCR', 'Chandigarh'],
  nainital: ['Nainital', 'Haldwani', 'Dehradun', 'Rishikesh', 'Shimla', 'Delhi-NCR'],
  dehradun: ['Dehradun', 'Rishikesh', 'Haldwani', 'Nainital', 'Chandigarh', 'Shimla', 'Delhi-NCR'],
  rishikesh: ['Rishikesh', 'Dehradun', 'Haldwani', 'Nainital', 'Chandigarh', 'Delhi-NCR'],
  'delhi-ncr': ['Delhi-NCR', 'Chandigarh', 'Jaipur', 'Dehradun', 'Lucknow', 'Haldwani'],
  mumbai: ['Mumbai', 'Pune', 'Surat', 'Goa', 'Ahmedabad', 'Indore', 'Nagpur'],
  pune: ['Pune', 'Mumbai', 'Goa', 'Nagpur', 'Hyderabad', 'Surat'],
  bengaluru: ['Bengaluru', 'Chennai', 'Hyderabad', 'Kochi', 'Goa'],
  hyderabad: ['Hyderabad', 'Bengaluru', 'Pune', 'Chennai', 'Nagpur'],
  jaipur: ['Jaipur', 'Udaipur', 'Delhi-NCR', 'Ahmedabad', 'Chandigarh'],
  udaipur: ['Udaipur', 'Jaipur', 'Ahmedabad', 'Surat', 'Indore'],
  chandigarh: ['Chandigarh', 'Shimla', 'Dehradun', 'Delhi-NCR', 'Rishikesh'],
  ahmedabad: ['Ahmedabad', 'Surat', 'Udaipur', 'Jaipur', 'Mumbai'],
  chennai: ['Chennai', 'Bengaluru', 'Kochi', 'Hyderabad'],
  kolkata: ['Kolkata', 'Lucknow', 'Hyderabad', 'Delhi-NCR'],
  kochi: ['Kochi', 'Bengaluru', 'Chennai', 'Goa'],
};

function getOrderedCities(selectedCity: string): string[] {
  const key = selectedCity.trim().toLowerCase();
  const nearby = NEARBY_CITIES_MAP[key];
  if (!nearby) {
    if (!selectedCity) return ALL_CITIES;
    return [selectedCity, ...ALL_CITIES.filter((c) => c.toLowerCase() !== key)];
  }
  const nearbySet = new Set(nearby.map((c) => c.toLowerCase()));
  const rest = ALL_CITIES.filter((c) => !nearbySet.has(c.toLowerCase()));
  return [...nearby, ...rest];
}

const RECENT_CITY_KEY = 'partydial_recent_city';

interface CitySelectorProps {
  selectedCity: string;
  onSelectCity: (city: string) => void;
  className?: string;
}

export default function CitySelector({
  selectedCity,
  onSelectCity,
  className = '',
}: CitySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [showAllCities, setShowAllCities] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectError, setDetectError] = useState('');
  const [hasAttemptedAutoDetect, setHasAttemptedAutoDetect] = useState(false);
  const [toastCity, setToastCity] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const showLocationToast = useCallback((city: string) => {
    setToastCity(city);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastCity(null);
    }, 3000);
  }, []);

  const saveAndSelectCity = useCallback(
    (city: string, showToast = false) => {
      onSelectCity(city);
      setDetectError('');
      if (showToast) {
        showLocationToast(city);
      }
      try {
        localStorage.setItem(RECENT_CITY_KEY, city);
        window.dispatchEvent(new CustomEvent('partydial-city-change', { detail: city }));
      } catch {
        // ignore storage errors
      }
    },
    [onSelectCity, showLocationToast]
  );

  const detectLocation = useCallback(
    async (silent = false) => {
      if (!silent) {
        setIsDetecting(true);
        setDetectError('');
      }
      try {
        if (typeof window !== 'undefined' && 'geolocation' in navigator) {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              timeout: 7000,
              maximumAge: 300000,
              enableHighAccuracy: false,
            });
          });
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (res.ok) {
            const data = await res.json();
            const detected =
              data?.city ||
              data?.locality ||
              data?.principalSubdivision;
            if (detected) {
              saveAndSelectCity(detected, true);
              if (!silent) {
                setIsDetecting(false);
              }
              return;
            }
          }
        }
      } catch {
        // Fallback to IP-based city detection
      }

      try {
        const res = await fetch('https://ipwho.is/');
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data?.city) {
            saveAndSelectCity(data.city);
            if (!silent) {
              setIsDetecting(false);
            }
            return;
          }
        }
      } catch {
        // ignore and try next fallback
      }

      try {
        const res = await fetch('https://ipapi.co/json/');
        if (res.ok) {
          const data = await res.json();
          if (data?.city) {
            saveAndSelectCity(data.city);
            if (!silent) {
              setIsDetecting(false);
            }
            return;
          }
        }
      } catch {
        // ignore network errors
      }

      if (!silent) {
        setIsDetecting(false);
        setDetectError('Could not detect location. Please select your city below.');
      }
    },
    [saveAndSelectCity]
  );

  // Auto-detect user location on mount if no city is saved yet
  useEffect(() => {
    if (selectedCity || hasAttemptedAutoDetect) return;
    setHasAttemptedAutoDetect(true);
    try {
      const saved = localStorage.getItem(RECENT_CITY_KEY);
      if (saved) {
        onSelectCity(saved);
        return;
      }
    } catch {
      // ignore storage errors
    }
    detectLocation(true);
  }, [selectedCity, hasAttemptedAutoDetect, onSelectCity, detectLocation]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (city: string) => {
    saveAndSelectCity(city, true);
    setIsOpen(false);
    setCityQuery('');
  };

  const orderedCities = getOrderedCities(selectedCity);
  const filteredCities = cityQuery.trim()
    ? orderedCities.filter((c) => c.toLowerCase().includes(cityQuery.toLowerCase()))
    : orderedCities;

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Select City"
        className={`h-11 px-3.5 rounded-full border flex items-center gap-2 text-sm font-medium transition-all duration-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)] ${
          selectedCity
            ? 'bg-white border-[#e11d48]/40 text-[#202124]'
            : 'bg-[#F8F9FA] hover:bg-white border-[#EAEAEA] text-[#777777] hover:text-[#202124]'
        }`}
      >
        <MapPin
          size={16}
          className={selectedCity ? 'text-[#e11d48] shrink-0' : 'text-[#777777] shrink-0'}
        />
        <span className="max-w-[115px] truncate">
          {selectedCity || 'Select City'}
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
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-[92vw] md:max-w-4xl top-[128px] bg-white border border-[#EAEAEA] rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.18)] z-50 overflow-hidden"
          >
            {/* Top Search Bar */}
            <div className="p-4 sm:p-5 border-b border-[#EAEAEA]">
              <div className="flex items-center gap-2.5 bg-white border border-[#EAEAEA] rounded-xl px-3.5 py-2.5 focus-within:border-[#e11d48] transition-colors">
                <Search size={17} className="text-[#777777] shrink-0" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Search for your city"
                  aria-label="Search for your city"
                  className="w-full bg-transparent text-sm font-medium text-[#202124] placeholder:text-[#777777] focus:outline-none"
                  autoFocus
                />
                {cityQuery && (
                  <button
                    type="button"
                    onClick={() => setCityQuery('')}
                    aria-label="Clear city search"
                    className="text-[#777777] hover:text-[#202124]"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Detect my location */}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => detectLocation(false)}
                  disabled={isDetecting}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#e11d48] hover:text-[#be123c] transition-colors disabled:opacity-60"
                >
                  {isDetecting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <LocateFixed size={15} />
                  )}
                  <span>{isDetecting ? 'Detecting location...' : 'Detect my location'}</span>
                </button>
                {detectError && (
                  <span className="text-xs text-[#e11d48]">{detectError}</span>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 max-h-[65vh] overflow-y-auto">
              {cityQuery.trim() ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#777777] mb-3">
                    Matching Cities
                  </p>
                  {filteredCities.length === 0 ? (
                    <p className="text-sm text-[#777777] py-4 text-center">
                      No cities found.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                      {filteredCities.map((city) => {
                        const active = selectedCity === city;
                        return (
                          <button
                            key={city}
                            type="button"
                            onClick={() => handleSelect(city)}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                              active
                                ? 'bg-[#e11d48]/10 text-[#e11d48] font-semibold'
                                : 'text-[#202124] hover:bg-[#F8F9FA]'
                            }`}
                          >
                            <span className="truncate">{city}</span>
                            {active && <Check size={14} className="shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Popular Cities */}
                  <h4 className="text-center text-sm font-semibold text-[#202124] mb-5">
                    Popular Cities
                  </h4>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-3 sm:gap-4">
                    {POPULAR_CITIES.map((city) => {
                      const Icon = city.icon;
                      const active = selectedCity === city.name;
                      return (
                        <button
                          key={city.name}
                          type="button"
                          onClick={() => handleSelect(city.name)}
                          className={`group flex flex-col items-center text-center p-2 rounded-xl transition-colors ${
                            active ? 'bg-[#e11d48]/5' : 'hover:bg-[#F8F9FA]'
                          }`}
                        >
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center mb-1.5 transition-colors ${
                              active
                                ? 'text-[#e11d48]'
                                : 'text-[#555555] group-hover:text-[#e11d48]'
                            }`}
                          >
                            <Icon size={28} strokeWidth={1.5} />
                          </div>
                          <span
                            className={`text-xs whitespace-nowrap ${
                              active
                                ? 'text-[#e11d48] font-semibold'
                                : 'text-[#555555] group-hover:text-[#202124] font-medium'
                            }`}
                          >
                            {city.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* View All Cities Toggle */}
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllCities((prev) => !prev)}
                      className="text-xs sm:text-sm font-medium text-[#e11d48] hover:text-[#be123c] transition-colors"
                    >
                      {showAllCities ? 'Hide All Cities' : 'View All Cities'}
                    </button>
                  </div>

                  {showAllCities && (
                    <div className="mt-4 pt-4 border-t border-[#EAEAEA] grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {orderedCities.map((city) => {
                        const active = selectedCity === city;
                        return (
                          <button
                            key={city}
                            type="button"
                            onClick={() => handleSelect(city)}
                            className={`px-3 py-2 rounded-xl text-xs sm:text-sm text-left truncate transition-colors ${
                              active
                                ? 'bg-[#e11d48]/10 text-[#e11d48] font-semibold'
                                : 'text-[#202124] hover:bg-[#F8F9FA]'
                            }`}
                          >
                            {city}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Location Updated Toast */}
      <AnimatePresence>
        {toastCity && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-[120] flex items-center gap-3 bg-[#6e7175]/95 text-white px-4 py-2.5 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.22)] backdrop-blur-sm"
          >
            <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0">
              <MapPin size={16} className="text-[#3b82f6] fill-[#3b82f6]/20" />
            </span>
            <span className="text-sm font-medium whitespace-nowrap pr-1">
              Your location is updated to {toastCity}.
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
