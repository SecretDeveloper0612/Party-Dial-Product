import { Metadata } from 'next';
import { DEFAULT_STATE, DEFAULT_STATE_SLUG, SEO_CATEGORIES, getSiteUrl } from '@/config/seo-data';
import {
  buildVenuesPresetForCityHub,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
  sortVenuesByRelevance,
} from '@/shared/lib/server-seo';
import {
  buildCategoryKeywordList,
  clampSeoText,
  doesVenueMatchCategory,
  doesVenueMatchCity,
  looksLikeSeoFilterSlug,
  parseVenueSeoSlug,
  resolveCategoryConfig,
} from '@/shared/utils/seo-utils';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildItemListSchema,
} from '@/shared/utils/schema-builders';
import VenuesListingView, {
  type VenuesListingSeoPreset,
} from '@/shared/components/venues/VenuesListingView';
import VenueDetailClient from '@/shared/components/venues/VenueDetailClient';
import {
  buildVenueFaqs,
  buildVenueSchemaJsonLd,
  fetchVenueAndReviewsServer,
} from './venueSeoHelper';
import { buildVenueKeywordList } from '@/shared/utils/seo-utils';

export const revalidate = 300;
export const dynamicParams = true;

interface Props {
  params: Promise<{ id: string }>;
}

