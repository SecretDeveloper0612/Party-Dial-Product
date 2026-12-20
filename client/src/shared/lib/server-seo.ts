import { cache } from 'react';
import {
  DEFAULT_STATE,
  MIN_LISTINGS_FOR_INDEX,
  SEO_CATEGORIES,
  SEO_CITIES_DATA,
  type SeoCategoryConfig,
  type SeoCityConfig,
} from '@/config/seo-data';
import {
  buildCategoryKeywordList,
  buildCityCategoryIntro,
  buildCityCategoryMetaDescription,
  buildCityCategoryTitle,
  buildCityHubKeywordList,
  buildFocusKeyword,
  buildUttarakhandPageKeywords,
  clampSeoText,
  doesVenueMatchCategory,
  doesVenueMatchCity,
  extractVenueStartingPrice,
  fillTemplate,
  formatSlugToName,
  getVenueCanonicalPath,
  mapCategoryToVenueFilterOptions,
  resolveCityConfig,
  slugify,
} from '@/shared/utils/seo-utils';
import type { VenuesListingSeoPreset } from '@/shared/components/venues/VenuesListingView';
import { getAppwriteImageUrl, parsePhotos } from '@/shared/utils/image';
import { MOCK_VENUES } from '@/data/venues';

export interface SeoPageOverride {
  title?: string;
  metaDescription?: string;
  focusKeyword?: string;
  intro?: string;
  faqs?: Array<{ question: string; answer: string }>;
  keywords?: string[];
  forceIndex?: 'auto' | 'index' | 'noindex';
  updatedAt?: string;
}

export interface SeoBootstrapData {
  minListingsForIndex: number;
  cities: SeoCityConfig[];
  overrides: Record<string, SeoPageOverride>;
}

export interface NormalizedVenueItem {
  id: string;
  $id: string;
  name: string;
  venueName: string;
  city: string;
  state: string;
  landmark: string;
  area: string;
  location: string;
  pincode: string;
  venueType: string;
  eventTypes: string[];
  amenities: string[];
  capacity: number;
  price: number;
  perPlateVeg: number;
  perPlateNonVeg: number;
  rating: number;
  reviews: number;
  photos: string[];
  img: string;
  description: string;
  isPaid: boolean;
  popular: boolean;
  verified: boolean;
  blockedDates: string[];
  canonicalPath: string;
  createdAt: string;
  updatedAt: string;
}

