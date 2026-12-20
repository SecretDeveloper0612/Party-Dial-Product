'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import VenueCard from '@/shared/components/VenueCard';
import type { NormalizedVenueItem } from '@/shared/lib/server-seo';

interface CityCategoryListingsClientProps {
  cityName: string;
  citySlug: string;
  categorySlug: string;
  categorySingular: string;
  categoryName: string;
  localVenues: NormalizedVenueItem[];
  nearbyVenues: Array<NormalizedVenueItem & { sourceCity: string }>;
  topAreas: string[];
  currentPage: number;
  initialArea?: string;
  initialCapacity?: string;
  initialBudget?: string;
  initialFood?: string;
  initialAc?: string;
  initialSort?: string;
}

const ITEMS_PER_PAGE = 20;

export default function CityCategoryListingsClient({
  cityName,
  citySlug,
  categorySlug,
  categorySingular,
  categoryName,
  localVenues,
  nearbyVenues,
  topAreas,
  currentPage,
  initialArea = '',
  initialCapacity = '',
  initialBudget = '',
  initialFood = '',
  initialAc = '',
  initialSort = 'popular',
}: CityCategoryListingsClientProps) {
  const router = useRouter();
  const [area, setArea] = useState(initialArea);
  const [capacity, setCapacity] = useState(initialCapacity);
  const [budget, setBudget] = useState(initialBudget);
  const [food, setFood] = useState(initialFood);
  const [acOnly, setAcOnly] = useState(initialAc === 'true' || initialAc === '1');
  const [eventDate, setEventDate] = useState('');
  const [sortBy, setSortBy] = useState(initialSort || 'popular');

  const applyFilterUrl = (overrides: Partial<{
    area: string;
    capacity: string;
    budget: string;
    food: string;
    acOnly: boolean;
    sortBy: string;
    page: number;
  }>) => {
    const nextArea = overrides.area !== undefined ? overrides.area : area;
    const nextCap = overrides.capacity !== undefined ? overrides.capacity : capacity;
    const nextBudget = overrides.budget !== undefined ? overrides.budget : budget;
    const nextFood = overrides.food !== undefined ? overrides.food : food;
    const nextAc = overrides.acOnly !== undefined ? overrides.acOnly : acOnly;
    const nextSort = overrides.sortBy !== undefined ? overrides.sortBy : sortBy;
    const nextPage = overrides.page !== undefined ? overrides.page : 1;

    const params = new URLSearchParams();
    if (nextArea) params.set('area', nextArea);
    if (nextCap) params.set('capacity', nextCap);
    if (nextBudget) params.set('budget', nextBudget);
    if (nextFood) params.set('veg', nextFood);
    if (nextAc) params.set('ac', 'true');
    if (nextSort && nextSort !== 'popular') params.set('sort', nextSort);
    if (nextPage > 1) params.set('page', String(nextPage));

    const qs = params.toString();
    router.push(qs ? `/${citySlug}/${categorySlug}?${qs}` : `/${citySlug}/${categorySlug}`, {
      scroll: false,
    });
  };

  const resetFilters = () => {
    setArea('');
    setCapacity('');
    setBudget('');
    setFood('');
    setAcOnly(false);
    setEventDate('');
    setSortBy('popular');
    router.push(`/${citySlug}/${categorySlug}`, { scroll: false });
  };

  const filterList = (list: NormalizedVenueItem[]) => {
    const filtered = list.filter((v) => {
      if (area) {
        const hay = `${v.area} ${v.landmark} ${v.location}`.toLowerCase();
        if (!hay.includes(area.toLowerCase())) return false;
      }
      if (capacity) {
        const minCap = Number(capacity);
        if (Number.isFinite(minCap) && v.capacity < minCap) return false;
      }
      if (budget) {
        const [minB, maxB] = budget.split('-').map(Number);
        if (Number.isFinite(minB) && v.price > 0 && v.price < minB) return false;
        if (Number.isFinite(maxB) && maxB > 0 && v.price > maxB) return false;
      }
      if (food === 'veg') {
        if (v.perPlateVeg <= 0 && v.perPlateNonVeg > 0) return false;
      } else if (food === 'nonveg') {
        if (v.perPlateNonVeg <= 0) return false;
      }
      if (acOnly) {
        const hasAc = v.amenities.some((a) => {
          const low = a.toLowerCase();
          return low === 'ac' || low.includes('air condition');
        });
        if (!hasAc) return false;
      }
      if (eventDate && Array.isArray(v.blockedDates) && v.blockedDates.includes(eventDate)) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => (a.price || 999999) - (b.price || 999999));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else if (sortBy === 'capacity_desc') {
      sorted.sort((a, b) => b.capacity - a.capacity);
    } else if (sortBy === 'rating_desc') {
      sorted.sort((a, b) => b.rating - a.rating);
    }
    return sorted;
  };

  const filteredLocal = useMemo(
    () => filterList(localVenues),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [localVenues, area, capacity, budget, food, acOnly, eventDate, sortBy]
  );

  const filteredNearby = useMemo(
    () => filterList(nearbyVenues) as Array<NormalizedVenueItem & { sourceCity: string }>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nearbyVenues, area, capacity, budget, food, acOnly, eventDate, sortBy]
  );

  const hasActiveFilter = Boolean(area || capacity || budget || food || acOnly || eventDate || (sortBy && sortBy !== 'popular'));
  const totalPages = Math.max(1, Math.ceil(filteredLocal.length / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedLocal = filteredLocal.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const mapToCardVenue = (v: NormalizedVenueItem) => ({
    id: v.id,
    name: v.name,
    location: v.location,
    city: v.city,
    type: v.venueType,
    capacity: v.capacity,
    price: v.price,
    rating: v.rating,
    reviews: v.reviews,
    img: v.img,
    images: v.photos,
    popular: v.popular,
    verified: v.verified,
    isNew: false,
    bestValue: v.price > 0 && v.price <= 1200,
    amenities: v.amenities,
    categories: v.eventTypes,
    foodTypes: [
      ...(v.perPlateVeg > 0 ? ['Veg'] : []),
      ...(v.perPlateNonVeg > 0 ? ['Non-Veg'] : []),
    ],
    canonicalPath: v.canonicalPath,
    altCategoryLabel: categorySingular,
  });

  return (
    <div className="space-y-8">
      {/* Filter Controls */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <SlidersHorizontal size={15} className="text-pd-pink" />
            <span>Filter {categoryName} in {cityName}</span>
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-pd-red hover:underline cursor-pointer"
            >
              <X size={13} /> Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <input
            type="date"
            aria-label="Filter by available event date"
            min={new Date().toISOString().split('T')[0]}
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink cursor-pointer"
          />
          <select
            aria-label="Filter by area"
            value={area}
            onChange={(e) => {
              const val = e.target.value;
              setArea(val);
              applyFilterUrl({ area: val, page: 1 });
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink"
          >
            <option value="">All Areas</option>
            {topAreas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>

          <select
            aria-label="Filter by minimum capacity"
            value={capacity}
            onChange={(e) => {
              const val = e.target.value;
              setCapacity(val);
              applyFilterUrl({ capacity: val, page: 1 });
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink"
          >
            <option value="">Any Capacity</option>
            <option value="50">50+ Guests</option>
            <option value="100">100+ Guests</option>
            <option value="200">200+ Guests</option>
            <option value="300">300+ Guests</option>
            <option value="500">500+ Guests</option>
            <option value="1000">1000+ Guests</option>
          </select>

          <select
            aria-label="Filter by per-plate budget"
            value={budget}
            onChange={(e) => {
              const val = e.target.value;
              setBudget(val);
              applyFilterUrl({ budget: val, page: 1 });
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink"
          >
            <option value="">Any Budget</option>
            <option value="0-1000">Under ₹1,000 / plate</option>
            <option value="1000-2000">₹1,000 – ₹2,000</option>
            <option value="2000-100000">Premium ₹2,000+</option>
          </select>

          <select
            aria-label="Filter by menu preference"
            value={food}
            onChange={(e) => {
              const val = e.target.value;
              setFood(val);
              applyFilterUrl({ food: val, page: 1 });
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink"
          >
            <option value="">Veg &amp; Non-Veg</option>
            <option value="veg">Veg Menu Available</option>
            <option value="nonveg">Non-Veg Menu Available</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const next = !acOnly;
              setAcOnly(next);
              applyFilterUrl({ acOnly: next, page: 1 });
            }}
            className={`h-10 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              acOnly
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
            }`}
          >
            AC Only
          </button>

          <select
            aria-label="Sort venues"
            value={sortBy}
            onChange={(e) => {
              const val = e.target.value;
              setSortBy(val);
              applyFilterUrl({ sortBy: val, page: 1 });
            }}
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-pd-pink"
          >
            <option value="popular">Sort: Popular &amp; Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="capacity_desc">Capacity: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Primary City Listings */}
      {paginatedLocal.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Top {categoryName} in {cityName}
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Showing {paginatedLocal.length} of {filteredLocal.length} in {cityName}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedLocal.map((v, idx) => (
              <VenueCard key={v.id} index={idx} venue={mapToCardVenue(v)} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-2 pt-4">
              {safePage > 1 && (
                <Link
                  href={safePage - 1 === 1 ? `/${citySlug}/${categorySlug}` : `/${citySlug}/${categorySlug}?page=${safePage - 1}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-pd-pink"
                >
                  <ChevronLeft size={14} /> Prev
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={p === 1 ? `/${citySlug}/${categorySlug}` : `/${citySlug}/${categorySlug}?page=${p}`}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    p === safePage
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-pd-pink'
                  }`}
                >
                  {p}
                </Link>
              ))}
              {safePage < totalPages && (
                <Link
                  href={`/${citySlug}/${categorySlug}?page=${safePage + 1}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-pd-pink"
                >
                  Next <ChevronRight size={14} />
                </Link>
              )}
            </nav>
          )}
        </div>
      )}

      {/* Nearby Backfill (when local listings are 0-4) */}
      {filteredNearby.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">
              {paginatedLocal.length === 0
                ? `Top ${categoryName} Near ${cityName}`
                : `More ${categoryName} Near ${cityName}`}
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Serving {cityName} &amp; neighboring cities
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNearby.slice(0, 6).map((v, idx) => (
              <VenueCard key={v.id} index={idx} venue={mapToCardVenue(v)} />
            ))}
          </div>
        </div>
      )}

      {paginatedLocal.length === 0 && filteredNearby.length === 0 && (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            No {categoryName.toLowerCase()} matched your selected filters in {cityName}
          </h3>
          <p className="text-sm text-slate-500 mb-5">
            Reset filters or submit a free inquiry and our local team will arrange matching venue quotes for your date.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <Link
              href={`/event-inquiry?city=${encodeURIComponent(cityName)}&category=${encodeURIComponent(categoryName)}`}
              className="px-5 py-2.5 rounded-xl pd-gradient text-white text-xs font-semibold"
            >
              Get Free Quotes
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