async function resolveSeoOrVenue(rawId: string) {
  if (looksLikeSeoFilterSlug(rawId)) {
    const [venues, bootstrap] = await Promise.all([
      getVerifiedVenuesServer(),
      getSeoBootstrapServer(),
    ]);
    const seoRoute = parseVenueSeoSlug(rawId, bootstrap.cities);
    if (seoRoute) {
      return { kind: 'seo' as const, venueResult: null, venues, bootstrap, seoRoute };
    }
  }

  const venueResult = await fetchVenueAndReviewsServer(rawId);
  if (venueResult.venue) {
    return { kind: 'venue' as const, venueResult, venues: [], bootstrap: null, seoRoute: null };
  }

  const [venues, bootstrap] = await Promise.all([
    getVerifiedVenuesServer(),
    getSeoBootstrapServer(),
  ]);
  const seoRoute = parseVenueSeoSlug(rawId, bootstrap.cities);
  if (seoRoute) {
    return { kind: 'seo' as const, venueResult: null, venues, bootstrap, seoRoute };
  }

  return { kind: 'not_found' as const, venueResult, venues, bootstrap, seoRoute: null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: rawId } = await params;
  const siteUrl = getSiteUrl();
  const resolved = await resolveSeoOrVenue(rawId);

  if (resolved.kind === 'seo' && resolved.seoRoute) {
    const r = resolved.seoRoute;
    const canonicalUrl = `${siteUrl}${r.canonicalPath}`;
    return {
      title: r.title,
      description: r.metaDescription,
      keywords: r.keywords,
      alternates: { canonical: canonicalUrl },
      robots: { index: true, follow: true },
      openGraph: {
        title: r.title,
        description: r.metaDescription,
        url: canonicalUrl,
        siteName: 'PartyDial',
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: r.title,
        description: r.metaDescription,
      },
    };
  }

  if (resolved.kind === 'venue' && resolved.venueResult.venue) {
    const { id, venue, stats, images, canonicalPath } = resolved.venueResult;
    const venueName = venue.venueName || 'Venue';
    const area =
      String(venue.landmark || venue.address || '').split(',')[0].trim() ||
      venue.city ||
      'Uttarakhand';
    const city = venue.city || 'Uttarakhand';
    const cat = resolveCategoryConfig(String(venue.venueType || '').split(',')[0]);
    const singular = cat?.singular || venue.venueType || 'Event Venue';
    const price = Number(venue.perPlateVeg || venue.perPlateNonVeg || 0);
    const cap = Number(venue.capacity || 0);

    const title = clampSeoText(`${venueName}, ${area}, ${city} - ${singular} | PartyDial`, 60);
    const ratingSnippet = stats.total > 0 ? ` Rated ${stats.avg}/5.` : '';
    const description = clampSeoText(
      `${venueName} in ${area}, ${city}: capacity ${cap > 0 ? cap : 'flexible'}, ${price > 0 ? `from Rs ${price}` : 'custom quotes'}. See photos, reviews and get a quote.${ratingSnippet}`,
      155
    );
    const canonicalUrl = `${siteUrl}${canonicalPath || `/venues/${id}`}`;
    const { focusKeyword, keywords } = buildVenueKeywordList({
      venueName,
      singular,
      categoryName: cat?.name || singular,
      cityName: city,
      area,
    });

    return {
      title,
      description,
      keywords: Array.from(new Set([focusKeyword, ...keywords])),
      alternates: { canonical: canonicalUrl },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: 'PartyDial',
        type: 'website',
        images:
          images.length > 0 ? [{ url: images[0], alt: `${venueName} ${singular} ${city}` }] : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  }

  return {
    title: 'Venue Details | PartyDial',
    description: 'View venue details, photos, reviews, and contact information on PartyDial.',
    robots: { index: false, follow: true },
  };
}

export default async function VenueSlugOrFilterPage({ params }: Props) {
  const { id: rawId } = await params;
  const resolved = await resolveSeoOrVenue(rawId);

  // Case 1: SEO Filter Page under /venues/... (e.g. /venues/best-hotel-for-wedding-in-haldwani, /venues/haldwani, /venues/wedding-venues)
  if (resolved.kind === 'seo' && resolved.seoRoute) {
    const r = resolved.seoRoute;
    const { venues, bootstrap } = resolved;

    if (r.city && !r.category && r.venueTypes.length === 0 && !r.eventType && r.capacity === 0) {
      const cityHub = buildVenuesPresetForCityHub(r.city, venues, bootstrap);
      const breadcrumbLd = buildBreadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'Venues', url: '/venues' },
        { name: r.city.name, url: r.canonicalPath },
      ]);
      const itemListLd = buildItemListSchema(
        cityHub.preset.h1 || r.city.name,
        cityHub.topVenues.map((v) => ({
          name: v.name,
          url: v.canonicalPath,
          image: v.img,
          price: v.price,
          city: v.city,
          area: v.area,
          rating: v.rating,
          reviewCount: v.reviews,
        }))
      );
      const faqLd = buildFaqSchema(cityHub.preset.faqs || []);

      return (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
          />
          {faqLd && (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
            />
          )}
          <VenuesListingView initialVenues={venues} seoPreset={cityHub.preset} />
        </>
      );
    }

    const locName = r.city?.name || DEFAULT_STATE;
    const matchedList = sortVenuesByRelevance(
      venues.filter((v) => {
        if (r.city && !doesVenueMatchCity(v, r.city)) return false;
        if (r.category && !doesVenueMatchCategory(v, r.category)) return false;
        if (r.capacity > 0 && v.capacity < r.capacity) return false;
        return true;
      })
    );

    const faqs = [
      {
        question: `Which are the ${r.focusKeyword}?`,
        answer: `PartyDial compares verified ${r.focusKeyword} with transparent per-plate pricing, guest capacity, photos, and amenities. Use the Filters drawer to refine budget, capacity, or locality.`,
      },
      {
        question: `What is the price range for ${r.focusKeyword}?`,
        answer: `Packages across ${locName} start from ₹800 per plate for budget gatherings up to ₹2,500+ for premium hotel and resort celebrations. Click Get Free Quotes for exact event-date rates.`,
      },
      {
        question: `Can I get free direct quotes for ${r.focusKeyword}?`,
        answer: `Yes. Click Get Free Quotes on this page with your event date and guest count to receive direct callbacks from verified venue owners in ${locName} with zero brokerage.`,
      },
    ];

    const citySlug = r.city?.slug || DEFAULT_STATE_SLUG;
    const preset: VenuesListingSeoPreset = {
      h1: r.h1,
      intro: `Showing verified venues filtered automatically for ${r.h1}. Compare per-plate prices, guest capacities, amenities, and verified reviews across ${r.city ? `${r.city.localities.slice(0, 4).join(', ')} in ${r.city.name}` : DEFAULT_STATE}, and request free direct quotes on PartyDial.`,
      cityNames: r.city ? [r.city.name] : [],
      cityLabel: locName,
      venueTypes: r.venueTypes,
      eventType: r.eventType,
      capacity: r.capacity,
      amenities: r.amenities,
      popularAreas: (r.city?.localities || []).slice(0, 5).map((areaName) => ({
        label: `${r.h1} near ${areaName}`,
        href: `${r.canonicalPath}?area=${encodeURIComponent(areaName)}`,
      })),
      nearbyLinks: (r.city?.nearbyCities || ['Haldwani', 'Dehradun', 'Haridwar', 'Nainital']).map(
        (nc) => ({
          label: `${r.category?.name || 'Event Venues'} in ${nc}`,
          href: `/venues/${nc.toLowerCase().replace(/\s+/g, '-')}/${r.category?.slug || 'banquet-halls'}`,
        })
      ),
      otherCategoryLinks: SEO_CATEGORIES.slice(0, 8).map((cat) => ({
        label: `${cat.name} in ${locName}`,
        href: `/venues/${citySlug}/${cat.slug}`,
      })),
      relatedKeywords: r.category
        ? buildCategoryKeywordList(r.category, locName, r.city?.localities || [], 30)
        : r.keywords,
      faqs,
      inquiryHref: `/event-inquiry?${r.city ? `city=${encodeURIComponent(r.city.name)}&` : ''}${r.category ? `category=${encodeURIComponent(r.category.name)}` : ''}`,
    };

    const breadcrumbLd = buildBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Venues', url: '/venues' },
      ...(r.city ? [{ name: r.city.name, url: `/venues/${r.city.slug}` }] : []),
      { name: r.h1, url: r.canonicalPath },
    ]);
    const itemListLd = buildItemListSchema(
      r.h1,
      matchedList.slice(0, 12).map((v) => ({
        name: v.name,
        url: v.canonicalPath,
        image: v.img,
        price: v.price,
        city: v.city,
        area: v.area,
        rating: v.rating,
        reviewCount: v.reviews,
      }))
    );
    const faqLd = buildFaqSchema(faqs);

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
        />
        {faqLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
          />
        )}
        <VenuesListingView initialVenues={venues} seoPreset={preset} />
      </>
    );
  }

  // Case 2: Individual Venue Detail Page
  const { id, venue, reviews, stats, images, canonicalPath } = resolved.venueResult || {
    id: rawId,
    venue: null,
    reviews: [],
    stats: { avg: '0.0', numericAvg: 0, total: 0, breakdown: [0, 0, 0, 0, 0] },
    images: [],
    canonicalPath: `/venues/${rawId}`,
  };

  const schemaJsonLd = venue
    ? buildVenueSchemaJsonLd({ id, venue, reviews, stats, images, canonicalPath })
    : null;
  const faqJsonLd = venue ? buildFaqSchema(buildVenueFaqs(venue)) : null;

  return (
    <>
      {schemaJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <VenueDetailClient
        venueSlugParam={rawId}
        initialVenueDoc={venue}
        initialReviews={reviews}
      />
    </>
  );
}
