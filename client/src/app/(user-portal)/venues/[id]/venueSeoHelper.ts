import { cache } from 'react';
import { getSiteUrl } from '@/config/seo-data';
import { getAppwriteImageUrl, parsePhotos } from '@/shared/utils/image';
import {
  extractVenueIdFromSlug,
  getVenueCanonicalPath,
  resolveCategoryConfig,
} from '@/shared/utils/seo-utils';
import { MOCK_VENUES } from '@/data/venues';

export interface VenueDoc {
  $id: string;
  venueName?: string;
  venueType?: string;
  description?: string;
  address?: string;
  landmark?: string;
  city?: string;
  state?: string;
  pincode?: string;
  contactNumber?: string;
  perPlateVeg?: string | number;
  perPlateNonVeg?: string | number;
  capacity?: number;
  photos?: string | unknown[];
  amenities?: string | unknown[];
  packages?: string | Record<string, unknown>;
  publicIntake?: Record<string, unknown> | null;
  subscriptionPlan?: string;
  subscriptionExpiry?: string;
  isVerified?: boolean;
  status?: string;
  userId?: string;
  $createdAt?: string;
  $updatedAt?: string;
}

export function buildVenueFaqs(venue: VenueDoc): Array<{ question: string; answer: string }> {
  const venueName = venue.venueName || 'this venue';
  const city = venue.city || 'Uttarakhand';
  const area = String(venue.landmark || venue.address || '').split(',')[0].trim() || city;
  const cat = resolveCategoryConfig(String(venue.venueType || '').split(',')[0]);
  const singular = cat?.singular || venue.venueType || 'Event Venue';
  const veg = Number(venue.perPlateVeg || 0);
  const nonVeg = Number(venue.perPlateNonVeg || 0);
  const cap = Number(venue.capacity || 0);

  return [
    {
      question: `What is the starting per-plate price at ${venueName} in ${city}?`,
      answer:
        veg > 0
          ? `Vegetarian menus at ${venueName} start from ₹${veg.toLocaleString('en-IN')} per plate${nonVeg > 0 ? ` and non-veg options start around ₹${nonVeg.toLocaleString('en-IN')} per plate` : ''}. Request a free custom quote on PartyDial for exact event-date rates.`
          : `${venueName} offers customized per-plate and event packages depending on guest count, menu, and season. Click Get Best Rates on PartyDial for a free direct quote.`,
    },
    {
      question: `What is the guest capacity of ${venueName}?`,
      answer:
        cap > 0
          ? `${venueName} can accommodate up to ${cap.toLocaleString('en-IN')} guests depending on floating or banquet seating layout.`
          : `${venueName} offers flexible event capacity for intimate functions, family celebrations, and group gatherings in ${city}.`,
    },
    {
      question: `Where is ${venueName} located in ${city}?`,
      answer: `${venueName} is located at ${venue.landmark || venue.address || `${area}, ${city}`}${venue.pincode ? ` (${venue.pincode})` : ''}, ${venue.state || 'Uttarakhand'}.`,
    },
    {
      question: `What types of events can be hosted at ${venueName}?`,
      answer: `As a verified ${singular.toLowerCase()} in ${city}, ${venueName} hosts weddings, engagements, receptions, sangeet/mehendi ceremonies, birthday parties, anniversaries, and corporate gatherings.`,
    },
    {
      question: `How can I check availability or book a site visit for ${venueName}?`,
      answer: `Submit your event date and guest count in the Get Free Customized Quotes form on this page to connect directly with ${venueName} with zero brokerage.`,
    },
  ];
}

export interface ReviewDoc {
  $id: string;
  venueId: string;
  userName?: string;
  userEmail?: string;
  rating: number;
  comment?: string;
  vendorReply?: string;
  $createdAt: string;
  $updatedAt?: string;
}

export interface RatingStats {
  avg: string;
  numericAvg: number;
  total: number;
  breakdown: number[];
}

export function normalizeVenueId(rawId: string): string {
  return extractVenueIdFromSlug(rawId);
}

