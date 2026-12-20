'use client';

import React, { Suspense, useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Plus,
  MapPin,
  Building2,
  UserCheck,
  SlidersHorizontal,
  X,
  PartyPopper,
  LocateFixed,
  Loader2,
  ChevronDown,
  Calendar,
  ArrowUpDown,
  CheckCircle2,
  Ticket,
} from 'lucide-react';
import {
  PartyEvent,
  PARTY_CATEGORIES,
  getStoredParties,
  fetchSyncedParties,
  getLowestPartyPrice,
  getWishlistPartyIds,
  toggleWishlistPartyId,
  doesPartyMatchLocation,
  doesPartyMatchSearch,
  getAvailablePartyCities,
  sortPartiesByPreferredLocation,
  canonicalizeDetectedCity,
  findNearestCityFromCoords,
  getRemainingCapacity,
  isBookingClosed,
} from '@/data/parties';
import PartyCard from '@/shared/components/parties/PartyCard';
import PartyCityAutocomplete from '@/shared/components/parties/PartyCityAutocomplete';
import PartyBannerCarousel from '@/shared/components/parties/PartyBannerCarousel';

const RECENT_CITY_KEY = 'partydial_recent_city';

type DateFilterOption = 'all' | 'today' | 'weekend' | 'week' | 'month';
type PriceFilterOption = 'all' | 'free' | 'under500' | 'under1000' | '1000to2500' | 'above2500';
type SortOption = 'recommended' | 'date_asc' | 'price_asc' | 'price_desc' | 'popular';

const PRICE_LABELS: Record<PriceFilterOption, string> = {
  all: 'Any Price',
  free: 'Free / RSVP',
  under500: 'Under ₹500',
  under1000: 'Under ₹1,000',
  '1000to2500': '₹1,000 – ₹2,500',
  above2500: '₹2,500 & Above',
};

const DATE_LABELS: Record<DateFilterOption, string> = {
  all: 'Any Date',
  today: 'Today',
  weekend: 'This Weekend',
  week: 'Next 7 Days',
  month: 'Next 30 Days',
};

const SORT_LABELS: Record<SortOption, string> = {
  recommended: 'Recommended',
  date_asc: 'Soonest Date',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  popular: 'Most Popular',
};

function matchesDateFilter(dateISO: string, filter: DateFilterOption): boolean {
  if (filter === 'all') return true;
  if (!dateISO) return false;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const eventDate = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(eventDate.getTime())) return false;
  const diffDays = Math.round((eventDate.getTime() - todayStart) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return false;
  if (filter === 'today') return diffDays === 0;
  if (filter === 'weekend') {
    const dow = eventDate.getDay();
    return diffDays <= 7 && (dow === 5 || dow === 6 || dow === 0);
  }
  if (filter === 'week') return diffDays <= 7;
  return diffDays <= 30;
}

function matchesPriceFilter(lowest: number, filter: PriceFilterOption): boolean {
  if (filter === 'all') return true;
  if (filter === 'free') return lowest === 0;
  if (filter === 'under500') return lowest > 0 && lowest < 500;
  if (filter === 'under1000') return lowest > 0 && lowest < 1000;
  if (filter === '1000to2500') return lowest >= 1000 && lowest <= 2500;
  return lowest > 2500;
}