export function getApiBase(): string {
  const raw =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'https://party-dial-product-server.onrender.com/api';
  const clean = raw.replace(/\/+$/, '').replace('http://localhost:', 'http://127.0.0.1:');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

function parseListAttr(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x || '').trim()).filter(Boolean);
    } catch {
      // fall back to CSV split
    }
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function parseBlockedDateStrings(doc: Record<string, unknown>): string[] {
  const fromDoc = Array.isArray(doc.blockedDates) ? doc.blockedDates : null;
  let list: unknown[] = fromDoc || [];
  if (list.length === 0 && doc.packages) {
    try {
      const pkg = typeof doc.packages === 'string' ? JSON.parse(doc.packages) : doc.packages;
      if (pkg && typeof pkg === 'object' && !Array.isArray(pkg) && Array.isArray((pkg as Record<string, unknown>).blockedDates)) {
        list = (pkg as Record<string, unknown>).blockedDates as unknown[];
      }
    } catch {}
  }
  const set = new Set<string>();
  for (const item of list) {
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

function normalizeVenueDoc(doc: Record<string, unknown>): NormalizedVenueItem {
  const rawPhotos = parsePhotos(doc.photos);
  const photoUrls =
    rawPhotos.length > 0
      ? rawPhotos.map((p) => getAppwriteImageUrl(p.id))
      : doc.img
        ? [String(doc.img)]
        : [getAppwriteImageUrl(null)];

  const id = String(doc.$id || doc.id || '');
  const venueName = String(doc.venueName || doc.name || 'Verified Venue').trim();
  const city = String(doc.city || 'Uttarakhand').trim();
  const landmark = String(doc.landmark || doc.address || '').trim();
  const area = landmark ? landmark.split(',')[0].trim() : city;
  const perPlateVeg = Number(doc.perPlateVeg || 0) || 0;
  const perPlateNonVeg = Number(doc.perPlateNonVeg || 0) || 0;
  const price = extractVenueStartingPrice({
    perPlateVeg,
    perPlateNonVeg,
    price: Number(doc.price || 0),
  });
  const subPlan = String(doc.subscriptionPlan || '').trim().toLowerCase();
  const subStatus = String(doc.subscriptionStatus || '').trim().toLowerCase();
  const expiry = doc.subscriptionExpiry ? new Date(String(doc.subscriptionExpiry)).getTime() : null;
  const isPaid =
    Boolean(subPlan) &&
    subPlan !== 'free' &&
    subPlan !== 'none' &&
    subStatus !== 'expired' &&
    (expiry === null || Number.isNaN(expiry) || expiry > Date.now());

  return {
    id,
    $id: id,
    name: venueName,
    venueName,
    city,
    state: String(doc.state || DEFAULT_STATE).trim(),
    landmark,
    area,
    location: landmark || city,
    pincode: String(doc.pincode || '').trim(),
    venueType: String(doc.venueType || 'Banquet Hall').trim(),
    eventTypes: parseListAttr(doc.eventTypes),
    amenities: parseListAttr(doc.amenities),
    capacity: Number(doc.capacity || 0) || 200,
    price,
    perPlateVeg,
    perPlateNonVeg,
    rating: Number(doc.rating || 0) || 0,
    reviews: Number(doc.totalReviews || doc.reviews || 0) || 0,
    photos: photoUrls,
    img: photoUrls[0],
    description: String(doc.description || '').trim(),
    isPaid,
    popular: isPaid || Boolean(doc.popular),
    verified: Boolean(doc.isVerified ?? true),
    blockedDates: parseBlockedDateStrings(doc),
    canonicalPath: getVenueCanonicalPath({
      $id: id,
      venueName,
      city,
      venueType: String(doc.venueType || 'Banquet Hall'),
    }),
    createdAt: String(doc.$createdAt || new Date().toISOString()),
    updatedAt: String(doc.$updatedAt || doc.$createdAt || new Date().toISOString()),
  };
}

export const getVerifiedVenuesServer = cache(async (): Promise<NormalizedVenueItem[]> => {
  const isDev = process.env.NODE_ENV === 'development';
  const timeoutMs = isDev ? 5000 : 3500;
  const fetchInit: RequestInit & { next?: { revalidate: number } } = isDev
    ? { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    : { next: { revalidate: 300 }, signal: AbortSignal.timeout(timeoutMs) };
  try {
    const res = await fetch(`${getApiBase()}/venues?verified=true`, fetchInit);
    if (res.ok) {
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
        return json.data.map((d: Record<string, unknown>) => normalizeVenueDoc(d));
      }
    }
  } catch {
    // Fallback below keeps SSR resilient during offline builds or timeouts
  }

  return MOCK_VENUES.map((m) =>
    normalizeVenueDoc({
      $id: m.id,
      venueName: m.name,
      city: m.city,
      state: DEFAULT_STATE,
      landmark: m.location,
      venueType: m.type,
      capacity: m.capacity,
      perPlateVeg: m.price,
      rating: m.rating,
      totalReviews: m.reviews,
      img: m.img,
      description: `${m.name} is a popular ${m.type.toLowerCase()} in ${m.location}, ${m.city} accommodating up to ${m.capacity} guests.`,
      isVerified: true,
      popular: m.popular,
    })
  );
});

const fetchSeoBootstrapRaw = cache(async (): Promise<{
  overrides: Record<string, SeoPageOverride>;
  remoteCities: SeoCityConfig[];
  minListingsForIndex: number;
}> => {
  let overrides: Record<string, SeoPageOverride> = {};
  let remoteCities: SeoCityConfig[] = [];
  let minListingsForIndex = MIN_LISTINGS_FOR_INDEX;

  const isDev = process.env.NODE_ENV === 'development';
  const timeoutMs = isDev ? 3500 : 2500;
  const fetchInit: RequestInit & { next?: { revalidate: number } } = isDev
    ? { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    : { next: { revalidate: 300 }, signal: AbortSignal.timeout(timeoutMs) };
  try {
    const res = await fetch(`${getApiBase()}/seo/bootstrap`, fetchInit);
    if (res.ok) {
      const json = await res.json();
      if (json?.status === 'success' && json.data) {
        overrides = json.data.overrides || {};
        remoteCities = Array.isArray(json.data.cities) ? json.data.cities : [];
        if (Number.isFinite(Number(json.data.minListingsForIndex))) {
          minListingsForIndex = Number(json.data.minListingsForIndex);
        }
      }
    }
  } catch {
    // Silent fallback to local seed config
  }

  return { overrides, remoteCities, minListingsForIndex };
});

export const getSeoBootstrapServer = cache(async (
  venues?: NormalizedVenueItem[]
): Promise<SeoBootstrapData> => {
  const { overrides, remoteCities, minListingsForIndex } = await fetchSeoBootstrapRaw();

  const cityMap = new Map<string, SeoCityConfig>();
  for (const c of SEO_CITIES_DATA) {
    cityMap.set(c.slug, c);
  }
  for (const rc of remoteCities) {
    const slug = slugify(rc.slug || rc.name);
    if (!slug) continue;
    const prev = cityMap.get(slug);
    cityMap.set(slug, {
      name: rc.name || prev?.name || formatSlugToName(slug),
      slug,
      hindiName: rc.hindiName || prev?.hindiName || rc.name || formatSlugToName(slug),
      state: rc.state || prev?.state || DEFAULT_STATE,
      district: rc.district || prev?.district || rc.name || formatSlugToName(slug),
      localities:
        Array.isArray(rc.localities) && rc.localities.length > 0
          ? rc.localities
          : prev?.localities || ['City Center', 'Main Market'],
      nearbyCities:
        Array.isArray(rc.nearbyCities) && rc.nearbyCities.length > 0
          ? rc.nearbyCities
          : prev?.nearbyCities || ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital'],
      intro: rc.intro || prev?.intro || '',
    });
  }

  if (Array.isArray(venues)) {
    for (const v of venues) {
      const rawCity = String(v.city || '').split(',')[0].trim();
      const slug = slugify(rawCity);
      if (!slug || slug.length < 3) continue;
      if (!cityMap.has(slug)) {
        cityMap.set(slug, {
          name: formatSlugToName(slug),
          slug,
          hindiName: formatSlugToName(slug),
          state: v.state || DEFAULT_STATE,
          district: formatSlugToName(slug),
          localities: v.area && v.area.toLowerCase() !== rawCity.toLowerCase() ? [v.area, 'City Center'] : ['City Center', 'Main Market'],
          nearbyCities: ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital'],
          intro: `${formatSlugToName(slug)} offers verified banquet spaces, celebration venues, and event hospitality in ${v.state || DEFAULT_STATE}.`,
        });
      }
    }
  }

  return {
    minListingsForIndex,
    cities: Array.from(cityMap.values()),
    overrides,
  };
});

export const getActivePartiesServer = cache(async () => {
  try {
    const res = await fetch(`${getApiBase()}/party-bookings/parties`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.data)) {
        return json.data;
      }
    }
  } catch {
    // ignore
  }
  return [];
});

export function sortVenuesByRelevance(venues: NormalizedVenueItem[]): NormalizedVenueItem[] {
  return [...venues].sort((a, b) => {
    if (a.isPaid !== b.isPaid) return a.isPaid ? -1 : 1;
    if (a.popular !== b.popular) return a.popular ? -1 : 1;
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.reviews - a.reviews;
  });
}

export function resolveCityWithBootstrap(
  citySlug: string,
  bootstrap: SeoBootstrapData
): SeoCityConfig | null {
  return resolveCityConfig(citySlug, bootstrap.cities);
}

export function computePriceStats(venues: NormalizedVenueItem[]): {
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  budgetCount: number;
  midCount: number;
  premiumCount: number;
} {
  const prices = venues
    .map((v) => v.price)
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);

  const minPrice = prices.length > 0 ? prices[0] : 800;
  const maxPrice = prices.length > 0 ? prices[prices.length - 1] : 2500;
  const avgPrice =
    prices.length > 0
      ? Math.round(prices.reduce((s, p) => s + p, 0) / prices.length)
      : 1400;

  return {
    minPrice,
    maxPrice,
    avgPrice,
    budgetCount: prices.filter((p) => p < 1000).length,
    midCount: prices.filter((p) => p >= 1000 && p <= 2000).length,
    premiumCount: prices.filter((p) => p > 2000).length,
  };
}

