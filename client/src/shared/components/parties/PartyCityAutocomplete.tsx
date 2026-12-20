'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, X } from 'lucide-react';
import { INDIA_STATES_CITIES, findStateForCity } from '@/data/parties';

export interface CityApiOption {
  name: string;
  state: string;
  coords?: { lat: number; lng: number };
  isLive?: boolean;
}

const CITY_SEARCH_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  gurgaon: 'Gurugram',
  bombay: 'Mumbai',
  calcutta: 'Kolkata',
  madras: 'Chennai',
  poona: 'Pune',
  benares: 'Varanasi',
  banaras: 'Varanasi',
  cochin: 'Kochi',
  trivandrum: 'Thiruvananthapuram',
};

const POPULAR_FALLBACK_CITIES: string[] = [
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Chandigarh',
  'Pune',
  'Jaipur',
  'Haldwani',
  'Dehradun',
  'Lucknow',
  'Goa',
  'Ahmedabad',
];

const ALL_KNOWN_INDIA_CITIES: string[] = Array.from(
  new Set([
    ...POPULAR_FALLBACK_CITIES,
    ...Object.values(INDIA_STATES_CITIES).flat(),
  ])
);

const queryCache = new Map<string, CityApiOption[]>();

interface PartyCityAutocompleteProps {
  id?: string;
  value: string;
  onSelectCity: (city: string, state?: string, coords?: { lat: number; lng: number }) => void;
  onClear?: () => void;
  allowAllCities?: boolean;
  suggestedCities?: string[];
  placeholder?: string;
  required?: boolean;
  inputClassName?: string;
}

