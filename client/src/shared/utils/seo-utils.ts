import {
  DEFAULT_STATE,
  DEFAULT_STATE_SLUG,
  SEO_CATEGORIES,
  SEO_CITIES_DATA,
  type SeoCategoryConfig,
  type SeoCityConfig,
} from '@/config/seo-data';

export function slugify(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const formatSlugToName = (slug: string): string => {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const formatNameToSlug = (name: string): string => slugify(name);

const CATEGORY_ALIAS_SLUG_MAP: Record<string, string> = {
  'banquet': 'banquet-halls',
  'banquet hall': 'banquet-halls',
  'banquet halls': 'banquet-halls',
  'banquet-halls': 'banquet-halls',
  'marriage hall': 'banquet-halls',
  'function hall': 'banquet-halls',
  'community hall': 'banquet-halls',
  'wedding': 'wedding-venues',
  'wedding venue': 'wedding-venues',
  'wedding venues': 'wedding-venues',
  'wedding-venues': 'wedding-venues',
  'destination wedding': 'wedding-venues',
  'wedding events': 'wedding-venues',
  'marriage garden': 'marriage-gardens',
  'marriage gardens': 'marriage-gardens',
  'marriage-gardens': 'marriage-gardens',
  'wedding garden': 'marriage-gardens',
  'tent / mandap': 'marriage-gardens',
  'hotels & resorts': 'hotels-resorts',
  'hotels and resorts': 'hotels-resorts',
  'resorts & hotels': 'hotels-resorts',
  'resorts and hotels': 'hotels-resorts',
  'hotel': 'hotels-resorts',
  'hotels-resorts': 'hotels-resorts',
  'farmhouse': 'farmhouses',
  'farmhouses': 'farmhouses',
  'villa': 'farmhouses',
  'cafes & restaurants': 'cafes-restaurants',
  'cafés & restaurants': 'cafes-restaurants',
  'cafes and restaurants': 'cafes-restaurants',
  'cafe': 'cafes-restaurants',
  'café': 'cafes-restaurants',
  'restaurant': 'cafes-restaurants',
  'cafes-restaurants': 'cafes-restaurants',
  'rooftops & lounges': 'rooftops-lounges',
  'rooftop venues': 'rooftops-lounges',
  'rooftop venue': 'rooftops-lounges',
  'rooftop': 'rooftops-lounges',
  'lounge / bar': 'rooftops-lounges',
  'club': 'rooftops-lounges',
  'rooftops-lounges': 'rooftops-lounges',
  'birthday venues': 'birthday-party-venues',
  'birthday party': 'birthday-party-venues',
  'birthday party venues': 'birthday-party-venues',
  'birthday-party-venues': 'birthday-party-venues',
  'kids parties': 'birthday-party-venues',
  'corporate venues': 'corporate-event-venues',
  'corporate events': 'corporate-event-venues',
  'corporate event venues': 'corporate-event-venues',
  'corporate-event-venues': 'corporate-event-venues',
  'convention centre': 'corporate-event-venues',
  'conference hall': 'corporate-event-venues',
  'party lawn': 'party-lawns',
  'party lawns': 'party-lawns',
  'party-lawns': 'party-lawns',
  'resort': 'resorts',
  'resorts': 'resorts',
  'catering': 'catering-services',
  'caterers': 'catering-services',
  'catering services': 'catering-services',
  'catering-services': 'catering-services',
  'event planner': 'event-planners',
  'event planners': 'event-planners',
  'event-planners': 'event-planners',
  'decorator': 'decorators',
  'decorators': 'decorators',
  'dj': 'djs',
  'djs': 'djs',
};

export function resolveCategoryConfig(
  rawCategory: string | null | undefined,
  categories: SeoCategoryConfig[] = SEO_CATEGORIES
): SeoCategoryConfig | null {
  if (!rawCategory) return null;
  const trimmed = decodeURIComponent(String(rawCategory)).trim().toLowerCase();
  const mappedSlug = CATEGORY_ALIAS_SLUG_MAP[trimmed] || slugify(trimmed);

  const exact = categories.find(
    (c) =>
      c.slug === mappedSlug ||
      c.name.toLowerCase() === trimmed ||
      c.singular.toLowerCase() === trimmed ||
      c.aliases.some((a) => a.toLowerCase() === trimmed)
  );
  if (exact) return exact;

  return (
    categories.find((c) => c.aliases.some((a) => trimmed.includes(a.toLowerCase()))) ||
    null
  );
}

export function resolveCityConfig(
  rawCity: string | null | undefined,
  extraCities: SeoCityConfig[] = []
): SeoCityConfig | null {
  if (!rawCity) return null;
  const trimmed = decodeURIComponent(String(rawCity)).trim().toLowerCase();
  const cleanSlug = slugify(trimmed);
  const allCities = [...SEO_CITIES_DATA, ...extraCities];
  return (
    allCities.find(
      (c) =>
        c.slug === cleanSlug ||
        c.name.toLowerCase() === trimmed ||
        slugify(c.name) === cleanSlug
    ) || null
  );
}

export function resolveCityOrDynamic(
  rawCity: string,
  extraCities: SeoCityConfig[] = []
): SeoCityConfig {
  const existing = resolveCityConfig(rawCity, extraCities);
  if (existing) return existing;
  const formattedName = formatSlugToName(slugify(rawCity)) || rawCity;
  return {
    name: formattedName,
    slug: slugify(rawCity),
    hindiName: formattedName,
    state: DEFAULT_STATE,
    district: formattedName,
    localities: ['City Center', 'Main Market', 'Station Road', 'Bypass Road'],
    nearbyCities: ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital'],
    intro: `${formattedName} offers verified banquet spaces, celebration lawns, and event hospitality venues across ${DEFAULT_STATE}. Compare capacities, per-plate rates, and get free direct quotes on PartyDial.`,
  };
}

export function buildCleanCategoryUrl(categoryInput: string, cityInput?: string | null): string {
  const cat = resolveCategoryConfig(categoryInput);
  const catSlug = cat ? cat.slug : slugify(categoryInput) || 'banquet-halls';
  if (
    cityInput &&
    cityInput.trim() &&
    cityInput.trim().toLowerCase() !== 'all' &&
    cityInput.trim().toLowerCase() !== 'uttarakhand'
  ) {
    const citySlug = slugify(cityInput.split(',')[0].trim());
    if (citySlug) return `/venues/${citySlug}/${catSlug}`;
  }
  return `/venues/${DEFAULT_STATE_SLUG}/${catSlug}`;
}

export function buildVenueSeoCategoryUrl(categorySlug: string, citySlug?: string | null): string {
  if (citySlug && citySlug !== 'all' && citySlug !== DEFAULT_STATE_SLUG) {
    return `/venues/${citySlug}/${categorySlug}`;
  }
  return `/venues/${DEFAULT_STATE_SLUG}/${categorySlug}`;
}

export function mapCategoryToVenueFilterOptions(categorySlug: string): {
  venueTypes: string[];
  eventType: string;
} {
  switch (categorySlug) {
    case 'banquet-halls':
      return { venueTypes: ['Banquet Hall', 'Party Hall', 'Conference Hall'], eventType: '' };
    case 'wedding-venues':
      return { venueTypes: [], eventType: 'Wedding Events' };
    case 'marriage-gardens':
      return { venueTypes: ['Marriage Garden', 'Party Lawn', 'Lawn'], eventType: '' };
    case 'hotels-resorts':
      return {
        venueTypes: ['Hotel', 'Resort', 'Heritage Hotel', 'Boutique Resort'],
        eventType: '',
      };
    case 'farmhouses':
      return { venueTypes: ['Farmhouse', 'Villa'], eventType: '' };
    case 'cafes-restaurants':
      return { venueTypes: ['Cafe', 'Café', 'Restaurant'], eventType: '' };
    case 'rooftops-lounges':
      return { venueTypes: ['Rooftop Venue', 'Club Lounge', 'Lounge'], eventType: '' };
    case 'birthday-party-venues':
      return { venueTypes: [], eventType: 'Birthday Party' };
    case 'corporate-event-venues':
      return { venueTypes: [], eventType: 'Corporate Events' };
    case 'party-lawns':
      return { venueTypes: ['Party Lawn', 'Marriage Garden', 'Lawn'], eventType: '' };
    case 'resorts':
      return { venueTypes: ['Resort', 'Boutique Resort', 'Heritage Hotel'], eventType: '' };
    default:
      return { venueTypes: [], eventType: '' };
  }
}

export interface ParsedVenueSeoRoute {
  slug: string;
  city: SeoCityConfig | null;
  isStatewide: boolean;
  category: SeoCategoryConfig | null;
  venueTypes: string[];
  eventType: string;
  capacity: number;
  amenities: string[];
  h1: string;
  title: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  canonicalPath: string;
}

export function looksLikeSeoFilterSlug(rawSlug: string): boolean {
  const s = slugify(rawSlug);
  if (!s) return false;
  if (s === DEFAULT_STATE_SLUG) return true;
  if (SEO_CATEGORIES.some((c) => c.slug === s)) return true;
  if (SEO_CITIES_DATA.some((c) => c.slug === s)) return true;
  if (
    s.includes('-in-') ||
    s.startsWith('best-') ||
    s.startsWith('top-') ||
    s.startsWith('cheap-') ||
    s.startsWith('budget-') ||
    s.startsWith('luxury-')
  ) {
    return true;
  }
  return false;
}

export function parseVenueSeoSlug(
  rawSlug: string,
  cities: SeoCityConfig[] = SEO_CITIES_DATA
): ParsedVenueSeoRoute | null {
  const slug = slugify(decodeURIComponent(rawSlug || ''));
  if (!slug) return null;

  // 1. Direct state slug (/venues/uttarakhand)
  if (slug === DEFAULT_STATE_SLUG) {
    const focus = 'best event venues in uttarakhand';
    return {
      slug,
      city: null,
      isStatewide: true,
      category: null,
      venueTypes: [],
      eventType: '',
      capacity: 0,
      amenities: [],
      h1: `Best Event Venues & Party Places in ${DEFAULT_STATE}`,
      title: clampSeoText(`Event Venues & Party Places in ${DEFAULT_STATE} | PartyDial`, 60),
      metaDescription: clampSeoText(
        `Explore verified banquet halls, wedding venues, hotels, resorts & farmhouses across 24 cities in ${DEFAULT_STATE}. Get free quotes on PartyDial.`,
        155
      ),
      focusKeyword: focus,
      keywords: buildUttarakhandPageKeywords(focus, [
        'all event venues Uttarakhand',
        'wedding venues Uttarakhand',
        'banquet halls Uttarakhand',
      ]),
      canonicalPath: `/venues/${slug}`,
    };
  }

  // 2. Direct single-segment city hub (/venues/haldwani)
  const directCity = resolveCityConfig(slug, cities);
  if (directCity) {
    const focus = `best event venues in ${directCity.name.toLowerCase()}`;
    return {
      slug,
      city: directCity,
      isStatewide: false,
      category: null,
      venueTypes: [],
      eventType: '',
      capacity: 0,
      amenities: [],
      h1: `Event Venues & Party Places in ${directCity.name}`,
      title: clampSeoText(`Event Venues & Party Places in ${directCity.name} | PartyDial`, 60),
      metaDescription: clampSeoText(
        `Compare verified banquet halls, wedding venues, hotels, farmhouses & party places in ${directCity.name} (${directCity.hindiName}). Get free quotes.`,
        155
      ),
      focusKeyword: focus,
      keywords: buildCityHubKeywordList(directCity, 30),
      canonicalPath: `/venues/${directCity.slug}`,
    };
  }

  // 3. Direct single-segment category (/venues/wedding-venues)
  const exactCatSlug = CATEGORY_ALIAS_SLUG_MAP[slug] || slug;
  const directCat = SEO_CATEGORIES.find((c) => c.slug === exactCatSlug) || null;
  if (directCat) {
    const mapped = mapCategoryToVenueFilterOptions(directCat.slug);
    const focus = buildFocusKeyword(directCat.name, DEFAULT_STATE);
    return {
      slug,
      city: null,
      isStatewide: true,
      category: directCat,
      venueTypes: mapped.venueTypes,
      eventType: mapped.eventType,
      capacity: 0,
      amenities: [],
      h1: `${directCat.name} in ${DEFAULT_STATE}`,
      title:
        `${directCat.name} in ${DEFAULT_STATE} - Prices & Reviews | PartyDial`.length <= 60
          ? `${directCat.name} in ${DEFAULT_STATE} - Prices & Reviews | PartyDial`
          : clampSeoText(`${directCat.name} in ${DEFAULT_STATE} | PartyDial`, 60),
      metaDescription: clampSeoText(
        `Find verified ${directCat.name.toLowerCase()} across ${cities.length} cities in ${DEFAULT_STATE}. Compare prices, photos & get free quotes.`,
        155
      ),
      focusKeyword: focus,
      keywords: buildCategoryKeywordList(directCat, DEFAULT_STATE, [], 30),
      canonicalPath: `/venues/${DEFAULT_STATE_SLUG}/${directCat.slug}`,
    };
  }

  // 4. Natural long-tail query route (e.g. best-hotel-for-wedding-in-haldwani)
  if (!looksLikeSeoFilterSlug(slug)) {
    return null;
  }

  let matchedCity: SeoCityConfig | null = null;
  const inMatch = slug.match(/-in-([a-z0-9-]+)$/);
  if (inMatch && inMatch[1]) {
    matchedCity =
      resolveCityConfig(inMatch[1], cities) ||
      (inMatch[1] === DEFAULT_STATE_SLUG ? null : resolveCityOrDynamic(inMatch[1], cities));
  } else {
    for (const c of cities) {
      if (slug.includes(`-${c.slug}`) || slug.startsWith(`${c.slug}-`)) {
        matchedCity = c;
        break;
      }
    }
  }

  const venueTypes: string[] = [];
  if (/(^|-)hotels?(-|$)/.test(slug)) venueTypes.push('Hotel');
  if (/(^|-)resorts?(-|$)/.test(slug)) venueTypes.push('Resort', 'Boutique Resort');
  if (/(^|-)banquet(-halls?)?(-|$)|marriage-hall|function-hall/.test(slug))
    venueTypes.push('Banquet Hall', 'Party Hall');
  if (/(^|-)farmhouses?(-|$)/.test(slug)) venueTypes.push('Farmhouse', 'Villa');
  if (/(^|-)marriage-gardens?(-|$)/.test(slug)) venueTypes.push('Marriage Garden', 'Party Lawn');
  if (/(^|-)(party-)?lawns?(-|$)/.test(slug)) venueTypes.push('Party Lawn', 'Marriage Garden');
  if (/(^|-)rooftops?(-|$)|lounges?/.test(slug)) venueTypes.push('Rooftop Venue', 'Club Lounge');
  if (/(^|-)cafes?(-|$)|restaurants?/.test(slug)) venueTypes.push('Cafe', 'Restaurant');
  if (/(^|-)conference-halls?(-|$)/.test(slug)) venueTypes.push('Conference Hall');

  let eventType = '';
  if (/wedding|shaadi|sangeet|mehendi|haldi|reception|marriage/.test(slug)) {
    eventType = 'Wedding Events';
  } else if (/birthday|kids/.test(slug)) {
    eventType = 'Birthday Party';
  } else if (/corporate|conference|seminar|meeting|office|offsite/.test(slug)) {
    eventType = 'Corporate Events';
  } else if (/engagement|ring-ceremony/.test(slug)) {
    eventType = 'Engagement Ceremony';
  } else if (/anniversary/.test(slug)) {
    eventType = 'Anniversary Party';
  } else if (/bachelor/.test(slug)) {
    eventType = 'Bachelor / Bachelorette Party';
  } else if (/kitty/.test(slug)) {
    eventType = 'Kitty Party';
  }

  const capMatch = slug.match(/(?:for-)?(\d{2,4})-(?:guests?|pax|people)/);
  const capacity = capMatch ? parseInt(capMatch[1], 10) : 0;

  const amenities: string[] = [];
  if (/(^|-)ac(-|$)/.test(slug)) amenities.push('Air Conditioned Hall');
  if (/parking/.test(slug)) amenities.push('Parking Available');
  if (/dj|music/.test(slug)) amenities.push('DJ or Music System');

  // Avoid rejecting natural slugs without city OR category match
  const detectedCat =
    (venueTypes.includes('Hotel') && venueTypes.includes('Resort') && resolveCategoryConfig('hotels-resorts')) ||
    (venueTypes.includes('Hotel') && resolveCategoryConfig('hotels-resorts')) ||
    (venueTypes.includes('Resort') && resolveCategoryConfig('resorts')) ||
    (venueTypes.includes('Banquet Hall') && resolveCategoryConfig('banquet-halls')) ||
    (venueTypes.includes('Farmhouse') && resolveCategoryConfig('farmhouses')) ||
    (venueTypes.includes('Marriage Garden') && resolveCategoryConfig('marriage-gardens')) ||
    (venueTypes.includes('Party Lawn') && resolveCategoryConfig('party-lawns')) ||
    (venueTypes.includes('Rooftop Venue') && resolveCategoryConfig('rooftops-lounges')) ||
    (venueTypes.includes('Cafe') && resolveCategoryConfig('cafes-restaurants')) ||
    (eventType === 'Wedding Events' && resolveCategoryConfig('wedding-venues')) ||
    (eventType === 'Birthday Party' && resolveCategoryConfig('birthday-party-venues')) ||
    (eventType === 'Corporate Events' && resolveCategoryConfig('corporate-event-venues')) ||
    null;

  if (!matchedCity && !detectedCat && venueTypes.length === 0 && !eventType) {
    return null;
  }

  const minorWords = new Set(['for', 'in', 'with', 'near', 'and', 'to', 'of', 'under', 'on']);
  const h1 = slug
    .split('-')
    .map((word, idx) =>
      idx > 0 && minorWords.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
  const focusKeyword = slug.replace(/-/g, ' ');
  const locName = matchedCity?.name || DEFAULT_STATE;
  const baseKeywords = detectedCat
    ? buildCategoryKeywordList(detectedCat, locName, matchedCity?.localities || [], 30)
    : buildUttarakhandPageKeywords(focusKeyword, []);

  return {
    slug,
    city: matchedCity,
    isStatewide: !matchedCity,
    category: detectedCat,
    venueTypes: Array.from(new Set(venueTypes)),
    eventType,
    capacity,
    amenities,
    h1,
    title:
      `${h1} - Prices & Reviews | PartyDial`.length <= 60
        ? `${h1} - Prices & Reviews | PartyDial`
        : `${h1} | PartyDial`.length <= 60
          ? `${h1} | PartyDial`
          : `${clampSeoText(h1, 48)} | PartyDial`,
    metaDescription: clampSeoText(
      `Compare verified ${focusKeyword}. View per-plate prices, guest capacity, photos & get free quotes directly on PartyDial.`,
      155
    ),
    focusKeyword,
    keywords: dedupeKeywords([focusKeyword, h1.toLowerCase(), ...baseKeywords]),
    canonicalPath: `/venues/${slug}`,
  };
}

export function getPrimaryVenueCategorySlug(venue: {
  venueType?: string;
  eventTypes?: string | unknown[];
}): string {
  const rawType = String(venue.venueType || '')
    .split(',')[0]
    .trim();
  const cat = resolveCategoryConfig(rawType);
  if (cat) return cat.slug;
  return 'banquet-halls';
}

export function getVenueSlug(venue: { $id?: string; id?: string; venueName?: string; name?: string }): string {
  const namePart = slugify(venue.venueName || venue.name || 'venue') || 'venue';
  const idPart = String(venue.$id || venue.id || '').trim();
  if (!idPart) return namePart;
  if (namePart === idPart || idPart.includes('-')) return idPart;
  return `${namePart}-${idPart}`;
}

export function getVenueCanonicalPath(venue: {
  $id?: string;
  id?: string;
  venueName?: string;
  name?: string;
  city?: string;
  venueType?: string;
}): string {
  const citySlug = slugify(String(venue.city || '').split(',')[0] || 'uttarakhand') || DEFAULT_STATE_SLUG;
  const catSlug = getPrimaryVenueCategorySlug(venue);
  const vSlug = getVenueSlug(venue);
  return `/${citySlug}/${catSlug}/${vSlug}`;
}

export function extractVenueIdFromSlug(rawSlug: string): string {
  const raw = String(rawSlug || '').trim();
  if (!raw) return '';
  if (!raw.includes('-')) return raw;
  const mockIds = [
    'the-royal-ballroom',
    'grand-palace-hotel',
    'luna-rooftop-lounge',
    'emerald-gardens',
    'oceanic-resort',
  ];
  const matchedMock = mockIds.find((m) => raw === m || raw.endsWith(`-${m}`));
  if (matchedMock) return matchedMock;
  return raw.split('-').pop() || raw;
}

export function clampSeoText(text: string, maxLen: number): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > Math.floor(maxLen * 0.6) ? cut.slice(0, lastSpace) : cut).trim();
}

export function buildCityCategoryTitle(categoryName: string, cityName: string): string {
  const full = `Best ${categoryName} in ${cityName} - Prices, Photos & Reviews | PartyDial`;
  if (full.length <= 60) return full;
  const medium = `Best ${categoryName} in ${cityName} - Prices & Reviews | PartyDial`;
  if (medium.length <= 60) return medium;
  const compact = `Best ${categoryName} in ${cityName} | PartyDial`;
  if (compact.length <= 60) return compact;
  return clampSeoText(`${categoryName} in ${cityName} | PartyDial`, 60);
}

export function buildCityCategoryMetaDescription(opts: {
  count: number;
  categoryName: string;
  cityName: string;
  minPrice: number;
}): string {
  const { count, categoryName, cityName, minPrice } = opts;
  const countPrefix = count > 0 ? `${count}+ ` : 'Verified ';
  const priceBit = minPrice > 0 ? ` Prices from Rs ${minPrice.toLocaleString('en-IN')},` : '';
  const desc = `Compare ${countPrefix}${categoryName} in ${cityName}.${priceBit} photos, capacity and reviews. Get free quotes on PartyDial.`;
  return clampSeoText(desc, 155);
}

export function stableHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function buildCityCategoryIntro(opts: {
  city: SeoCityConfig;
  category: SeoCategoryConfig;
  count: number;
  minPrice: number;
  maxPrice: number;
  topAreas: string[];
}): string {
  const { city, category, count, minPrice, maxPrice, topAreas } = opts;
  const areasText =
    topAreas.length > 0
      ? topAreas.slice(0, 3).join(', ')
      : city.localities.slice(0, 3).join(', ');
  const priceText =
    minPrice > 0
      ? maxPrice > minPrice
        ? `from Rs ${minPrice.toLocaleString('en-IN')} to Rs ${maxPrice.toLocaleString('en-IN')}`
        : `starting at Rs ${minPrice.toLocaleString('en-IN')}`
      : 'flexible per-plate and custom event packages';
  const localSnippet = city.intro || '';
  const countLabel =
    count > 0
      ? `${count} verified local listings`
      : `verified nearby listings across ${city.nearbyCities.slice(0, 2).join(' and ')}`;

  const primaryLower = `best ${category.name.toLowerCase()} in ${city.name}`;
  const variant = stableHash(`${city.slug}:${category.slug}`) % 3;

  if (variant === 0) {
    return `Searching for the ${primaryLower} (${city.hindiName})? PartyDial helps you compare ${countLabel} with ${priceText} across sought-after areas such as ${areasText}. ${localSnippet} Review real capacities, veg and non-veg menu options, parking availability, and verified customer ratings to request free direct quotes with zero brokerage.`;
  }
  if (variant === 1) {
    return `Discover the ${primaryLower} for weddings, birthdays, family functions, and corporate events. ${localSnippet} With ${countLabel} and pricing ${priceText}, guests frequently shortlist properties around ${areasText}. Compare photos, indoor/outdoor amenities, and transparent starting packages before contacting owners directly on PartyDial.`;
  }
  return `Planning a celebration and comparing the ${primaryLower}? Explore ${countLabel} spanning ${areasText}, with options ${priceText}. ${localSnippet} Whether you need an intimate gathering space or a large multi-function property, PartyDial connects you directly with verified venues in ${city.name} (${city.hindiName}) for fast availability checks.`;
}

export function doesVenueMatchCategory(
  venue: { venueType?: string; eventTypes?: string | unknown[]; description?: string },
  category: SeoCategoryConfig
): boolean {
  const venueTypeText = String(venue.venueType || '').toLowerCase();
  const eventTypesText = Array.isArray(venue.eventTypes)
    ? venue.eventTypes.join(' ').toLowerCase()
    : String(venue.eventTypes || '').toLowerCase();

  const haystack = `${venueTypeText} ${eventTypesText}`;
  if (
    category.aliases.some((alias) => haystack.includes(alias.toLowerCase())) ||
    haystack.includes(category.name.toLowerCase()) ||
    haystack.includes(category.singular.toLowerCase())
  ) {
    return true;
  }

  // Helpful cross-matching for wedding/birthday/corporate event types on general banquet/hotel venues
  if (category.slug === 'wedding-venues') {
    return (
      haystack.includes('wedding') ||
      haystack.includes('banquet') ||
      haystack.includes('marriage garden') ||
      haystack.includes('resort')
    );
  }
  if (category.slug === 'birthday-party-venues') {
    return (
      haystack.includes('birthday') ||
      haystack.includes('kids') ||
      haystack.includes('cafe') ||
      haystack.includes('lounge') ||
      haystack.includes('banquet')
    );
  }
  if (category.slug === 'corporate-event-venues') {
    return (
      haystack.includes('corporate') ||
      haystack.includes('conference') ||
      haystack.includes('hotel') ||
      haystack.includes('resort')
    );
  }
  return false;
}

export function doesVenueMatchCity(
  venue: { city?: string; address?: string; landmark?: string; state?: string },
  city: SeoCityConfig
): boolean {
  const vCity = String(venue.city || '').trim().toLowerCase();
  const cLower = city.name.toLowerCase();
  const compactVenue = vCity.replace(/\s+/g, '');
  const compactCity = cLower.replace(/\s+/g, '');
  if (vCity === cLower || compactVenue === compactCity) return true;
  if (vCity.includes(cLower) || compactVenue.includes(compactCity)) return true;
  if (city.district && vCity === city.district.toLowerCase()) return true;
  return false;
}

export function extractVenueStartingPrice(venue: {
  perPlateVeg?: string | number;
  perPlateNonVeg?: string | number;
  price?: number;
}): number {
  const veg = Number(venue.perPlateVeg || 0);
  const nonVeg = Number(venue.perPlateNonVeg || 0);
  const legacy = Number(venue.price || 0);
  const positives = [veg, nonVeg, legacy].filter((n) => Number.isFinite(n) && n > 0);
  return positives.length > 0 ? Math.min(...positives) : 0;
}

export function fillTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.entries(vars).reduce(
    (acc, [key, val]) => acc.replaceAll(`{${key}}`, String(val)),
    template
  );
}

