import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { DEFAULT_STATE, DEFAULT_STATE_SLUG, getSiteUrl } from '@/config/seo-data';
import {
  buildVenueFaqs,
  buildVenueSchemaJsonLd,
  fetchVenueAndReviewsServer,
} from '@/app/(user-portal)/venues/[id]/venueSeoHelper';
import { buildBreadcrumbSchema, buildFaqSchema } from '@/shared/utils/schema-builders';
import {
  buildVenueKeywordList,
  clampSeoText,
  getVenueCanonicalPath,
  resolveCategoryConfig,
  slugify,
} from '@/shared/utils/seo-utils';
import VenueDetailClient from '@/shared/components/venues/VenueDetailClient';

export const revalidate = 300;
export const dynamicParams = true;

interface Props {
  params: Promise<{
    city: string;
    category: string;
    venue: string;
  }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: rawCity, category: rawCat, venue: rawVenue } = await params;
  const { venue, stats, images, canonicalPath } =
    await fetchVenueAndReviewsServer(rawVenue);
  const siteUrl = getSiteUrl();

  if (!venue) {
    return {
      title: 'Venue Not Found | PartyDial',
      robots: { index: false, follow: true },
    };
  }

  const venueName = venue.venueName || 'Venue';
  const cityName = venue.city || 'Uttarakhand';
  const area =
    String(venue.landmark || venue.address || '').split(',')[0].trim() || cityName;
  const cat =
    resolveCategoryConfig(rawCat) ||
    resolveCategoryConfig(String(venue.venueType || '').split(',')[0]);
  const singular = cat?.singular || venue.venueType || 'Event Venue';
  const price = Number(venue.perPlateVeg || venue.perPlateNonVeg || 0);
  const cap = Number(venue.capacity || 0);

  const title = clampSeoText(
    `${venueName}, ${area}, ${cityName} - ${singular} | PartyDial`,
    60
  );
  const ratingSnippet = stats.total > 0 ? ` Rated ${stats.avg}/5.` : '';
  const description = clampSeoText(
    `${venueName} in ${area}, ${cityName}: capacity ${cap > 0 ? cap : 'flexible'}, ${price > 0 ? `from Rs ${price}` : 'custom quotes'}. See photos, reviews and get a quote.${ratingSnippet}`,
    155
  );

  const resolvedCanonicalPath =
    canonicalPath || `/${slugify(rawCity)}/${slugify(rawCat)}/${rawVenue}`;
  const canonicalUrl = `${siteUrl}${resolvedCanonicalPath}`;
  const { focusKeyword, keywords } = buildVenueKeywordList({
    venueName,
    singular,
    categoryName: cat?.name || singular,
    cityName,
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
      images: images.length > 0 ? [{ url: images[0], alt: `${venueName} ${singular} ${cityName}` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function CanonicalVenueDetailPage({ params }: Props) {
  const { city: rawCity, category: rawCat, venue: rawVenue } = await params;
  const { id, venue, reviews, stats, images, canonicalPath } =
    await fetchVenueAndReviewsServer(rawVenue);

  if (!venue) {
    notFound();
  }

  const expectedPath =
    canonicalPath ||
    getVenueCanonicalPath({
      $id: venue.$id,
      venueName: venue.venueName,
      city: venue.city,
      venueType: venue.venueType,
    });
  const currentPath = `/${rawCity}/${rawCat}/${rawVenue}`;

  // Ensure uppercase or mismatched category/city slugs permanently redirect to canonical path
  if (
    rawCity !== rawCity.toLowerCase() ||
    rawCat !== rawCat.toLowerCase() ||
    (expectedPath.startsWith('/') && expectedPath !== currentPath && rawVenue === id)
  ) {
    permanentRedirect(expectedPath);
  }

  const cityName = venue.city || 'Uttarakhand';
  const citySlug = slugify(cityName) || DEFAULT_STATE_SLUG;
  const cat =
    resolveCategoryConfig(rawCat) ||
    resolveCategoryConfig(String(venue.venueType || '').split(',')[0]);
  const categoryName = cat?.name || venue.venueType || 'Banquet Halls';
  const categorySlug = cat?.slug || slugify(rawCat) || 'banquet-halls';

  const schemaJsonLd = buildVenueSchemaJsonLd({
    id,
    venue,
    reviews,
    stats,
    images,
    canonicalPath: expectedPath,
  });

  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: venue.state || DEFAULT_STATE, url: `/${DEFAULT_STATE_SLUG}/${categorySlug}` },
    { name: cityName, url: `/${citySlug}` },
    { name: categoryName, url: `/${citySlug}/${categorySlug}` },
    { name: venue.venueName || 'Venue', url: expectedPath },
  ]);
  const faqLd = buildFaqSchema(buildVenueFaqs(venue));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}

      {/* Server-rendered Breadcrumb for bots & users */}
      <div className="bg-white border-b border-slate-100">
        <nav
          aria-label="Breadcrumb"
          className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
        >
          <Link href="/" prefetch={false} className="hover:text-pd-pink transition-colors">
            Home
          </Link>
          <ChevronRight size={12} />
          <Link
            href={`/${DEFAULT_STATE_SLUG}/${categorySlug}`}
            prefetch={false}
            className="hover:text-pd-pink transition-colors"
          >
            {venue.state || DEFAULT_STATE}
          </Link>
          <ChevronRight size={12} />
          <Link href={`/${citySlug}`} prefetch={false} className="hover:text-pd-pink transition-colors">
            {cityName}
          </Link>
          <ChevronRight size={12} />
          <Link
            href={`/${citySlug}/${categorySlug}`}
            prefetch={false}
            className="hover:text-pd-pink transition-colors"
          >
            {categoryName}
          </Link>
          <ChevronRight size={12} />
          <span className="text-slate-800 font-medium truncate max-w-[240px]">
            {venue.venueName}
          </span>
        </nav>
      </div>

      {/* Server-rendered Venue Detail UI */}
      <VenueDetailClient
        venueSlugParam={rawVenue}
        initialVenueDoc={venue}
        initialReviews={reviews}
      />
    </>
  );
}
