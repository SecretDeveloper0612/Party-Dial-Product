import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  fetchVenueAndReviewsServer,
  normalizeVenueId,
} from '../venueSeoHelper';
import VenueReviewsClient from './VenueReviewsClient';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: rawId } = await params;
  const { id, venue, stats, images } = await fetchVenueAndReviewsServer(rawId);

  if (!venue) {
    return {
      title: 'Venue Reviews | PartyDial',
      description: 'Read verified guest reviews and ratings for event venues on PartyDial.',
    };
  }

  const venueName = venue.venueName || 'Venue';
  const cityPart = venue.city ? ` in ${venue.city}` : '';
  const ratingText =
    stats.total > 0
      ? `Rated ${stats.avg}/5 from ${stats.total} ${stats.total === 1 ? 'review' : 'reviews'}`
      : 'Guest reviews and ratings';

  const title = `${venueName} Reviews${cityPart} | PartyDial`;
  const description = `Read verified customer reviews for ${venueName}${cityPart}. ${ratingText}. Check ambiance, catering, staff feedback, and host replies on PartyDial.`;
  const canonicalUrl = `https://www.partydial.com/venues/${id}/reviews`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'PartyDial',
      type: 'website',
      images: images.length > 0 ? [{ url: images[0], alt: venueName }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function VenueReviewsPage({ params }: Props) {
  const { id: rawId } = await params;
  const id = normalizeVenueId(rawId);
  const { venue, reviews, stats, images } = await fetchVenueAndReviewsServer(rawId);

  if (!venue) {
    notFound();
  }

  const venueName = venue.venueName || 'Venue';
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.partydial.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Venues',
        item: 'https://www.partydial.com/venues',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: venueName,
        item: `https://www.partydial.com/venues/${id}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: 'Reviews',
        item: `https://www.partydial.com/venues/${id}/reviews`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <VenueReviewsClient
        venueId={id}
        paramId={rawId}
        venue={venue}
        initialReviews={reviews}
        initialStats={stats}
        venueImage={images[0] || null}
      />
    </>
  );
}