function dedupeKeywords(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = String(item || '').replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function buildFocusKeyword(categoryName: string, locationName: string): string {
  return `best ${categoryName.toLowerCase()} in ${locationName.toLowerCase()}`;
}

export function buildCategoryKeywordList(
  category: SeoCategoryConfig,
  locationName: string,
  topAreas: string[] = [],
  minCount = 30
): string[] {
  const primary = buildFocusKeyword(category.name, locationName);
  const replaced = category.relatedKeywords.map((kw) => kw.replace(/\{c\}/g, locationName));
  const areaKeywords = topAreas
    .slice(0, 5)
    .flatMap((area) => [
      `${category.name.toLowerCase()} near ${area} ${locationName}`,
      `${category.singular.toLowerCase()} in ${area} ${locationName}`,
    ]);
  const fallbackExtras = [
    `top rated ${category.name.toLowerCase()} in ${locationName}`,
    `verified ${category.name.toLowerCase()} in ${locationName}`,
    `affordable ${category.name.toLowerCase()} in ${locationName}`,
    `best ${category.singular.toLowerCase()} price in ${locationName}`,
    `${category.singular.toLowerCase()} with parking in ${locationName}`,
    `${category.singular.toLowerCase()} reviews in ${locationName}`,
  ];

  const merged = dedupeKeywords([primary, ...replaced, ...areaKeywords, ...fallbackExtras]);
  return merged.length >= minCount ? merged : merged;
}

export function buildCityHubKeywordList(city: SeoCityConfig, minCount = 30): string[] {
  const focus = `best event venues in ${city.name.toLowerCase()}`;
  const list = [
    focus,
    `party venues in ${city.name}`,
    `event venues in ${city.name}`,
    `banquet halls in ${city.name}`,
    `wedding venues in ${city.name}`,
    `marriage gardens in ${city.name}`,
    `hotels and resorts in ${city.name}`,
    `farmhouses in ${city.name}`,
    `party cafes and restaurants in ${city.name}`,
    `rooftops and lounges in ${city.name}`,
    `birthday party venues in ${city.name}`,
    `corporate event venues in ${city.name}`,
    `party lawns in ${city.name}`,
    `resorts for wedding in ${city.name}`,
    `catering services in ${city.name}`,
    `event planners in ${city.name}`,
    `wedding decorators in ${city.name}`,
    `DJs in ${city.name}`,
    `AC banquet hall in ${city.name}`,
    `budget wedding venue in ${city.name}`,
    `luxury party venue in ${city.name}`,
    `shaadi venue in ${city.name}`,
    `kids birthday party hall in ${city.name}`,
    `conference hall in ${city.name}`,
    `venue booking in ${city.name}`,
    `party places near me ${city.name}`,
    `${city.name} party hall price`,
    `${city.name} banquet per plate rate`,
    `verified event venues in ${city.name}`,
    ...city.localities.slice(0, 6).map((area) => `event venues near ${area} ${city.name}`),
    `${city.hindiName} banquet hall`,
  ];

  const deduped = dedupeKeywords(list);
  return deduped.length >= minCount ? deduped : deduped;
}

export function buildVenueKeywordList(opts: {
  venueName: string;
  singular: string;
  categoryName: string;
  cityName: string;
  area: string;
  eventTypes?: string[];
}): { focusKeyword: string; keywords: string[] } {
  const { venueName, singular, categoryName, cityName, area, eventTypes = [] } = opts;
  const focusKeyword = `${venueName.toLowerCase()} ${area.toLowerCase()} ${cityName.toLowerCase()}`;
  const raw = [
    focusKeyword,
    venueName,
    `${venueName} ${cityName}`,
    `${venueName} ${area}`,
    `${venueName} price`,
    `${venueName} per plate rate`,
    `${venueName} contact number`,
    `${venueName} reviews`,
    `${venueName} photos`,
    `${venueName} capacity`,
    `${venueName} booking`,
    `${venueName} ${singular}`,
    `best ${categoryName.toLowerCase()} in ${cityName}`,
    `${singular} in ${area} ${cityName}`,
    `${categoryName.toLowerCase()} near ${area}`,
    `${singular} booking in ${cityName}`,
    `wedding venue ${venueName} ${cityName}`,
    `banquet hall ${venueName}`,
    `birthday party at ${venueName}`,
    `engagement ceremony at ${venueName}`,
    `reception venue ${venueName}`,
    `AC party hall in ${cityName}`,
    `party venue with parking in ${cityName}`,
    `verified ${singular.toLowerCase()} in ${cityName}`,
    `affordable ${categoryName.toLowerCase()} in ${cityName}`,
    `wedding halls in ${cityName}`,
    `event venues in ${cityName}`,
    `function hall near ${area} ${cityName}`,
    `get free quotes ${venueName}`,
    `PartyDial ${venueName}`,
    ...eventTypes.slice(0, 6).map((ev) => `${ev} venue ${venueName} ${cityName}`),
  ];

  return { focusKeyword, keywords: dedupeKeywords(raw) };
}

export function buildUttarakhandPageKeywords(focusKeyword: string, extra: string[]): string[] {
  const baseCities = [
    'Dehradun',
    'Haldwani',
    'Haridwar',
    'Rishikesh',
    'Nainital',
    'Rudrapur',
    'Kashipur',
    'Roorkee',
    'Mussoorie',
    'Ramnagar',
  ];
  const filler = [
    'banquet halls in Uttarakhand',
    'wedding venues in Uttarakhand',
    'party places in Uttarakhand',
    'marriage gardens in Uttarakhand',
    'farmhouses for party in Uttarakhand',
    'resorts for wedding in Uttarakhand',
    'birthday party venues in Uttarakhand',
    'corporate event venues in Uttarakhand',
    'catering services in Uttarakhand',
    'event planners in Uttarakhand',
    'live parties in Uttarakhand',
    'zero brokerage venue booking',
    'PartyDial Uttarakhand',
    ...baseCities.map((c) => `event venues in ${c}`),
  ];
  return dedupeKeywords([focusKeyword, ...extra, ...filler]);
}