export interface CityCategoryPayload {
  city: SeoCityConfig;
  category: SeoCategoryConfig;
  localVenues: NormalizedVenueItem[];
  nearbyVenues: Array<NormalizedVenueItem & { sourceCity: string }>;
  displayVenues: NormalizedVenueItem[];
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  priceTiers: { budgetCount: number; midCount: number; premiumCount: number };
  topAreas: string[];
  title: string;
  metaDescription: string;
  focusKeyword: string;
  h1: string;
  intro: string;
  faqs: Array<{ question: string; answer: string }>;
  relatedSearches: string[];
  otherCategoriesInCity: Array<{ slug: string; name: string; count: number }>;
  nearbyCityLinks: Array<{ cityName: string; citySlug: string; count: number }>;
  shouldIndex: boolean;
  canonicalPath: string;
  override?: SeoPageOverride;
}

export function buildCityCategoryPayload(
  city: SeoCityConfig,
  category: SeoCategoryConfig,
  allVenues: NormalizedVenueItem[],
  bootstrap: SeoBootstrapData
): CityCategoryPayload {
  const pathKey = `/venues/${city.slug}/${category.slug}`;
  const legacyPathKey = `/${city.slug}/${category.slug}`;
  const override = bootstrap.overrides[pathKey] || bootstrap.overrides[legacyPathKey];

  const cityVenues = allVenues.filter((v) => doesVenueMatchCity(v, city));
  const localVenues = sortVenuesByRelevance(
    cityVenues.filter((v) => doesVenueMatchCategory(v, category))
  );

  const nearbyVenues: Array<NormalizedVenueItem & { sourceCity: string }> = [];
  if (localVenues.length < 5) {
    for (const nearName of city.nearbyCities) {
      const nearCity = resolveCityConfig(nearName, bootstrap.cities);
      if (!nearCity) continue;
      const matches = sortVenuesByRelevance(
        allVenues.filter(
          (v) => doesVenueMatchCity(v, nearCity) && doesVenueMatchCategory(v, category)
        )
      );
      for (const m of matches) {
        if (!localVenues.some((lv) => lv.id === m.id) && !nearbyVenues.some((nv) => nv.id === m.id)) {
          nearbyVenues.push({ ...m, sourceCity: nearCity.name });
        }
      }
      if (localVenues.length + nearbyVenues.length >= 8) break;
    }
  }

  const displayVenues = localVenues.length > 0 ? localVenues : nearbyVenues;
  const { minPrice, maxPrice, avgPrice, budgetCount, midCount, premiumCount } =
    computePriceStats(displayVenues);

  const venueAreas = Array.from(
    new Set(
      localVenues
        .map((v) => v.area)
        .filter((a) => a && a.toLowerCase() !== city.name.toLowerCase())
    )
  );
  const topAreas = Array.from(new Set([...venueAreas, ...city.localities])).slice(0, 6);

  const defaultTitle = buildCityCategoryTitle(category.name, city.name);
  const defaultMeta = buildCityCategoryMetaDescription({
    count: localVenues.length,
    categoryName: category.name,
    cityName: city.name,
    minPrice,
  });
  const defaultIntro = buildCityCategoryIntro({
    city,
    category,
    count: localVenues.length,
    minPrice,
    maxPrice,
    topAreas,
  });

  const faqVars = {
    city: city.name,
    category: category.name,
    category_singular: category.singular,
    min_price: minPrice.toLocaleString('en-IN'),
    max_price: maxPrice.toLocaleString('en-IN'),
    area: topAreas[0] || city.localities[0] || city.name,
    areas: topAreas.slice(0, 3).join(', ') || city.name,
  };

  const defaultFaqs = category.faqTemplates.map((tpl) => ({
    question: fillTemplate(tpl.question, faqVars),
    answer: fillTemplate(tpl.answer, faqVars),
  }));

  const defaultRelatedSearches = buildCategoryKeywordList(
    category,
    city.name,
    topAreas,
    30
  );
  const defaultFocusKeyword = buildFocusKeyword(category.name, city.name);

  // Show only categories that actually have listings in this city (or at least banquet/wedding fallback)
  const otherCategoriesInCity = SEO_CATEGORIES.filter((c) => c.slug !== category.slug)
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      count: cityVenues.filter((v) => doesVenueMatchCategory(v, c)).length,
    }))
    .filter((c) => c.count > 0);

  const nearbyCityLinks = city.nearbyCities
    .map((nearName) => {
      const nc = resolveCityConfig(nearName, bootstrap.cities);
      if (!nc) return null;
      const count = allVenues.filter(
        (v) => doesVenueMatchCity(v, nc) && doesVenueMatchCategory(v, category)
      ).length;
      return { cityName: nc.name, citySlug: nc.slug, count };
    })
    .filter((x): x is { cityName: string; citySlug: string; count: number } => Boolean(x));

  const forceRule = override?.forceIndex || 'auto';
  const autoIndex = localVenues.length >= bootstrap.minListingsForIndex;
  const shouldIndex =
    forceRule === 'index' ? true : forceRule === 'noindex' ? false : autoIndex;

  const finalKeywords =
    override?.keywords && override.keywords.length >= 30
      ? override.keywords
      : Array.from(new Set([...(override?.keywords || []), ...defaultRelatedSearches]));

  return {
    city,
    category,
    localVenues,
    nearbyVenues,
    displayVenues,
    minPrice,
    maxPrice,
    avgPrice,
    priceTiers: { budgetCount, midCount, premiumCount },
    topAreas,
    title: override?.title?.trim() || defaultTitle,
    metaDescription: override?.metaDescription?.trim() || defaultMeta,
    focusKeyword: override?.focusKeyword?.trim() || defaultFocusKeyword,
    h1: `Best ${category.name} in ${city.name}`,
    intro: override?.intro?.trim() || defaultIntro,
    faqs: override?.faqs && override.faqs.length > 0 ? override.faqs : defaultFaqs,
    relatedSearches: finalKeywords,
    otherCategoriesInCity,
    nearbyCityLinks,
    shouldIndex,
    canonicalPath: pathKey,
    override,
  };
}

