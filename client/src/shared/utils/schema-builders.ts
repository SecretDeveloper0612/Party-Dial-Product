import { DEFAULT_STATE, DEFAULT_STATE_SLUG, getSiteUrl } from '@/config/seo-data';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function absoluteUrl(pathOrUrl: string): string {
  const siteUrl = getSiteUrl();
  if (!pathOrUrl) return siteUrl;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${siteUrl}${normalized === '/' ? '' : normalized}`;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

export function buildItemListSchema(
  name: string,
  items: Array<{
    name: string;
    url: string;
    image?: string;
    price?: number;
    city?: string;
    area?: string;
    rating?: number;
    reviewCount?: number;
  }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => {
      const entity: Record<string, unknown> = {
        '@type': 'EventVenue',
        name: item.name,
        url: absoluteUrl(item.url),
      };
      if (item.image) entity.image = item.image;
      if (item.price && item.price > 0) entity.priceRange = `₹${item.price}`;
      if (item.city || item.area) {
        entity.address = {
          '@type': 'PostalAddress',
          addressLocality: item.area || item.city || DEFAULT_STATE,
          addressRegion: item.city || DEFAULT_STATE,
          addressCountry: 'IN',
        };
      }
      if (item.rating && item.rating > 0 && item.reviewCount && item.reviewCount > 0) {
        entity.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: item.rating,
          reviewCount: item.reviewCount,
          bestRating: 5,
          worstRating: 1,
        };
      }
      return {
        '@type': 'ListItem',
        position: index + 1,
        url: absoluteUrl(item.url),
        item: entity,
      };
    }),
  };
}

export function buildFaqSchema(faqs: Array<{ question: string; answer: string }>) {
  const valid = (faqs || []).filter((f) => f && f.question && f.answer);
  if (valid.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHomeSchemas() {
  const siteUrl = getSiteUrl();
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'PartyDial',
    legalName: 'Preet Tech OPC Private Limited',
    url: siteUrl,
    logo: `${siteUrl}/logo-nav-crisp.png`,
    telephone: '+91-8679933302',
    email: 'support@partydial.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Near Krishna Hospital, Subhash Nagar, Bhotia Parao',
      addressLocality: 'Haldwani',
      addressRegion: 'Uttarakhand',
      postalCode: '263139',
      addressCountry: 'IN',
    },
    areaServed: {
      '@type': 'State',
      name: DEFAULT_STATE,
    },
    sameAs: [
      'https://www.facebook.com/partydial',
      'https://www.instagram.com/partydial_/',
    ],
  };

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'PartyDial',
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/venues?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  return { organization, website };
}

export function buildPartyEventSchema(party: {
  slug: string;
  id?: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  city: string;
  locality?: string;
  venueName?: string;
  address?: string;
  coverImage?: string;
  lowestPrice?: number;
  hostName?: string;
}) {
  const siteUrl = getSiteUrl();
  const partyUrl = `${siteUrl}/parties/${party.slug || party.id}`;
  const startDate = party.startTime ? `${party.date}T${party.startTime}:00+05:30` : party.date;

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: party.title,
    description: party.description || `${party.title} in ${party.city}`,
    startDate,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    url: partyUrl,
    ...(party.coverImage ? { image: [party.coverImage] } : {}),
    location: {
      '@type': 'Place',
      name: party.venueName || party.locality || party.city,
      address: {
        '@type': 'PostalAddress',
        streetAddress: party.address || party.locality || party.city,
        addressLocality: party.city,
        addressRegion: DEFAULT_STATE,
        addressCountry: 'IN',
      },
    },
    ...(party.hostName
      ? {
          organizer: {
            '@type': 'Organization',
            name: party.hostName,
          },
        }
      : {}),
    ...(typeof party.lowestPrice === 'number'
      ? {
          offers: {
            '@type': 'Offer',
            url: partyUrl,
            price: String(party.lowestPrice),
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };
}

export function stateBreadcrumbs(categoryName: string, categorySlug: string): BreadcrumbItem[] {
  return [
    { name: 'Home', url: '/' },
    { name: DEFAULT_STATE, url: `/${DEFAULT_STATE_SLUG}/banquet-halls` },
    { name: categoryName, url: `/${DEFAULT_STATE_SLUG}/${categorySlug}` },
  ];
}