function PartiesPageContent() {
  const searchParams = useSearchParams();
  const urlStateParam = searchParams.get('state') || '';
  const urlCityParam = searchParams.get('city') || searchParams.get('location') || '';
  const urlQueryParam = searchParams.get('q') || '';
  const urlCategoryParam = searchParams.get('category') || '';

  const [parties, setParties] = useState<PartyEvent[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState(urlQueryParam);
  const [selectedCity, setSelectedCity] = useState(urlCityParam || 'All Cities');
  const [preferredLocation, setPreferredLocation] = useState(urlCityParam || urlStateParam);
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategoryParam || 'All');
  const [hostFilter, setHostFilter] = useState<'all' | 'venue' | 'user'>('all');
  const [priceFilter, setPriceFilter] = useState<PriceFilterOption>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyVerifiedHost, setOnlyVerifiedHost] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    const syncParties = () => {
      const latest = getStoredParties();
      setParties(latest);
      setWishlistIds(getWishlistPartyIds());
      return latest;
    };

    const hydrateTimer = window.setTimeout(() => {
      syncParties();
      void fetchSyncedParties();

      // Hydrate saved user location if no explicit URL override was provided
      if (!urlCityParam && !urlStateParam) {
        try {
          const savedCity = localStorage.getItem(RECENT_CITY_KEY) || '';
          if (savedCity) {
            setPreferredLocation(savedCity);
            setSelectedCity(savedCity);
          }
        } catch {
          // ignore storage errors
        }
      }
    }, 0);

    const onCityChanged = (e: Event) => {
      const nextCity = (e as CustomEvent<string>).detail || '';
      if (nextCity) {
        setPreferredLocation(nextCity);
        setSelectedCity(nextCity);
      }
    };

    window.addEventListener('partydial-parties-updated', syncParties);
    window.addEventListener('partydial-bookings-updated', syncParties);
    window.addEventListener('storage', syncParties);
    window.addEventListener('focus', syncParties);
    window.addEventListener('partydial-city-change', onCityChanged);
    return () => {
      window.clearTimeout(hydrateTimer);
      window.removeEventListener('partydial-parties-updated', syncParties);
      window.removeEventListener('partydial-bookings-updated', syncParties);
      window.removeEventListener('storage', syncParties);
      window.removeEventListener('focus', syncParties);
      window.removeEventListener('partydial-city-change', onCityChanged);
    };
  }, [urlCityParam, urlStateParam]);

  const applySelectedLocation = useCallback(
    (city: string, persist = true, coords?: { lat: number; lng: number }) => {
      const next = city.trim() || 'All Cities';
      setSelectedCity(next);
      setLocationNotice('');
      if (coords) {
        setUserCoords(coords);
      }
      if (next !== 'All Locations' && next !== 'All Cities') {
        setPreferredLocation(next);
        if (persist) {
          try {
            localStorage.setItem(RECENT_CITY_KEY, next);
            window.dispatchEvent(new CustomEvent('partydial-city-change', { detail: next }));
          } catch {
            // ignore storage errors
          }
        }
      }
    },
    []
  );

  const handleDetectMyLocation = async () => {
    setIsDetectingLocation(true);
    setLocationNotice('Detecting your location...');

    const finishWithDetected = (
      rawCandidates: (string | undefined | null)[],
      coords?: { lat: number; lng: number } | null
    ) => {
      if (coords) setUserCoords(coords);
      let resolved = canonicalizeDetectedCity(rawCandidates);
      if (!resolved && coords) {
        resolved = findNearestCityFromCoords(coords.lat, coords.lng);
      }
      if (!resolved) return false;

      const latestParties = parties.length > 0 ? parties : getStoredParties();
      const hasDirectMatches = latestParties.some((p) => doesPartyMatchLocation(p, resolved));

      setPreferredLocation(resolved);
      try {
        localStorage.setItem(RECENT_CITY_KEY, resolved);
        window.dispatchEvent(new CustomEvent('partydial-city-change', { detail: resolved }));
      } catch {
        // ignore storage errors
      }

      setSelectedCity(resolved);
      if (hasDirectMatches) {
        setLocationNotice(`Showing live parties near ${resolved}`);
      } else {
        setLocationNotice(`No nearby parties found in ${resolved}.`);
      }
      setIsDetectingLocation(false);
      return true;
    };

    // 1. Browser GPS + reverse geocode (BigDataCloud -> Nominatim -> nearest known city coords)
    try {
      if (typeof window !== 'undefined' && 'geolocation' in navigator) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 5000,
            maximumAge: 600000,
            enableHighAccuracy: false,
          });
        });
        const { latitude, longitude } = pos.coords;
        const coords = { lat: latitude, lng: longitude };

        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (res.ok) {
            const data = await res.json();
            const adminNames = Array.isArray(data?.localityInfo?.administrative)
              ? data.localityInfo.administrative.map((a: { name?: string }) => a?.name)
              : [];
            if (
              finishWithDetected(
                [data?.city, data?.locality, ...adminNames, data?.principalSubdivision],
                coords
              )
            ) {
              return;
            }
          }
        } catch {
          // try OSM Nominatim fallback
        }

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address || {};
            if (
              finishWithDetected(
                [addr.city, addr.town, addr.suburb, addr.county, addr.state_district, addr.state],
                coords
              )
            ) {
              return;
            }
          }
        } catch {
          // fall back to built-in coordinate nearest-city lookup
        }

        if (finishWithDetected([findNearestCityFromCoords(latitude, longitude)], coords)) {
          return;
        }
      }
    } catch {
      // Permission denied or unavailable -> fall through to IP geolocation
    }

    // 2. IP Geolocation fallbacks
    const parseCoords = (latVal: unknown, lngVal: unknown) => {
      const lat = Number(latVal);
      const lng = Number(lngVal);
      return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
    };

    try {
      const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
      if (res.ok) {
        const data = await res.json();
        const coords = parseCoords(data?.latitude, data?.longitude);
        if (finishWithDetected([data?.city, data?.region], coords)) return;
      }
    } catch {
      // try next IP provider
    }

    try {
      const res = await fetch('https://ipwho.is/');
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          const coords = parseCoords(data?.latitude, data?.longitude);
          if (finishWithDetected([data?.city, data?.region], coords)) return;
        }
      }
    } catch {
      // try next IP provider
    }

    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = await res.json();
        const coords = parseCoords(data?.latitude, data?.longitude);
        if (finishWithDetected([data?.city, data?.region], coords)) return;
      }
    } catch {
      // ignore network failure
    }

    setIsDetectingLocation(false);
    setLocationNotice(
      'Unable to detect location automatically. Allow location permission or choose your city above.'
    );
  };

  const handleToggleWishlist = (partyId: string) => {
    const next = toggleWishlistPartyId(partyId);
    setWishlistIds(next);
  };

  const { liveCities } = useMemo(() => getAvailablePartyCities(parties), [parties]);

  const matchesNonCategoryFilters = useCallback(
    (party: PartyEvent) => {
      if (hostFilter !== 'all' && party.hostType !== hostFilter) return false;
      if (!matchesDateFilter(party.dateISO, dateFilter)) return false;
      if (!matchesPriceFilter(getLowestPartyPrice(party), priceFilter)) return false;
      if (onlyAvailable && (getRemainingCapacity(party) <= 0 || isBookingClosed(party))) return false;
      if (onlyVerifiedHost && !party.hostVerified) return false;
      if (!doesPartyMatchSearch(party, searchQuery)) return false;
      return true;
    },
    [hostFilter, dateFilter, priceFilter, onlyAvailable, onlyVerifiedHost, searchQuery]
  );

  const vibeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let total = 0;
    for (const party of parties) {
      if (!doesPartyMatchLocation(party, selectedCity)) continue;
      if (!matchesNonCategoryFilters(party)) continue;
      total += 1;
      counts[party.category] = (counts[party.category] || 0) + 1;
    }
    counts.All = total;
    return counts;
  }, [parties, selectedCity, matchesNonCategoryFilters]);

  const filteredParties = useMemo(() => {
    const matched = parties.filter((party) => {
      if (!doesPartyMatchLocation(party, selectedCity)) return false;
      if (selectedCategory !== 'All' && party.category !== selectedCategory) return false;
      return matchesNonCategoryFilters(party);
    });

    if (sortBy === 'date_asc') {
      return [...matched].sort((a, b) => (a.dateISO || '').localeCompare(b.dateISO || ''));
    }
    if (sortBy === 'price_asc') {
      return [...matched].sort((a, b) => getLowestPartyPrice(a) - getLowestPartyPrice(b));
    }
    if (sortBy === 'price_desc') {
      return [...matched].sort((a, b) => getLowestPartyPrice(b) - getLowestPartyPrice(a));
    }
    if (sortBy === 'popular') {
      return [...matched].sort((a, b) => (b.interestedCount || 0) - (a.interestedCount || 0));
    }

    if (
      (selectedCity === 'All Cities' || selectedCity === 'All Locations') &&
      (preferredLocation || userCoords)
    ) {
      return sortPartiesByPreferredLocation(matched, preferredLocation, userCoords);
    }
    return matched;
  }, [
    parties,
    selectedCity,
    preferredLocation,
    userCoords,
    selectedCategory,
    sortBy,
    matchesNonCategoryFilters,
  ]);

  // Fallback list when user chose a city that has 0 live parties yet (keeps browsing helpful)
  const nearbyOtherParties = useMemo(() => {
    const hasLocationFilter =
      selectedCity !== 'All Cities' && selectedCity !== 'All Locations';
    if (filteredParties.length > 0 || !hasLocationFilter) {
      return [];
    }
    const matchingOtherFilters = parties.filter((party) => {
      if (selectedCategory !== 'All' && party.category !== selectedCategory) return false;
      return matchesNonCategoryFilters(party);
    });
    return sortPartiesByPreferredLocation(matchingOtherFilters, selectedCity, userCoords).slice(0, 6);
  }, [
    filteredParties.length,
    parties,
    selectedCity,
    userCoords,
    selectedCategory,
    matchesNonCategoryFilters,
  ]);

  const clearNonLocationFilters = () => {
    setSelectedCategory('All');
    setPriceFilter('all');
    setDateFilter('all');
    setSortBy('recommended');
    setHostFilter('all');
    setOnlyAvailable(false);
    setOnlyVerifiedHost(false);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCity('All Cities');
    clearNonLocationFilters();
    setLocationNotice('');
  };

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (priceFilter !== 'all' ? 1 : 0) +
    (dateFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'recommended' ? 1 : 0) +
    (hostFilter !== 'all' ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyVerifiedHost ? 1 : 0);

  const hasActiveLocationFilter =
    selectedCity !== 'All Cities' && selectedCity !== 'All Locations';

  const hasActiveFilters =
    searchQuery.trim() !== '' || hasActiveLocationFilter || activeFilterCount > 0;

  const bannerFilterKey = `${selectedCity}|${searchQuery}|${selectedCategory}|${priceFilter}|${dateFilter}|${hostFilter}`;

  return (
    <main className="min-h-screen bg-[#F8F9FA] pb-20">
      {/* Peekaboo Party Banners Strip (automatically synced to active city & search) */}
      <PartyBannerCarousel
        parties={filteredParties}
        filterKey={bannerFilterKey}
        activeCity={selectedCity}
      />

      {/* Search & Filters */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 relative z-20">
        <search className="block bg-white rounded-2xl sm:rounded-3xl border border-[#EAEAEA] shadow-[0_12px_36px_-10px_rgba(0,0,0,0.08)] p-3.5 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
            {/* Search Input */}
            <div className="sm:col-span-12 lg:col-span-5 relative">
              <label htmlFor="party-search" className="sr-only">
                Search parties by name, vibe, locality, city, or host
              </label>
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="party-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search party, area, DJ, pool, BYOB..."
                className="w-full min-h-[46px] sm:min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#e11d48]"
              />
            </div>

            {/* Type-to-Search City + Near Me */}
            <div className="sm:col-span-8 lg:col-span-5 flex items-center gap-2">
              <label htmlFor="party-city" className="sr-only">
                Search city
              </label>
              <PartyCityAutocomplete
                id="party-city"
                value={
                  selectedCity === 'All Cities' || selectedCity === 'All Locations'
                    ? ''
                    : selectedCity
                }
                allowAllCities
                suggestedCities={liveCities}
                placeholder="Type city (e.g. Delhi, Mumbai, Haldwani)..."
                onSelectCity={(chosenCity, _st, coords) =>
                  applySelectedLocation(chosenCity, true, coords)
                }
                onClear={() => {
                  setSelectedCity('All Cities');
                  setLocationNotice('');
                }}
              />
              <button
                type="button"
                onClick={handleDetectMyLocation}
                disabled={isDetectingLocation}
                title="Detect my current city"
                aria-label="Use my current location"
                className="min-h-[46px] sm:min-h-[48px] px-3 sm:px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-[#e11d48]/40 text-slate-700 hover:text-[#e11d48] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {isDetectingLocation ? (
                  <Loader2 size={15} className="animate-spin text-[#e11d48]" aria-hidden="true" />
                ) : (
                  <LocateFixed size={15} className="text-[#e11d48]" aria-hidden="true" />
                )}
                <span>Near Me</span>
              </button>
            </div>

            {/* Filters Toggle Button */}
            <div className="sm:col-span-4 lg:col-span-2">
              <button
                type="button"
                onClick={() => setIsFiltersOpen((prev) => !prev)}
                aria-expanded={isFiltersOpen}
                aria-controls="party-filters-panel"
                className={`w-full min-h-[46px] sm:min-h-[48px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isFiltersOpen || activeFilterCount > 0
                    ? 'border-[#e11d48] bg-rose-50 text-[#e11d48]'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300'
                }`}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#e11d48] text-white text-[11px] font-bold leading-none">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${isFiltersOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {locationNotice && (
            <p className="text-xs font-medium text-[#e11d48] flex items-center gap-1.5">
              <MapPin size={13} aria-hidden="true" />
              <span>{locationNotice}</span>
            </p>
          )}

          {/* Active Non-Location Filter Summary Chips (when panel collapsed) */}
          {!isFiltersOpen && activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Vibe: {selectedCategory}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {dateFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDateFilter('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>When: {DATE_LABELS[dateFilter]}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {priceFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setPriceFilter('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Price: {PRICE_LABELS[priceFilter]}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {hostFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setHostFilter('all')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Host: {hostFilter === 'venue' ? 'Venues' : 'Users'}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {sortBy !== 'recommended' && (
                <button
                  type="button"
                  onClick={() => setSortBy('recommended')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Sort: {SORT_LABELS[sortBy]}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {onlyAvailable && (
                <button
                  type="button"
                  onClick={() => setOnlyAvailable(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Open Passes Only</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
              {onlyVerifiedHost && (
                <button
                  type="button"
                  onClick={() => setOnlyVerifiedHost(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-[#e11d48]"
                >
                  <span>Verified Hosts</span>
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Expandable Filters Panel (Vibe, Date, Price, Sort, Host Type & Availability) */}
          {isFiltersOpen && (
            <div
              id="party-filters-panel"
              className="pt-4 mt-2 border-t border-slate-100 space-y-5"
            >
              {/* Vibe / Category Pills with Live Matching Counts */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Party Vibe
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {['All', ...PARTY_CATEGORIES].map((cat) => {
                    const active = selectedCategory === cat;
                    const count = vibeCounts[cat] || 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        aria-pressed={active}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#e11d48] border-[#e11d48] text-white shadow-sm'
                            : count === 0
                            ? 'bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span>{cat}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full leading-none font-bold ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date, Ticket Price & Sort By Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="party-date"
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    <Calendar size={13} className="text-[#e11d48]" aria-hidden="true" />
                    <span>When</span>
                  </label>
                  <select
                    id="party-date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value as DateFilterOption)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium text-slate-800 focus:outline-none focus:border-[#e11d48]"
                  >
                    {(Object.keys(DATE_LABELS) as DateFilterOption[]).map((key) => (
                      <option key={key} value={key}>
                        {DATE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="party-price"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    Ticket Price
                  </label>
                  <select
                    id="party-price"
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value as PriceFilterOption)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium text-slate-800 focus:outline-none focus:border-[#e11d48]"
                  >
                    {(Object.keys(PRICE_LABELS) as PriceFilterOption[]).map((key) => (
                      <option key={key} value={key}>
                        {PRICE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="party-sort"
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    <ArrowUpDown size={13} className="text-[#e11d48]" aria-hidden="true" />
                    <span>Sort By</span>
                  </label>
                  <select
                    id="party-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium text-slate-800 focus:outline-none focus:border-[#e11d48]"
                  >
                    {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                      <option key={key} value={key}>
                        {SORT_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Hosted By & Availability Toggles Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Hosted By
                  </p>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setHostFilter('all')}
                      aria-pressed={hostFilter === 'all'}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                        hostFilter === 'all'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setHostFilter('venue')}
                      aria-pressed={hostFilter === 'venue'}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-all ${
                        hostFilter === 'venue'
                          ? 'bg-white text-[#e11d48] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Building2 size={13} className="shrink-0" aria-hidden="true" />
                      <span>Venues</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHostFilter('user')}
                      aria-pressed={hostFilter === 'user'}
                      className={`flex-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-all ${
                        hostFilter === 'user'
                          ? 'bg-white text-violet-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <UserCheck size={13} className="shrink-0" aria-hidden="true" />
                      <span>Hosts</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Booking &amp; Trust
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOnlyAvailable((prev) => !prev)}
                      aria-pressed={onlyAvailable}
                      className={`min-h-[46px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                        onlyAvailable
                          ? 'bg-rose-50 border-[#e11d48] text-[#e11d48]'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <Ticket size={14} aria-hidden="true" />
                      <span>Open Passes Only</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlyVerifiedHost((prev) => !prev)}
                      aria-pressed={onlyVerifiedHost}
                      className={`min-h-[46px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                        onlyVerifiedHost
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>Verified Hosts Only</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={clearNonLocationFilters}
                  className="text-xs font-semibold text-slate-500 hover:text-[#e11d48]"
                >
                  Reset filters
                </button>
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                >
                  Show {filteredParties.length} {filteredParties.length === 1 ? 'Party' : 'Parties'}
                </button>
              </div>
            </div>
          )}
        </search>
      </section>

      {/* Results */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-sm text-slate-500 font-medium">
            Showing {filteredParties.length} {filteredParties.length === 1 ? 'party' : 'parties'} ready to book
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:text-[#e11d48] hover:border-[#e11d48]/40 transition-colors"
            >
              <X size={14} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        {/* Parties Grid */}
        {filteredParties.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredParties.map((party) => (
              <PartyCard
                key={party.id}
                party={party}
                isWishlisted={wishlistIds.includes(party.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            <div className="bg-white rounded-3xl border border-[#EAEAEA] p-10 sm:p-12 text-center max-w-xl mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#e11d48] flex items-center justify-center mx-auto mb-4">
                <PartyPopper size={30} aria-hidden="true" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {selectedCity !== 'All Cities' && selectedCity !== 'All Locations'
                  ? `No nearby parties in ${selectedCity} yet`
                  : 'No parties match these filters'}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Try clearing filters, browsing all cities, or be the first to host a party here!
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Show All Cities
                </button>
                <Link
                  href="/host-party"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e11d48] text-white text-sm font-semibold hover:bg-[#be123c]"
                >
                  <Plus size={16} aria-hidden="true" />
                  Host in{' '}
                  {selectedCity !== 'All Cities' && selectedCity !== 'All Locations'
                    ? selectedCity
                    : 'Your City'}
                </Link>
              </div>
            </div>

            {nearbyOtherParties.length > 0 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                      Explore Live Parties in Other Cities
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Sorted closest to{' '}
                      {selectedCity !== 'All Cities' && selectedCity !== 'All Locations'
                        ? selectedCity
                        : preferredLocation || 'your area'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-bold text-[#e11d48] hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {nearbyOtherParties.map((party) => (
                    <PartyCard
                      key={`nearby-${party.id}`}
                      party={party}
                      isWishlisted={wishlistIds.includes(party.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Host & Venue Lead CTA Banner */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-12 sm:mt-14">
        <div className="rounded-2xl sm:rounded-[28px] bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950 text-white p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
          <div className="max-w-xl">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-rose-400">
              Venue Owners &amp; Individual Hosts
            </p>
            <h2 className="mt-2 text-xl sm:text-3xl font-extrabold text-white leading-snug">
              Throwing a party? Sell passes or book a private venue in 2 minutes.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
              List a club night, farmhouse pool bash, rooftop mixer, or private BYOB house party with instant QR passes—or request direct quotes from verified venues for private group celebrations.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            <Link
              href="/host-party"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3.5 rounded-2xl bg-white text-slate-900 hover:bg-rose-50 font-bold text-sm shrink-0 shadow-md transition-all"
            >
              <Plus size={18} className="text-[#e11d48]" aria-hidden="true" />
              <span>Create Your Party</span>
            </Link>
            <Link
              href="/event-inquiry"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/25 text-white font-semibold text-sm shrink-0 transition-all"
            >
              <Building2 size={17} className="text-rose-300" aria-hidden="true" />
              <span>Get Private Venue Quotes</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function PartiesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA]" />}>
      <PartiesPageContent />
    </Suspense>
  );
}