export function buildVenuesPresetFromCityCategory(
  payload: CityCategoryPayload
): VenuesListingSeoPreset {
  const filterOpts = mapCategoryToVenueFilterOptions(payload.category.slug);
  return {
    h1: payload.h1,
    intro: payload.intro,
    cityNames: [payload.city.name],
    cityLabel: payload.city.name,
    venueTypes: filterOpts.venueTypes,
    eventType: filterOpts.eventType,
    faqs: payload.faqs,
    buyerTips: payload.category.buyerTips,
    popularAreas: payload.topAreas.map((areaName) => ({
      label: `${payload.category.name} near ${areaName}`,
      href: `/venues/${payload.city.slug}/${payload.category.slug}?area=${encodeURIComponent(areaName)}`,
    })),
    nearbyLinks: payload.nearbyCityLinks.map((nc) => ({
      label: `${payload.category.name} in ${nc.cityName}`,
      href: `/venues/${nc.citySlug}/${payload.category.slug}`,
    })),
    otherCategoryLinks: (payload.otherCategoriesInCity.length > 0
      ? payload.otherCategoriesInCity
      : payload.category.relatedSlugs
          .map((rs) => SEO_CATEGORIES.find((c) => c.slug === rs))
          .filter((c): c is SeoCategoryConfig => Boolean(c))
    ).map((c) => ({
      label: `${c.name} in ${payload.city.name}`,
      href: `/venues/${payload.city.slug}/${c.slug}`,
    })),
    relatedKeywords: payload.relatedSearches,
    inquiryHref: `/event-inquiry?city=${encodeURIComponent(payload.city.name)}&category=${encodeURIComponent(payload.category.name)}`,
  };
}