export function getServerApiBase(): string {
  const serverUrl =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'https://party-dial-product-server.onrender.com/api';
  const clean = serverUrl.replace(/\/+$/, '').replace('http://localhost:', 'http://127.0.0.1:');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

export function computeRatingStats(reviews: ReviewDoc[]): RatingStats {
  if (!reviews || reviews.length === 0) {
    return { avg: '0.0', numericAvg: 0, total: 0, breakdown: [0, 0, 0, 0, 0] };
  }
  const total = reviews.length;
  const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
  const numericAvg = Number((sum / total).toFixed(1));
  const counts = [0, 0, 0, 0, 0];
  reviews.forEach((r) => {
    const idx = Math.floor(Number(r.rating)) - 1;
    if (idx >= 0 && idx < 5) counts[idx] += 1;
  });
  return {
    avg: numericAvg.toFixed(1),
    numericAvg,
    total,
    breakdown: [...counts].reverse(),
  };
}

export const fetchVenueAndReviewsServer = cache(async (rawId: string): Promise<{
  id: string;
  venue: VenueDoc | null;
  reviews: ReviewDoc[];
  stats: RatingStats;
  images: string[];
  canonicalPath: string;
}> => {
  const id = normalizeVenueId(rawId);
  const baseUrlApi = getServerApiBase();
  const isDev = process.env.NODE_ENV === 'development';
  const timeoutMs = isDev ? 5000 : 4000;
  const fetchInit: RequestInit & { next?: { revalidate: number } } = isDev
    ? { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    : { next: { revalidate: 300 }, signal: AbortSignal.timeout(timeoutMs) };

  try {
    const [venueRes, reviewsRes] = await Promise.all([
      fetch(`${baseUrlApi}/venues/${id}`, fetchInit),
      fetch(`${baseUrlApi}/venues/${id}/reviews`, fetchInit),
    ]);

    const venueJson = venueRes.ok ? await venueRes.json().catch(() => null) : null;
    const reviewsJson = reviewsRes.ok ? await reviewsRes.json().catch(() => null) : null;

    let venue: VenueDoc | null =
      venueJson?.status === 'success' && venueJson?.data && venueJson.data.isVerified
        ? (venueJson.data as VenueDoc)
        : null;

    if (!venue) {
      const mockMatch = MOCK_VENUES.find((m) => m.id === id);
      if (mockMatch) {
        venue = {
          $id: mockMatch.id,
          venueName: mockMatch.name,
          venueType: mockMatch.type,
          landmark: mockMatch.location,
          city: mockMatch.city,
          state: 'Uttarakhand',
          capacity: mockMatch.capacity,
          perPlateVeg: mockMatch.price,
          photos: [mockMatch.img],
          isVerified: true,
        };
      }
    }

    const reviews: ReviewDoc[] =
      reviewsJson?.status === 'success' && Array.isArray(reviewsJson.data)
        ? (reviewsJson.data as ReviewDoc[])
        : [];

    const images = venue
      ? parsePhotos(venue.photos).map((p) => getAppwriteImageUrl(p.id))
      : [];

    const canonicalPath = venue
      ? getVenueCanonicalPath({
          $id: venue.$id,
          venueName: venue.venueName,
          city: venue.city,
          venueType: venue.venueType,
        })
      : `/venues/${id}`;

    return {
      id,
      venue,
      reviews,
      stats: computeRatingStats(reviews),
      images,
      canonicalPath,
    };
  } catch (error) {
    console.error('SSR fetchVenueAndReviewsServer failed:', error);
    return {
      id,
      venue: null,
      reviews: [],
      stats: computeRatingStats([]),
      images: [],
      canonicalPath: `/venues/${id}`,
    };
  }
});

export function buildVenueSchemaJsonLd(params: {
  id: string;
  venue: VenueDoc;
  reviews: ReviewDoc[];
  stats: RatingStats;
  images: string[];
  canonicalPath?: string;
}) {
  const { id, venue, reviews, stats, images, canonicalPath } = params;
  const siteUrl = getSiteUrl();
  const resolvedPath =
    canonicalPath ||
    getVenueCanonicalPath({
      $id: venue.$id || id,
      venueName: venue.venueName,
      city: venue.city,
      venueType: venue.venueType,
    });
  const venueUrl = `${siteUrl}${resolvedPath}`;
  const vegPrice = Number(venue.perPlateVeg || 0);
  const category = resolveCategoryConfig(String(venue.venueType || '').split(',')[0]);

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['EventVenue', 'LocalBusiness'],
    '@id': venueUrl,
    name: venue.venueName || 'Party Venue',
    description:
      venue.description ||
      `${venue.venueName || 'Verified venue'} is a ${category?.singular || venue.venueType || 'banquet venue'} in ${venue.city || 'Uttarakhand'} listed on PartyDial.`,
    url: venueUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: venue.address || venue.landmark || undefined,
      addressLocality: venue.city || undefined,
      addressRegion: venue.state || 'Uttarakhand',
      postalCode: venue.pincode || undefined,
      addressCountry: 'IN',
    },
    ...(venue.city
      ? {
          areaServed: {
            '@type': 'City',
            name: venue.city,
          },
        }
      : {}),
    ...(venue.capacity && Number(venue.capacity) > 0
      ? { maximumAttendeeCapacity: Number(venue.capacity) }
      : {}),
  };

  if (images.length > 0) {
    schema.image = images.slice(0, 6);
  }
  if (venue.contactNumber) {
    schema.telephone = String(venue.contactNumber);
  }
  if (vegPrice > 0) {
    schema.priceRange = `₹${vegPrice} per plate`;
  }

  // Only emit aggregateRating when real reviews exist
  if (stats.total > 0 && stats.numericAvg > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: stats.numericAvg,
      reviewCount: stats.total,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const validReviews = reviews
    .filter((r) => Number(r.rating) >= 1 && Number(r.rating) <= 5 && (r.comment || '').trim())
    .slice(0, 50);

  if (validReviews.length > 0) {
    schema.review = validReviews.map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.userName || 'Verified Guest',
      },
      datePublished: r.$createdAt ? new Date(r.$createdAt).toISOString().split('T')[0] : undefined,
      reviewBody: r.comment,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: Number(r.rating),
        bestRating: 5,
        worstRating: 1,
      },
    }));
  }

  return schema;
}