export default function PartyCityAutocomplete({
  id = 'city-autocomplete',
  value,
  onSelectCity,
  onClear,
  allowAllCities = false,
  suggestedCities = [],
  placeholder = 'Type city name...',
  required = false,
  inputClassName = '',
}: PartyCityAutocompleteProps) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiResults, setApiResults] = useState<CityApiOption[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || trimmed.length < 2) {
      setIsLoading(false);
      return;
    }

    const lower = trimmed.toLowerCase();
    const searchTerm = CITY_SEARCH_ALIASES[lower] || trimmed;
    const cacheKey = searchTerm.toLowerCase();

    if (queryCache.has(cacheKey)) {
      setApiResults(queryCache.get(cacheKey) || []);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const deduped = new Map<string, CityApiOption & { pop: number }>();

        const addOption = (
          rawName: string,
          rawState: string,
          pop: number,
          coords?: { lat: number; lng: number }
        ) => {
          const cleanName = rawName.trim();
          if (!cleanName) return;
          const cleanState = (rawState || findStateForCity(cleanName) || '').trim();
          const key = `${cleanName.toLowerCase()}|${cleanState.toLowerCase()}`;
          const existing = deduped.get(key);
          if (!existing || pop > existing.pop) {
            deduped.set(key, {
              name: cleanName,
              state: cleanState,
              coords: coords || existing?.coords,
              pop,
            });
          }
        };

        // 1. Fast Open-Meteo India Geocoding API
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            searchTerm
          )}&count=15&language=en&format=json&countryCode=IN`,
          { signal: controller.signal }
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const list = Array.isArray(geoData?.results) ? geoData.results : [];
          for (const item of list) {
            addOption(
              String(item.name || ''),
              String(item.admin1 || ''),
              Number(item.population || 0),
              Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
                ? { lat: Number(item.latitude), lng: Number(item.longitude) }
                : undefined
            );
          }
        }

        // 2. OpenStreetMap Nominatim India fallback (helps with aliases / pincodes / small towns)
        if (deduped.size === 0) {
          const nomRes = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
              searchTerm
            )}&countrycodes=in&format=jsonv2&addressdetails=1&limit=8`,
            { signal: controller.signal }
          );
          if (nomRes.ok) {
            const nomData = await nomRes.json();
            if (Array.isArray(nomData)) {
              for (const row of nomData) {
                const addr = row?.address || {};
                const cityLabel =
                  addr.city || addr.town || addr.village || addr.state_district || row?.name || '';
                const stateLabel = addr.state || '';
                addOption(
                  String(cityLabel),
                  String(stateLabel),
                  1,
                  Number.isFinite(Number(row?.lat)) && Number.isFinite(Number(row?.lon))
                    ? { lat: Number(row.lat), lng: Number(row.lon) }
                    : undefined
                );
              }
            }
          }
        }

        const sorted = Array.from(deduped.values())
          .sort((a, b) => b.pop - a.pop || a.name.localeCompare(b.name))
          .slice(0, 10)
          .map(({ name, state, coords }) => ({ name, state, coords }));

        queryCache.set(cacheKey, sorted);
        if (!controller.signal.aborted) {
          setApiResults(sorted);
        }
      } catch {
        if (!controller.signal.aborted) {
          setApiResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, isOpen]);

  const trimmedQuery = query.trim();
  const optionsToShow: CityApiOption[] = (() => {
    const merged = new Map<string, CityApiOption>();

    const liveSet = new Set(suggestedCities.map((c) => c.toLowerCase()));
    const localPool = Array.from(
      new Set([...suggestedCities, ...(trimmedQuery.length >= 2 ? ALL_KNOWN_INDIA_CITIES : POPULAR_FALLBACK_CITIES)])
    );

    if (trimmedQuery.length === 0) {
      for (const c of localPool.slice(0, 10)) {
        const st = findStateForCity(c);
        merged.set(c.toLowerCase(), { name: c, state: st, isLive: liveSet.has(c.toLowerCase()) });
      }
      return Array.from(merged.values());
    }

    const qLower = trimmedQuery.toLowerCase();
    const aliasName = (CITY_SEARCH_ALIASES[qLower] || '').toLowerCase();

    for (const c of localPool) {
      const cLower = c.toLowerCase();
      if (cLower.includes(qLower) || (aliasName && cLower.includes(aliasName))) {
        const st = findStateForCity(c);
        merged.set(cLower, { name: c, state: st, isLive: liveSet.has(cLower) });
      }
    }

    for (const apiItem of apiResults) {
      const key = apiItem.name.toLowerCase();
      const existing = merged.get(key);
      merged.set(key, {
        ...apiItem,
        state: apiItem.state || existing?.state || '',
        isLive: liveSet.has(key) || existing?.isLive,
      });
    }

    return Array.from(merged.values()).slice(0, 10);
  })();

  const handleChoose = (item: CityApiOption) => {
    setQuery(item.name);
    setIsOpen(false);
    onSelectCity(item.name, item.state, item.coords);
  };

  const handleReset = () => {
    setQuery('');
    setApiResults([]);
    setIsOpen(false);
    if (onClear) {
      onClear();
    } else {
      onSelectCity('', '');
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <MapPin
        size={16}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#e11d48] pointer-events-none"
        aria-hidden="true"
      />
      <input
        id={id}
        type="text"
        value={query}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-autocomplete="list"
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          setIsOpen(true);
          if (!allowAllCities) {
            onSelectCity(next, findStateForCity(next.trim()));
          } else if (!next.trim() && onClear) {
            onClear();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && isOpen) {
            e.preventDefault();
            if (optionsToShow.length > 0) {
              handleChoose(optionsToShow[0]);
            } else if (trimmedQuery) {
              onSelectCity(trimmedQuery, findStateForCity(trimmedQuery));
              setIsOpen(false);
            }
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        placeholder={placeholder}
        className={`w-full pl-9 pr-9 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#e11d48] ${
          inputClassName || 'min-h-[46px] sm:min-h-[48px]'
        }`}
      />
      {isLoading ? (
        <Loader2
          size={15}
          className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400 pointer-events-none"
          aria-hidden="true"
        />
      ) : (
        query && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Clear city"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center"
          >
            <X size={13} aria-hidden="true" />
          </button>
        )
      )}

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white rounded-2xl border border-slate-200 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.16)] max-h-64 overflow-y-auto py-1.5"
        >
          {allowAllCities && (
            <button
              type="button"
              onClick={handleReset}
              className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#e11d48] hover:bg-rose-50/70 flex items-center justify-between border-b border-slate-100"
            >
              <span>All Cities (India)</span>
              {!value && <span className="text-[10px] uppercase tracking-wider">Active</span>}
            </button>
          )}

          {optionsToShow.length === 0 ? (
            <p className="px-3.5 py-3 text-xs text-slate-500">
              {isLoading ? 'Searching Indian cities...' : 'No matching city found. Keep typing...'}
            </p>
          ) : (
            optionsToShow.map((item) => {
              const active = value.trim().toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={`${item.name}-${item.state}`}
                  type="button"
                  onClick={() => handleChoose(item)}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                    active ? 'bg-rose-50 text-[#e11d48]' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    {item.state && (
                      <p className="text-[11px] text-slate-500 truncate">{item.state}</p>
                    )}
                  </div>
                  {item.isLive && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 shrink-0">
                      Live
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