export function buildVenuesPresetForCityHub(
  city: SeoCityConfig,
  allVenues: NormalizedVenueItem[],
  bootstrap: SeoBootstrapData
): {
  title: string;
  description: string;
  keywords: string[];
  shouldIndex: boolean;
  canonicalPath: string;
  preset: VenuesListingSeoPreset;
  topVenues: NormalizedVenueItem[];
} {
  const pathKey = `/venues/${city.slug}`;
  const override = bootstrap.overrides[pathKey] || bootstrap.overrides[`/${city.slug}`];
  const cityVenues = sortVenuesByRelevance(
    allVenues.filter((v) => doesVenueMatchCity(v, city))
  );
  const title =
    override?.title ||
    clampSeoText(`Event Venues & Party Places in ${city.name} | PartyDial`, 60);
  const description =
    override?.metaDescription ||
    clampSeoText(
      `Explore ${cityVenues.length > 0 ? `${cityVenues.length}+ ` : ''}verified banquet halls, wedding venues, farmhouses, resorts & party places in ${city.name} (${city.hindiName}). Get free quotes.`,
      155
    );
  const shouldIndex = override?.forceIndex === 'noindex' ? false : true;
  const keywords = buildCityHubKeywordList(city, 30);

  return {
    title,
    description,
    keywords,
    shouldIndex,
    canonicalPath: pathKey,
    topVenues: cityVenues.slice(0, 12),
    preset: {
      h1: `Event Venues & Party Places in ${city.name}`,
      intro:
        override?.intro ||
        `${city.intro || ''} Browse verified banquet halls, wedding venues, hotels, farmhouses, and corporate event spaces across ${city.localities.slice(0, 5).join(', ')} in ${city.name} (${city.hindiName}) and get free direct quotes on PartyDial.`.trim(),
      cityNames: [city.name],
      cityLabel: city.name,
      popularAreas: city.localities.slice(0, 6).map((areaName) => ({
        label: `Venues in ${areaName}`,
        href: `/venues/${city.slug}?area=${encodeURIComponent(areaName)}`,
      })),
      nearbyLinks: city.nearbyCities
        .map((near) => resolveCityConfig(slugify(near), bootstrap.cities))
        .filter((x): x is SeoCityConfig => Boolean(x))
        .map((nc) => ({
          label: `Venues in ${nc.name}`,
          href: `/venues/${nc.slug}`,
        })),
      otherCategoryLinks: SEO_CATEGORIES.map((cat) => ({
        label: `${cat.name} in ${city.name}`,
        href: `/venues/${city.slug}/${cat.slug}`,
      })),
      relatedKeywords: keywords,
      inquiryHref: `/event-inquiry?city=${encodeURIComponent(city.name)}`,
      faqs: [
        {
          question: `Which are the best event venues in ${city.name}?`,
          answer: `PartyDial lists verified banquet halls, wedding gardens, hotels, resorts, and party lounges across ${city.localities.slice(0, 4).join(', ')} in ${city.name}. Use the Filters drawer to narrow by budget and capacity.`,
        },
        {
          question: `How can I compare venue prices in ${city.name}?`,
          answer: `Each venue card displays starting per-plate pricing, capacity, and amenities. Click Get Free Quotes to receive multiple customized quotes from ${city.name} venue managers.`,
        },
      ],
    },
  };
}

