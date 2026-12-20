'use client';

import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import MinimalVenueCard from '@/shared/components/MinimalVenueCard';
import {
  MapPin,
  Filter,
  X,
  ArrowRight,
  HelpCircle,
  Search,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react';
import { useState, useMemo, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

const NEARBY_CITIES: Record<string, string[]> = {
  haldwani: ['kathgodam', 'rudrapur', 'nainital', 'lalkuan', 'bhimtal', 'pantnagar'],
  'delhi-ncr': ['delhi', 'new delhi', 'gurugram', 'gurgaon', 'noida', 'greater noida', 'faridabad', 'ghaziabad'],
  'delhi ncr': ['delhi', 'new delhi', 'gurugram', 'gurgaon', 'noida', 'greater noida', 'faridabad', 'ghaziabad'],
  delhi: ['new delhi', 'gurugram', 'gurgaon', 'noida', 'faridabad', 'ghaziabad'],
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  gurgaon: ['gurugram'],
  gurugram: ['gurgaon'],
  bombay: ['mumbai'],
  mumbai: ['bombay', 'navi mumbai', 'thane'],
};

const NAV_CATEGORY_VENUE_MAP: Record<string, string[]> = {
  'banquet halls': ['Banquet Hall', 'Party Hall', 'Conference Hall'],
  'marriage gardens': ['Marriage Garden', 'Party Lawn', 'Lawn'],
  farmhouses: ['Farmhouse', 'Villa'],
  'hotels & resorts': ['Hotel', 'Resort', 'Heritage Hotel', 'Boutique Resort'],
  'cafes & restaurants': ['Cafe', 'Café', 'Restaurant'],
  'rooftops & lounges': ['Rooftop Venue', 'Club Lounge', 'Lounge'],
  'rooftop venues': ['Rooftop Venue'],
  'lounges & clubs': ['Club Lounge'],
  'heritage palaces': ['Heritage Hotel'],
  'boutique villas': ['Villa'],
  'convention centers': ['Conference Hall'],
  'lawn & courtyard': ['Party Lawn', 'Marriage Garden', 'Lawn'],
  'party halls': ['Banquet Hall', 'Party Hall', 'Club Lounge', 'Rooftop Venue'],
};

const NAV_CATEGORY_EVENT_MAP: Record<string, string> = {
  'wedding venues': 'Wedding Events',
  'destination wedding': 'Wedding Events',
  'birthday venues': 'Birthday Party',
  'birthday party venues': 'Birthday Party',
  'corporate venues': 'Corporate Events',
  'corporate event venues': 'Corporate Events',
};

const DEFAULT_UK_CITIES = [
  'Haldwani-263139',
  'Kathgodam-263126',
  'Lalkuan-263131',
  'Mukhani-263139',
  'Kaladhungi-263140',
  'Bhowali-263132',
  'Nainital-263001',
  'Damuadhunga-263126',
  'Dahariya-263139',
  'Lamachaur-263139',
  'Kamaluaganja-263139',
  'Ramnagar-244715',
  'Rudrapur-263153',
  'Kashipur-244713',
];

const FILTER_CONFIG = {
  eventTypes: [
    'Birthday Party',
    'Wedding Events',
    'Pre-Wedding Events',
    'Anniversary Party',
    'Corporate Events',
    'Kitty Party',
    'Family Functions',
    'Festival Parties',
    'Social Gatherings',
    'Kids Parties',
    'Bachelor / Bachelorette Party',
    'Housewarming Party',
    'Baby Shower',
    'Engagement Ceremony',
    'Entertainment / Theme Parties',
  ],
  venueTypes: [
    'Banquet Hall',
    'Hotel',
    'Resort',
    'Party Lawn',
    'Restaurant',
    'Farmhouse',
    'Rooftop Venue',
    'Conference Hall',
    'Club Lounge',
    'Marriage Garden',
    'Heritage Hotel',
    'Villa',
    'Boutique Resort',
  ],
  amenities: [
    'Parking Available',
    'Catering Available',
    'In-house Decoration',
    'DJ or Music System',
    'Air Conditioned Hall',
    'Outdoor Lawn',
    'Bridal Room',
    'Guest Rooms',
    'Power Backup',
    'Wheelchair Accessible',
  ],
};

export interface VenuesListingSeoPreset {
  h1?: string;
  intro?: string;
  cityNames?: string[];
  venueTypes?: string[];
  eventType?: string;
  capacity?: number;
  amenities?: string[];
  searchQuery?: string;
  faqs?: Array<{ question: string; answer: string }>;
  buyerTips?: string[];
  popularAreas?: Array<{ label: string; href: string }>;
  nearbyLinks?: Array<{ label: string; href: string }>;
  otherCategoryLinks?: Array<{ label: string; href: string }>;
  relatedKeywords?: string[];
  inquiryHref?: string;
  cityLabel?: string;
}

export interface VenuesListingViewProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialVenues?: any[];
  seoPreset?: VenuesListingSeoPreset;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractBlockedDatesFromRaw(doc: any): string[] {
  let rawList: unknown[] = Array.isArray(doc?.blockedDates) ? doc.blockedDates : [];
  if (rawList.length === 0 && doc?.packages) {
    try {
      const pkg = typeof doc.packages === 'string' ? JSON.parse(doc.packages) : doc.packages;
      if (pkg && typeof pkg === 'object' && !Array.isArray(pkg) && Array.isArray(pkg.blockedDates)) {
        rawList = pkg.blockedDates;
      }
    } catch {}
  }
  const set = new Set<string>();
  for (const item of rawList) {
    const raw =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object'
          ? String((item as Record<string, unknown>).date || '')
          : '';
    const clean = raw.trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) set.add(clean);
  }
  return Array.from(set).sort();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAnyInitialVenue(v: any) {
  return {
    id: v.id || v.$id,
    name: v.name || v.venueName || 'Unnamed Venue',
    location: v.location || v.area || v.landmark || v.city || 'Uttarakhand',
    city: v.city || 'Uttarakhand',
    type: v.type || v.venueType || 'Banquet Hall',
    capacity: Number(v.capacity) || 500,
    price: typeof v.price === 'number' && v.price > 0 ? v.price : v.perPlateVeg ? Number(v.perPlateVeg) : null,
    pincode: String(v.pincode || ''),
    rating: Number(v.rating) || 0,
    reviews: Number(v.reviews) || 0,
    img: v.img || (Array.isArray(v.photos) && v.photos[0]) || '',
    images:
      Array.isArray(v.images) && v.images.length > 0
        ? v.images
        : Array.isArray(v.photos) && v.photos.length > 0
        ? v.photos
        : v.img
        ? [v.img]
        : [],
    verified: v.verified !== false,
    popular: Boolean(v.popular),
    isNew: Boolean(v.isNew),
    bestValue: true,
    amenities: Array.isArray(v.amenities) && v.amenities.length > 0 ? v.amenities : ['AC Hall', 'Parking'],
    categories:
      Array.isArray(v.categories) && v.categories.length > 0
        ? v.categories
        : Array.isArray(v.eventTypes) && v.eventTypes.length > 0
        ? v.eventTypes
        : ['Wedding'],
    foodTypes:
      Array.isArray(v.foodTypes) && v.foodTypes.length > 0
        ? v.foodTypes
        : [
            ...(v.perPlateVeg ? ['Veg'] : []),
            ...(v.perPlateNonVeg ? ['Non-Veg'] : []),
            ...(!v.perPlateVeg && !v.perPlateNonVeg ? ['Veg'] : []),
          ],
    isPaid: Boolean(v.isPaid),
    profileComplete: v.profileComplete !== false,
    subscriptionPlan: v.subscriptionPlan || 'free',
    createdAt: v.createdAt || '',
    blockedDates: extractBlockedDatesFromRaw(v),
    canonicalPath: v.canonicalPath,
  };
}

function VenuesContent({ initialVenues, seoPreset }: VenuesListingViewProps) {
  const searchParams = useSearchParams();
  const [selectedCities, setSelectedCities] = useState<string[]>(seoPreset?.cityNames || []);
  const [locationSearchQuery, setLocationSearchQuery] = useState(seoPreset?.searchQuery || '');
  const [selectedEvent, setSelectedEvent] = useState<string>(seoPreset?.eventType || '');
  const [selectedVenueTypes, setSelectedVenueTypes] = useState<string[]>(
    seoPreset?.venueTypes || []
  );
  const [budgetRange, setBudgetRange] = useState({ min: 0, max: 10000 });
  const [selectedCapacity, setSelectedCapacity] = useState<number>(seoPreset?.capacity || 0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    seoPreset?.amenities || []
  );
  const [foodPreference, setFoodPreference] = useState<string | null>(null);
  const [minRating] = useState<number>(0);
  const [wishlistOnly, setWishlistOnly] = useState<boolean>(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [quickFilters, setQuickFilters] = useState({
    verified: false,
    popular: false,
    bestValue: false,
    newlyAdded: false,
  });
  const [sortBy, setSortBy] = useState('Popularity');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  const [liveVenues, setLiveVenues] = useState(() =>
    Array.isArray(initialVenues) ? initialVenues.map(mapAnyInitialVenue) : []
  );
  const [isLoadingVenues, setIsLoadingVenues] = useState(
    !(Array.isArray(initialVenues) && initialVenues.length > 0)
  );

  // Sync URL query params WITHOUT clearing SSR SEO presets unless explicit query params exist
  useEffect(() => {
    const aiQuery = searchParams.get('aiQuery');
    if (aiQuery) {
      const q = aiQuery.toLowerCase();
      const matchedCities: string[] = [];
      const ALL_CITIES = [
        ...DEFAULT_UK_CITIES,
        'Delhi',
        'Mumbai',
        'Bangalore',
        'Pune',
        'Hyderabad',
        'Chennai',
        'Kolkata',
        'Ahmedabad',
        'Jaipur',
        'Chandigarh',
        'Lucknow',
        'Noida',
        'Gurugram',
        'Dehradun',
        'Agra',
        'Goa',
      ];
      ALL_CITIES.forEach((city) => {
        if (q.includes(city.split('-')[0].toLowerCase())) matchedCities.push(city);
      });
      if (matchedCities.length > 0) setSelectedCities(matchedCities);

      const matchedEvent = FILTER_CONFIG.eventTypes.find((e) => {
        const parts = e.toLowerCase().split(' ');
        return parts.length > 0 && q.includes(parts[0]);
      });
      if (matchedEvent) setSelectedEvent(matchedEvent);

      const capacityMatch = q.match(/(\d+)\s*(pax|guest|people)/);
      if (capacityMatch) setSelectedCapacity(parseInt(capacityMatch[1], 10));

      const matchedVenueTypes = FILTER_CONFIG.venueTypes.filter((vType) =>
        q.includes(vType.toLowerCase())
      );
      if (matchedVenueTypes.length > 0) setSelectedVenueTypes(matchedVenueTypes);
    }

    const qParam = searchParams.get('q');
    const cityParam = searchParams.get('city');
    const locationParam = searchParams.get('location');
    const areaParam = searchParams.get('area');
    const typeParam = searchParams.get('type');
    const eventTypeParam = searchParams.get('eventType');
    const categoryParam = searchParams.get('category');
    const capacityParam = searchParams.get('capacity');
    const budgetParam = searchParams.get('budget');
    const vegParam = searchParams.get('veg');
    const acParam = searchParams.get('ac');
    const sortParam = searchParams.get('sort');
    const amenitiesParam = searchParams.get('amenities');
    const dateParam = searchParams.get('date');

    if (qParam !== null) setLocationSearchQuery(qParam);
    if (areaParam) setLocationSearchQuery(areaParam);

    const rawLoc = cityParam || locationParam;
    if (rawLoc) {
      setSelectedCities(rawLoc.split(',').map((s) => s.trim()).filter(Boolean));
    }

    if (eventTypeParam) {
      setSelectedEvent(eventTypeParam);
    } else if (typeParam) {
      const matched = FILTER_CONFIG.eventTypes.find(
        (e) => e.toLowerCase().replace(/\s+/g, '-') === typeParam.toLowerCase()
      );
      if (matched) setSelectedEvent(matched);
    } else if (categoryParam && NAV_CATEGORY_EVENT_MAP[categoryParam.toLowerCase()]) {
      setSelectedEvent(NAV_CATEGORY_EVENT_MAP[categoryParam.toLowerCase()]);
    }

    if (categoryParam) {
      const lowerCat = categoryParam.toLowerCase();
      if (NAV_CATEGORY_VENUE_MAP[lowerCat]) {
        setSelectedVenueTypes(NAV_CATEGORY_VENUE_MAP[lowerCat]);
      } else if (!NAV_CATEGORY_EVENT_MAP[lowerCat]) {
        const matchedVType = FILTER_CONFIG.venueTypes.find(
          (vt) =>
            vt.toLowerCase() === lowerCat ||
            `${vt.toLowerCase()}s` === lowerCat ||
            lowerCat.includes(vt.toLowerCase())
        );
        setSelectedVenueTypes(matchedVType ? [matchedVType] : [categoryParam]);
      }
    }

    if (capacityParam) {
      const capNums = capacityParam.replace(/,/g, '').match(/\d+/g);
      if (capNums && capNums.length > 0) {
        const minCap = parseInt(capNums[0], 10);
        if (!Number.isNaN(minCap)) {
          setSelectedCapacity(capacityParam.toLowerCase().includes('up to') ? 0 : minCap);
        }
      }
    }

    if (budgetParam) {
      const [bMin, bMax] = budgetParam.split('-').map((n) => parseInt(n, 10));
      if (!Number.isNaN(bMin) || !Number.isNaN(bMax)) {
        setBudgetRange({
          min: !Number.isNaN(bMin) ? bMin : 0,
          max: !Number.isNaN(bMax) ? bMax : 10000,
        });
      }
    }

    if (vegParam === 'true') setFoodPreference('Veg');
    if (acParam === 'true') {
      setSelectedAmenities((prev) =>
        prev.includes('Air Conditioned Hall') ? prev : [...prev, 'Air Conditioned Hall']
      );
    }
    if (amenitiesParam) {
      setSelectedAmenities(amenitiesParam.split(',').map((a) => a.trim()).filter(Boolean));
    }
    if (sortParam) {
      setSortBy(sortParam);
    }
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam.trim())) {
      setSelectedDate(dateParam.trim());
    }
  }, [searchParams]);

  useEffect(() => {
    setWishlistOnly(searchParams.get('wishlist') === 'true');
  }, [searchParams]);

  useEffect(() => {
    const syncWishlist = () => {
      try {
        const raw = localStorage.getItem('partydial_wishlist');
        const list = raw ? JSON.parse(raw) : [];
        setWishlistIds(Array.isArray(list) ? list : []);
      } catch {
        setWishlistIds([]);
      }
    };
    syncWishlist();
    window.addEventListener('wishlist-change', syncWishlist);
    return () => window.removeEventListener('wishlist-change', syncWishlist);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCities,
    selectedEvent,
    selectedVenueTypes,
    budgetRange,
    selectedCapacity,
    selectedAmenities,
    foodPreference,
    minRating,
    quickFilters,
    sortBy,
    selectedDate,
  ]);

  // --- FETCH LIVE VENUES & REALTIME SYNC ---
  useEffect(() => {
    let unsubscribe: () => void;
    let isMounted = true;

    const setupLiveVenues = async () => {
      try {
        const { client, DATABASE_ID, VENUES_COLLECTION_ID } = await import('@/lib/appwrite');

        const fetchVenues = async () => {
          try {
            const envBase =
              process.env.NEXT_PUBLIC_SERVER_URL ||
              'https://party-dial-product-server.onrender.com/api';
            const base =
              typeof window !== 'undefined' && envBase.includes('localhost')
                ? envBase.replace('localhost', window.location.hostname)
                : envBase;
            const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
            const response = await fetch(`${baseUrl}/venues`);
            const result = await response.json();

            if (result.status === 'success' && isMounted) {
              const { getAppwriteImageUrl, parsePhotos } = await import('@/shared/utils/image');
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const mapped = result.data.map((doc: any) => {
                const photos = parsePhotos(doc.photos);
                let sub = doc.subscriptionPlan || 'free';

                if (sub === 'trial_30') {
                  const createdAt = doc.$createdAt ? new Date(doc.$createdAt).getTime() : Date.now();
                  if (Date.now() - createdAt > 30 * 24 * 60 * 60 * 1000) {
                    sub = 'free';
                  }
                }

                const hasPaidPlan = sub && sub !== 'free' && sub !== 'None' && sub !== '';
                const isSubscriptionActive =
                  hasPaidPlan &&
                  (!doc.subscriptionExpiry || new Date(doc.subscriptionExpiry) > new Date());

                const hasName = !!(
                  doc.venueName &&
                  doc.venueName.trim() &&
                  doc.venueName.trim() !== 'Unnamed Venue'
                );
                const hasPhotos = photos.length > 0;
                const hasCapacity = !!(doc.capacity && parseInt(doc.capacity) > 0);
                const profileComplete = hasName && hasPhotos && hasCapacity;

                const venueRating = parseFloat(doc.rating) || 0;

                return {
                  id: doc.$id,
                  name: doc.venueName || 'Unnamed Venue',
                  location: doc.landmark || doc.city || 'India',
                  city: doc.city || 'Delhi',
                  type: doc.venueType || 'Banquet Hall',
                  capacity: parseInt(doc.capacity) || 500,
                  price: doc.perPlateVeg ? parseFloat(doc.perPlateVeg) : null,
                  pincode: doc.pincode?.toString() || '',
                  rating: venueRating,
                  reviews: doc.totalReviews || 0,
                  img: photos.length > 0 ? getAppwriteImageUrl(photos[0]?.id || photos[0]) : '',
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  images: photos.map((p: any) => getAppwriteImageUrl(p?.id || p)),
                  verified: doc.isVerified || false,
                  popular: doc.status === 'active',
                  isNew: doc.$createdAt
                    ? Date.now() - new Date(doc.$createdAt).getTime() < 7 * 24 * 60 * 60 * 1000
                    : false,
                  bestValue: true,
                  amenities: (() => {
                    if (Array.isArray(doc.amenities)) return doc.amenities;
                    if (typeof doc.amenities === 'string' && doc.amenities.trim()) {
                      try {
                        const parsed = JSON.parse(doc.amenities);
                        if (Array.isArray(parsed)) return parsed;
                      } catch {
                        return doc.amenities.split(',').map((s: string) => s.trim()).filter(Boolean);
                      }
                    }
                    return ['AC Hall', 'Parking'];
                  })(),
                  categories: (() => {
                    if (Array.isArray(doc.eventTypes)) return doc.eventTypes;
                    if (typeof doc.eventTypes === 'string' && doc.eventTypes.trim()) {
                      try {
                        const parsed = JSON.parse(doc.eventTypes);
                        if (Array.isArray(parsed)) return parsed;
                      } catch {
                        return doc.eventTypes.split(',').map((s: string) => s.trim()).filter(Boolean);
                      }
                    }
                    return ['Wedding'];
                  })(),
                  foodTypes: (() => {
                    let parsed: string[] = [];
                    if (Array.isArray(doc.foodTypes)) {
                      parsed = doc.foodTypes;
                    } else if (typeof doc.foodTypes === 'string' && doc.foodTypes.trim()) {
                      try {
                        const arr = JSON.parse(doc.foodTypes);
                        if (Array.isArray(arr)) parsed = arr;
                      } catch {
                        parsed = doc.foodTypes.split(',').map((s: string) => s.trim()).filter(Boolean);
                      }
                    }
                    if (!Array.isArray(parsed) || parsed.length === 0) {
                      parsed = [];
                      if (doc.perPlateVeg) parsed.push('Veg');
                      if (doc.perPlateNonVeg) parsed.push('Non-Veg');
                      if (parsed.length === 0) parsed.push('Veg');
                    }
                    return parsed;
                  })(),
                  isPaid: !!isSubscriptionActive,
                  profileComplete,
                  subscriptionPlan: sub,
                  createdAt: doc.$createdAt || '',
                  blockedDates: extractBlockedDatesFromRaw(doc),
                };
              });
              setLiveVenues(mapped);
            }
          } catch (err) {
            console.error('Fetch error:', err);
          } finally {
            if (isMounted) setIsLoadingVenues(false);
          }
        };

        if (!Array.isArray(initialVenues) || initialVenues.length === 0) {
          await fetchVenues();
        } else {
          setTimeout(() => {
            if (isMounted) fetchVenues();
          }, 4000);
        }

        setTimeout(() => {
          if (!isMounted) return;
          const sub = client.subscribe(
            `databases.${DATABASE_ID}.collections.${VENUES_COLLECTION_ID}.documents`,
            () => {
              fetchVenues();
            }
          );
          unsubscribe = () => sub();
        }, 3500);
      } catch (err) {
        console.error('Failed to setup live venues:', err);
        if (isMounted) setIsLoadingVenues(false);
      }
    };

    setupLiveVenues();

    return () => {
      isMounted = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // --- FILTER LOGIC ---
  const filteredVenues = useMemo(() => {
    return liveVenues
      .filter((venue) => {
        if (!venue.verified) return false;
        if (wishlistOnly && !wishlistIds.includes(venue.id)) return false;

        if (locationSearchQuery.trim()) {
          const queryTokens = locationSearchQuery.toLowerCase().trim().split(/\s+/);
          const venueName = (venue.name || '').toLowerCase();
          const venueCity = (venue.city || '').toLowerCase();
          const venueLoc = (venue.location || '').toLowerCase();
          const venueType = (venue.type || '').toLowerCase();
          const venuePin = (venue.pincode || '').toLowerCase();
          const venueCats = Array.isArray(venue.categories)
            ? venue.categories.join(' ').toLowerCase()
            : '';
          const haystack = `${venueName} ${venueCity} ${venueLoc} ${venueType} ${venuePin} ${venueCats}`;

          const hasMatch = queryTokens.every((rawToken) => {
            const singular =
              rawToken.length > 3 && rawToken.endsWith('s') ? rawToken.slice(0, -1) : rawToken;
            return haystack.includes(rawToken) || haystack.includes(singular);
          });

          if (!hasMatch) return false;
        }

        if (selectedCities.length > 0) {
          const venuePincode = (venue.pincode || '').toLowerCase();
          const venueCity = (venue.city || '').toLowerCase();
          const venueLoc = (venue.location || '').toLowerCase();

          const hasMatch = selectedCities.some((sq) => {
            const query = sq.toLowerCase().trim();
            const parts = query.split('-');
            const possiblePin =
              parts.length > 1 && /^\d{5,6}$/.test(parts[1].trim()) ? parts[1].trim() : null;
            const pincodeInQuery = possiblePin || (/^\d{6}$/.test(query) ? query : null);
            const cityInQuery = possiblePin ? parts[0].trim() : query;

            if (pincodeInQuery && venuePincode === pincodeInQuery) return true;
            if (
              venueCity.includes(cityInQuery) ||
              (cityInQuery.includes(venueCity) && venueCity.length > 0) ||
              venueLoc.includes(cityInQuery) ||
              venuePincode.includes(query)
            ) {
              return true;
            }

            const nearby = NEARBY_CITIES[query] || NEARBY_CITIES[cityInQuery];
            if (nearby && nearby.some((nc) => venueCity.includes(nc) || venueLoc.includes(nc))) {
              return true;
            }

            return false;
          });

          if (!hasMatch) return false;
        }

        if (selectedEvent) {
          if (!venue.categories || !Array.isArray(venue.categories) || venue.categories.length === 0) {
            return false;
          }
          const evLower = selectedEvent.toLowerCase().replace(/\s+(events?|party)$/, '');
          const hasMatch = venue.categories.some((c: string) => {
            const cLower = c.toLowerCase().trim();
            if (!cLower) return false;
            return (
              cLower.includes(selectedEvent.toLowerCase()) ||
              selectedEvent.toLowerCase().includes(cLower) ||
              cLower.includes(evLower)
            );
          });
          if (!hasMatch) return false;
        }

        if (selectedVenueTypes.length > 0) {
          const vTypeLower = (venue.type || '').toLowerCase().trim();
          if (!vTypeLower) return false;
          const vTypeTokens = vTypeLower
            .split(',')
            .map((t: string) => t.trim())
            .filter(Boolean);
          const typeMatched = selectedVenueTypes.some((sel) => {
            const selLower = sel.toLowerCase().trim();
            const selSingular = selLower.endsWith('s') ? selLower.slice(0, -1) : selLower;
            return vTypeTokens.some(
              (token: string) =>
                token === selLower || token.includes(selSingular) || selLower.includes(token)
            );
          });
          if (!typeMatched) return false;
        }

        if (venue.price !== null) {
          if (venue.price < budgetRange.min || venue.price > budgetRange.max) return false;
        }
        if (venue.capacity < selectedCapacity) return false;

        const venueAmenities = Array.isArray(venue.amenities) ? venue.amenities : [];
        if (
          selectedAmenities.length > 0 &&
          !selectedAmenities.every((reqAmenity) => {
            const needle = reqAmenity.toLowerCase().split('/')[0].trim();
            return venueAmenities.some(
              (va: string) =>
                va.toLowerCase().includes(needle) || needle.includes(va.toLowerCase())
            );
          })
        ) {
          return false;
        }

        const venueFoodTypes = Array.isArray(venue.foodTypes) ? venue.foodTypes : [];
        if (foodPreference && foodPreference !== 'Both' && !venueFoodTypes.includes(foodPreference))
          return false;

        if (venue.rating < minRating) return false;
        if (quickFilters.verified && !venue.verified) return false;
        if (quickFilters.popular && !venue.popular) return false;
        if (quickFilters.bestValue && !venue.bestValue) return false;
        if (quickFilters.newlyAdded && !venue.isNew) return false;
        if (
          selectedDate &&
          Array.isArray(venue.blockedDates) &&
          venue.blockedDates.includes(selectedDate)
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Price: Low to High') {
          const aPrice = a.price ?? Number.POSITIVE_INFINITY;
          const bPrice = b.price ?? Number.POSITIVE_INFINITY;
          return aPrice - bPrice;
        }
        if (sortBy === 'Price: High to Low') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'Top Rated') return (b.rating || 0) - (a.rating || 0);
        return (b.popular ? 1 : 0) - (a.popular ? 1 : 0);
      });
  }, [
    liveVenues,
    wishlistOnly,
    wishlistIds,
    locationSearchQuery,
    selectedCities,
    selectedEvent,
    selectedVenueTypes,
    budgetRange,
    selectedCapacity,
    selectedAmenities,
    foodPreference,
    minRating,
    quickFilters,
    sortBy,
    selectedDate,
  ]);

  // Deterministic ranking for SSR/client hydration safety
  const rankedVenues = useMemo(() => {
    const premium = filteredVenues.filter((v) => v.isPaid === true && v.profileComplete === true);
    const others = filteredVenues.filter(
      (v) => !(v.isPaid === true && v.profileComplete === true)
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sortGroup = (venues: any[]) => {
      const withImage = venues.filter((v) => v.img || (v.images && v.images.length > 0));
      const withoutImage = venues.filter((v) => !(v.img || (v.images && v.images.length > 0)));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const applySort = (arr: any[]) => {
        if (sortBy === 'Price: Low to High') {
          return [...arr].sort(
            (a, b) =>
              (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY)
          );
        }
        if (sortBy === 'Price: High to Low')
          return [...arr].sort((a, b) => (b.price || 0) - (a.price || 0));
        if (sortBy === 'Top Rated')
          return [...arr].sort((a, b) => (b.rating || 0) - (a.rating || 0));
        return [...arr].sort((a, b) => {
          const scoreA = (a.rating || 0) + (a.reviews > 0 ? 100 : 0) + (a.isPaid ? 50 : 0);
          const scoreB = (b.rating || 0) + (b.reviews > 0 ? 100 : 0) + (b.isPaid ? 50 : 0);
          return scoreB - scoreA;
        });
      };

      return [...applySort(withImage), ...applySort(withoutImage)];
    };

    return {
      premium: sortGroup(premium),
      others: sortGroup(others),
    };
  }, [filteredVenues, sortBy]);

  const clearFilters = () => {
    setSelectedCities([]);
    setSelectedEvent('');
    setSelectedVenueTypes([]);
    setBudgetRange({ min: 0, max: 10000 });
    setSelectedCapacity(0);
    setSelectedAmenities([]);
    setFoodPreference(null);
    setLocationSearchQuery('');
    setSelectedDate('');
    setQuickFilters({ verified: false, popular: false, bestValue: false, newlyAdded: false });
  };

  const toggleCityFilter = (cityLabel: string) => {
    setSelectedCities((prev) =>
      prev.includes(cityLabel) ? prev.filter((c) => c !== cityLabel) : [...prev, cityLabel]
    );
  };

  const toggleVenueTypeFilter = (typeLabel: string) => {
    setSelectedVenueTypes((prev) =>
      prev.includes(typeLabel) ? prev.filter((t) => t !== typeLabel) : [...prev, typeLabel]
    );
  };

  const toggleAmenityFilter = (amenityLabel: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenityLabel)
        ? prev.filter((a) => a !== amenityLabel)
        : [...prev, amenityLabel]
    );
  };

  const allCombinedVenues = useMemo(() => {
    const premiumWithFlag = rankedVenues.premium.map((v) => ({ ...v, isPremium: true }));
    const othersWithFlag = rankedVenues.others.map((v) => ({ ...v, isPremium: false }));
    return [...premiumWithFlag, ...othersWithFlag];
  }, [rankedVenues]);

  const totalPages = Math.ceil(allCombinedVenues.length / ITEMS_PER_PAGE);
  const paginatedVenues = allCombinedVenues.slice(0, currentPage * ITEMS_PER_PAGE);

  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loadMoreRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && currentPage < totalPages) {
          setCurrentPage((prev) => prev + 1);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [currentPage, totalPages]);

  const FILTER_LOCATION_OPTIONS = [
    'Haldwani',
    'Dehradun',
    'Nainital',
    'Haridwar',
    'Rishikesh',
    'Rudrapur',
    'Kashipur',
    'Ramnagar',
    'Mussoorie',
    'Roorkee',
  ];

  const CAPACITY_STEPS = [
    { label: 'Any', value: 0 },
    { label: '50+', value: 50 },
    { label: '100+', value: 100 },
    { label: '200+', value: 200 },
    { label: '500+', value: 500 },
    { label: '1000+', value: 1000 },
  ];

  const FOOD_OPTIONS = [
    { label: 'Any', value: null as string | null },
    { label: 'Veg', value: 'Veg' },
    { label: 'Non-Veg', value: 'Non-Veg' },
    { label: 'Both', value: 'Both' },
  ];

  const filterFormUI = (
    <div className="space-y-6 text-slate-900">
      <div className="space-y-2.5">
        <p className="text-sm font-bold text-slate-900">Event Date (Availability)</p>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <CalendarDays size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="date"
              aria-label="Filter venues available on event date"
              min={new Date().toISOString().split('T')[0]}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 outline-none focus:border-[#e11d48]"
            />
          </div>
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className="px-3 h-10 rounded-xl bg-rose-50 text-xs font-semibold text-[#e11d48] hover:bg-rose-100 shrink-0"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          Hides venues that have blocked this date on their calendar.
        </p>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-2.5">
        <p className="text-sm font-bold text-slate-900">Popular &amp; Quick</p>
        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-700">
          <input
            type="checkbox"
            checked={quickFilters.popular}
            onChange={(e) =>
              setQuickFilters((prev) => ({ ...prev, popular: e.target.checked }))
            }
            className="w-4 h-4 rounded border-slate-300 accent-[#e11d48]"
          />
          <span>Featured &amp; active venues only</span>
        </label>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-3">
        <p className="text-sm font-bold text-slate-900">Price (per plate)</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus-within:border-[#e11d48]">
            <span className="text-xs font-semibold text-slate-400">₹</span>
            <input
              type="number"
              min={0}
              max={budgetRange.max}
              step={100}
              aria-label="Minimum price per plate"
              value={budgetRange.min}
              onChange={(e) => {
                const nextMin = Math.max(0, Math.min(budgetRange.max, Number(e.target.value) || 0));
                setBudgetRange((prev) => ({ ...prev, min: nextMin }));
              }}
              className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            />
          </label>
          <label className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus-within:border-[#e11d48]">
            <span className="text-xs font-semibold text-slate-400">₹</span>
            <input
              type="number"
              min={budgetRange.min}
              max={10000}
              step={100}
              aria-label="Maximum price per plate"
              value={budgetRange.max}
              onChange={(e) => {
                const nextMax = Math.min(
                  10000,
                  Math.max(budgetRange.min, Number(e.target.value) || 0)
                );
                setBudgetRange((prev) => ({ ...prev, max: nextMax }));
              }}
              className="w-full text-sm font-semibold text-slate-800 outline-none bg-transparent"
            />
          </label>
        </div>
        <input
          type="range"
          min={500}
          max={10000}
          step={250}
          aria-label="Maximum per-plate price slider"
          value={budgetRange.max}
          onChange={(e) =>
            setBudgetRange((prev) => ({ ...prev, max: parseInt(e.target.value, 10) }))
          }
          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#e11d48]"
        />
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-2.5">
        <p className="text-sm font-bold text-slate-900">Guest Capacity</p>
        <div className="grid grid-cols-6 rounded-xl border border-slate-200 overflow-hidden divide-x divide-slate-200">
          {CAPACITY_STEPS.map((step) => {
            const active = selectedCapacity === step.value;
            return (
              <button
                key={step.label}
                type="button"
                onClick={() => setSelectedCapacity(step.value)}
                aria-pressed={active}
                className={`py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-rose-50 text-[#e11d48] font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-2.5">
        <p className="text-sm font-bold text-slate-900">Catering / Food Type</p>
        <div className="grid grid-cols-4 rounded-xl border border-slate-200 overflow-hidden divide-x divide-slate-200">
          {FOOD_OPTIONS.map((opt) => {
            const active = foodPreference === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setFoodPreference(opt.value)}
                aria-pressed={active}
                className={`py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-rose-50 text-[#e11d48] font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">Location / City</p>
          {selectedCities.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCities([])}
              className="text-xs font-semibold text-[#e11d48] hover:underline"
            >
              Any Location
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {FILTER_LOCATION_OPTIONS.map((cityName) => (
            <label
              key={cityName}
              className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm text-slate-700"
            >
              <input
                type="checkbox"
                checked={selectedCities.some(
                  (c) => c.toLowerCase() === cityName.toLowerCase()
                )}
                onChange={() => toggleCityFilter(cityName)}
                className="w-4 h-4 rounded border-slate-300 accent-[#e11d48] shrink-0"
              />
              <span className="truncate">{cityName}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-3">
        <p className="text-sm font-bold text-slate-900">Venue Type</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {FILTER_CONFIG.venueTypes.slice(0, 10).map((vType) => (
            <label
              key={vType}
              className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm text-slate-700"
            >
              <input
                type="checkbox"
                checked={selectedVenueTypes.includes(vType)}
                onChange={() => toggleVenueTypeFilter(vType)}
                className="w-4 h-4 rounded border-slate-300 accent-[#e11d48] shrink-0"
              />
              <span className="truncate">{vType}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-3">
        <p className="text-sm font-bold text-slate-900">Event Type</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {FILTER_CONFIG.eventTypes.slice(0, 8).map((evType) => (
            <label
              key={evType}
              className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm text-slate-700"
            >
              <input
                type="checkbox"
                checked={selectedEvent === evType}
                onChange={() => setSelectedEvent(selectedEvent === evType ? '' : evType)}
                className="w-4 h-4 rounded border-slate-300 accent-[#e11d48] shrink-0"
              />
              <span className="truncate">{evType}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 space-y-3">
        <p className="text-sm font-bold text-slate-900">Amenities</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          {FILTER_CONFIG.amenities.map((amenity) => (
            <label
              key={amenity}
              className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm text-slate-700"
            >
              <input
                type="checkbox"
                checked={selectedAmenities.includes(amenity)}
                onChange={() => toggleAmenityFilter(amenity)}
                className="w-4 h-4 rounded border-slate-300 accent-[#e11d48] shrink-0"
              />
              <span className="truncate">{amenity}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  const activeFilterCount =
    (selectedCities.length > 0 ? 1 : 0) +
    (selectedEvent ? 1 : 0) +
    (selectedVenueTypes.length > 0 ? 1 : 0) +
    (selectedCapacity > 0 ? 1 : 0) +
    (selectedAmenities.length > 0 ? 1 : 0) +
    (foodPreference ? 1 : 0) +
    (budgetRange.min > 0 || budgetRange.max < 10000 ? 1 : 0) +
    (quickFilters.popular ? 1 : 0) +
    (selectedDate ? 1 : 0) +
    (locationSearchQuery.trim() ? 1 : 0);

  return (
    <main className="min-h-screen bg-slate-50 relative pb-24">
      <div className="max-w-screen-2xl mx-auto px-4 md:px-8 pt-6 md:pt-8 pb-20">
        <div className="flex flex-col gap-8">
          <div className="w-full space-y-8">
            {/* Compact Header + Auto-Applied Filter Chips when on an SEO filter route */}
            {seoPreset?.h1 && (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/70">
                <div className="space-y-1.5">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {seoPreset.h1}
                  </h1>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-medium text-slate-500 mr-1">
                      {allCombinedVenues.length} venues matching:
                    </span>
                    {selectedCities.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCityFilter(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[#e11d48] font-medium hover:bg-rose-100"
                      >
                        <MapPin size={11} />
                        {c}
                        <X size={11} />
                      </button>
                    ))}
                    {selectedVenueTypes.map((vt) => (
                      <button
                        key={vt}
                        type="button"
                        onClick={() => toggleVenueTypeFilter(vt)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-medium hover:bg-slate-200"
                      >
                        {vt}
                        <X size={11} />
                      </button>
                    ))}
                    {selectedEvent && (
                      <button
                        type="button"
                        onClick={() => setSelectedEvent('')}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 font-medium hover:bg-purple-100"
                      >
                        {selectedEvent}
                        <X size={11} />
                      </button>
                    )}
                    {selectedCapacity > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCapacity(0)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-medium"
                      >
                        {selectedCapacity}+ Guests
                        <X size={11} />
                      </button>
                    )}
                    {selectedDate && (
                      <button
                        type="button"
                        onClick={() => setSelectedDate('')}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-medium hover:bg-emerald-100"
                      >
                        <CalendarDays size={11} />
                        Available: {selectedDate}
                        <X size={11} />
                      </button>
                    )}
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-xs font-semibold text-slate-500 hover:text-[#e11d48] underline ml-1"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>

                <Link
                  href={seoPreset.inquiryHref || '/event-inquiry'}
                  prefetch={false}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#f43f5e] bg-gradient-to-r from-[#ff4b5c] via-[#e34ba9] to-[#8b4dcc] text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity shrink-0"
                >
                  <span>Get Free Quotes</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}

            {/* VENUE CARDS GRID */}
            <div className="space-y-14">
              {!isLoadingVenues && allCombinedVenues.length > 0 && (
                <div>
                  <motion.div
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
                    initial="hidden"
                    animate="show"
                    variants={{
                      hidden: { opacity: 0 },
                      show: {
                        opacity: 1,
                        transition: { staggerChildren: 0.04 },
                      },
                    }}
                  >
                    {paginatedVenues.map((v, i) => (
                      <motion.div
                        key={v.id}
                        variants={{
                          hidden: { opacity: 0, y: 12 },
                          show: {
                            opacity: 1,
                            y: 0,
                            transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] },
                          },
                        }}
                      >
                        <MinimalVenueCard venue={v} index={i} isPremium={v.isPremium} />
                      </motion.div>
                    ))}
                  </motion.div>

                  {currentPage < totalPages && (
                    <div
                      ref={loadMoreRef}
                      className="w-full h-20 flex items-center justify-center mt-12"
                    >
                      <div className="w-8 h-8 border-4 border-slate-200 border-t-pd-red rounded-full animate-spin" />
                    </div>
                  )}
                </div>
              )}

              {/* LOADING STATE */}
              {isLoadingVenues && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="flex flex-col gap-3 w-full">
                      <div className="w-full aspect-[4/3] bg-slate-100 animate-pulse rounded-3xl" />
                      <div className="px-2 space-y-3 mt-1">
                        <div className="flex justify-between items-start gap-4">
                          <div className="h-5 bg-slate-100 animate-pulse rounded-full w-3/4" />
                          <div className="h-5 bg-slate-100 animate-pulse rounded-full w-12 shrink-0" />
                        </div>
                        <div className="h-3 bg-slate-100 animate-pulse rounded-full w-1/2" />
                        <div className="h-4 bg-slate-100 animate-pulse rounded-full w-1/3 mt-2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* EMPTY STATE */}
              {!isLoadingVenues && allCombinedVenues.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-16 px-6 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs"
                >
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <Filter size={28} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    No exact matching venues right now
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                    Reset active filters to browse all Uttarakhand venues or request direct quotes from partner properties nearby.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="bg-slate-900 text-white px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold hover:bg-pd-pink transition-colors"
                    >
                      Show All Venues
                    </button>
                    <Link
                      href={seoPreset?.inquiryHref || '/event-inquiry'}
                      prefetch={false}
                      className="bg-[#e11d48] text-white px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#be123c] transition-colors"
                    >
                      Get Free Quotes Nearby
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Integrated SEO Information Footer Section (when on SEO route) */}
            {seoPreset && (seoPreset.intro || (seoPreset.faqs && seoPreset.faqs.length > 0)) && (
              <section className="mt-14 pt-10 border-t border-slate-200/80 space-y-8">
                {seoPreset.intro && (
                  <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                      About {seoPreset.h1 || 'These Venues'}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{seoPreset.intro}</p>
                    {seoPreset.buyerTips && seoPreset.buyerTips.length > 0 && (
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
                        {seoPreset.buyerTips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-600">
                            <CheckCircle2 size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {((seoPreset.popularAreas && seoPreset.popularAreas.length > 0) ||
                  (seoPreset.nearbyLinks && seoPreset.nearbyLinks.length > 0) ||
                  (seoPreset.otherCategoryLinks && seoPreset.otherCategoryLinks.length > 0)) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {seoPreset.popularAreas && seoPreset.popularAreas.length > 0 && (
                      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                        <h2 className="text-base font-semibold text-slate-900">
                          Popular Localities in {seoPreset.cityLabel || 'Uttarakhand'}
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {seoPreset.popularAreas.map((area) => (
                            <Link
                              key={area.href + area.label}
                              href={area.href}
                              prefetch={false}
                              className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 hover:border-pd-pink hover:text-pd-red"
                            >
                              {area.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {((seoPreset.nearbyLinks && seoPreset.nearbyLinks.length > 0) ||
                      (seoPreset.otherCategoryLinks && seoPreset.otherCategoryLinks.length > 0)) && (
                      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                        <h2 className="text-base font-semibold text-slate-900">
                          Explore Nearby Cities &amp; Categories
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {seoPreset.nearbyLinks?.map((nl) => (
                            <Link
                              key={nl.href + nl.label}
                              href={nl.href}
                              prefetch={false}
                              className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 hover:border-pd-pink hover:text-pd-red"
                            >
                              {nl.label}
                            </Link>
                          ))}
                          {seoPreset.otherCategoryLinks?.map((cl) => (
                            <Link
                              key={cl.href + cl.label}
                              href={cl.href}
                              prefetch={false}
                              className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 hover:border-pd-pink hover:text-pd-red"
                            >
                              {cl.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {seoPreset.relatedKeywords && seoPreset.relatedKeywords.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
                    <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      <Search size={15} className="text-pd-pink" />
                      Related Searches
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {seoPreset.relatedKeywords.map((kw, idx) => (
                        <Link
                          key={idx}
                          href={seoPreset.inquiryHref || '/event-inquiry'}
                          prefetch={false}
                          className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 hover:border-pd-pink hover:text-pd-red"
                        >
                          {kw}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {seoPreset.faqs && seoPreset.faqs.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                      <HelpCircle size={18} className="text-pd-pink" />
                      Frequently Asked Questions
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {seoPreset.faqs.map((faq, idx) => (
                        <div
                          key={idx}
                          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs"
                        >
                          <h3 className="text-sm font-semibold text-slate-900 mb-1.5">
                            {faq.question}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {faq.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>

      {/* LEFT FLOATING FILTER BUTTON & DRAWER */}
      <div className="fixed bottom-4 md:bottom-5 left-5 z-40">
        <button
          type="button"
          onClick={() => setShowMobileFilters(true)}
          aria-label="Open Filters"
          title="Filters"
          className="relative w-11 h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-full shadow-[0_10px_28px_rgba(15,23,42,0.3)] inline-flex items-center justify-center hover:scale-105 active:scale-95 transition-all border border-white/10 cursor-pointer"
        >
          <Filter size={18} aria-hidden="true" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-[#E11D47] text-white min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showMobileFilters && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileFilters(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-[100]"
            />
            <motion.aside
              aria-label="Filter Venues"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 w-full max-w-md bg-white z-[110] flex flex-col shadow-2xl"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-bold text-slate-900">Filters</h3>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[#e11d48] text-xs font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileFilters(false)}
                  aria-label="Close filters"
                  className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">{filterFormUI}</div>

              <div className="px-5 py-4 border-t border-slate-100 bg-white flex items-center justify-between gap-4 shrink-0">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-semibold text-[#e11d48] hover:underline py-2 px-1"
                >
                  Reset filters
                </button>
                <button
                  type="button"
                  onClick={() => setShowMobileFilters(false)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-bold shadow-sm transition-colors"
                >
                  Apply filters ({allCombinedVenues.length})
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}

export default function VenuesListingView(props: VenuesListingViewProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
        </div>
      }
    >
      <VenuesContent {...props} />
    </Suspense>
  );
}