export function buildVenuesPresetForStateCategory(
  category: SeoCategoryConfig,
  allVenues: NormalizedVenueItem[],
  bootstrap: SeoBootstrapData
): {
  title: string;
  description: string;
  keywords: string[];
  shouldIndex: boolean;
  canonicalPath: string;
  preset: VenuesListingSeoPreset;
  topVenues: NormalizedVenueItem[];
  faqs: Array<{ question: string; answer: string }>;
} {
  const pathKey = `/venues/uttarakhand/${category.slug}`;
  const override =
    bootstrap.overrides[pathKey] || bootstrap.overrides[`/uttarakhand/${category.slug}`];
  const matchingVenues = sortVenuesByRelevance(
    allVenues.filter((v) => doesVenueMatchCategory(v, category))
  );
  const { minPrice, maxPrice } = computePriceStats(matchingVenues);
  const filterOpts = mapCategoryToVenueFilterOptions(category.slug);

  const title =
    override?.title ||
    clampSeoText(`${category.name} in ${DEFAULT_STATE} - Top Cities & Prices | PartyDial`, 60);
  const description =
    override?.metaDescription ||
    clampSeoText(
      `Find verified ${category.name.toLowerCase()} across ${bootstrap.cities.length} cities in ${DEFAULT_STATE}. Starting from Rs ${minPrice.toLocaleString('en-IN')}. Compare photos & get free quotes.`,
      155
    );
  const shouldIndex = override?.forceIndex === 'noindex' ? false : true;
  const focusKeyword = buildFocusKeyword(category.name, DEFAULT_STATE);
  const keywords = buildUttarakhandPageKeywords(
    focusKeyword,
    buildCategoryKeywordList(category, DEFAULT_STATE, [], 30)
  );
  const faqs = category.faqTemplates.map((tpl) => ({
    question: fillTemplate(tpl.question, {
      city: DEFAULT_STATE,
      category: category.name,
      category_singular: category.singular,
      min_price: minPrice.toLocaleString('en-IN'),
      max_price: maxPrice.toLocaleString('en-IN'),
      area: 'Dehradun & Haldwani',
      areas: 'Dehradun, Haldwani, Haridwar & Rishikesh',
    }),
    answer: fillTemplate(tpl.answer, {
      city: DEFAULT_STATE,
      category: category.name,
      category_singular: category.singular,
      min_price: minPrice.toLocaleString('en-IN'),
      max_price: maxPrice.toLocaleString('en-IN'),
      area: 'Dehradun & Haldwani',
      areas: 'Dehradun, Haldwani, Haridwar & Rishikesh',
    }),
  }));

  return {
    title,
    description,
    keywords,
    shouldIndex,
    canonicalPath: pathKey,
    topVenues: matchingVenues.slice(0, 12),
    faqs,
    preset: {
      h1: `${category.name} in ${DEFAULT_STATE}`,
      intro:
        override?.intro ||
        `Browse verified ${category.name.toLowerCase()} across all ${bootstrap.cities.length} cities in ${DEFAULT_STATE} starting from Rs ${minPrice.toLocaleString('en-IN')}. Filter by city, guest capacity, budget, and catering options directly on PartyDial.`,
      venueTypes: filterOpts.venueTypes,
      eventType: filterOpts.eventType,
      cityLabel: DEFAULT_STATE,
      buyerTips: category.buyerTips,
      nearbyLinks: bootstrap.cities.slice(0, 16).map((c) => ({
        label: `${category.name} in ${c.name}`,
        href: `/venues/${c.slug}/${category.slug}`,
      })),
      otherCategoryLinks: SEO_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => ({
        label: `${c.name} in ${DEFAULT_STATE}`,
        href: `/venues/uttarakhand/${c.slug}`,
      })),
      relatedKeywords: keywords,
      faqs,
      inquiryHref: `/event-inquiry?category=${encodeURIComponent(category.name)}`,
    },
  };
}

export interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  city: string;
  author: string;
  status: 'draft' | 'published';
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  faqs: Array<{ question: string; answer: string }>;
  ctaLabel: string;
  ctaHref: string;
  readTimeMinutes: number;
  wordCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const getPublishedBlogsServer = cache(async (): Promise<BlogPostItem[]> => {
  const isDev = process.env.NODE_ENV === 'development';
  const timeoutMs = isDev ? 4000 : 3000;
  const fetchInit: RequestInit & { next?: { revalidate: number } } = isDev
    ? { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    : { next: { revalidate: 300 }, signal: AbortSignal.timeout(timeoutMs) };
  try {
    const res = await fetch(`${getApiBase()}/blogs`, fetchInit);
    if (res.ok) {
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.data)) {
        return json.data as BlogPostItem[];
      }
    }
  } catch {
    // Graceful empty fallback if server unavailable
  }
  return [];
});

export const getBlogBySlugServer = cache(async (slug: string): Promise<BlogPostItem | null> => {
  const isDev = process.env.NODE_ENV === 'development';
  const timeoutMs = isDev ? 4000 : 3000;
  const fetchInit: RequestInit & { next?: { revalidate: number } } = isDev
    ? { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    : { next: { revalidate: 300 }, signal: AbortSignal.timeout(timeoutMs) };
  try {
    const res = await fetch(`${getApiBase()}/blogs/${encodeURIComponent(slug)}`, fetchInit);
    if (res.ok) {
      const json = await res.json();
      if (json?.status === 'success' && json.data) {
        return json.data as BlogPostItem;
      }
    }
  } catch {
    // Return null cleanly for 404
  }
  return null;
});
