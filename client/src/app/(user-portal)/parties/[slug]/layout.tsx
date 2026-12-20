import React from 'react';
import { Metadata } from 'next';
import { MOCK_PARTIES, getLowestPartyPrice, isBookingClosed } from '@/data/parties';
import { getSiteUrl } from '@/config/seo-data';
import { getActivePartiesServer } from '@/shared/lib/server-seo';
import { buildBreadcrumbSchema, buildPartyEventSchema } from '@/shared/utils/schema-builders';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

interface Props {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

async function resolveParty(slug: string) {
  const remote = await getActivePartiesServer();
  const fromRemote = Array.isArray(remote)
    ? remote.find((p: { slug?: string; id?: string }) => p.slug === slug || p.id === slug)
    : undefined;
  if (fromRemote) return fromRemote;
  return MOCK_PARTIES.find((p) => p.slug === slug || p.id === slug) || null;
}

function isPartyExpired(party: { dateISO?: string; bookingStatus?: string } | null): boolean {
  if (!party) return true;
  if (party.bookingStatus === 'closed') return true;
  if (party.dateISO) {
    const today = new Date().toISOString().split('T')[0];
    if (party.dateISO < today) return true;
  }
  return false;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const party = await resolveParty(slug);
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/parties/${slug}`;

  if (!party) {
    return {
      title: 'Party Event Not Found | PartyDial',
      description: 'Explore live club nights, DJ parties, mixers & celebration events on PartyDial.',
      robots: { index: false, follow: true },
    };
  }

  const expired = isPartyExpired(party) || isBookingClosed(party);
  const title = clampSeoText(`${party.title} in ${party.city} | PartyDial`, 60);
  const description = clampSeoText(
    `${party.title} at ${party.venueName || party.locality}, ${party.city} on ${party.dateLabel}. Book verified QR passes & entry tickets online on PartyDial.`,
    155
  );
  const partyFocus = `${party.title.toLowerCase()} ${party.city.toLowerCase()}`;
  const keywords = buildUttarakhandPageKeywords(partyFocus, [
    party.title,
    `${party.title} tickets`,
    `${party.title} passes`,
    `${party.category} in ${party.city}`,
    `party in ${party.locality} ${party.city}`,
    `live events in ${party.city}`,
    `weekend party ${party.city}`,
    `QR entry passes ${party.city}`,
  ]);

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: !expired, follow: true },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'PartyDial',
      type: 'website',
      images: party.coverImage ? [{ url: party.coverImage, alt: `${party.title} in ${party.city}` }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: party.coverImage ? [party.coverImage] : undefined,
    },
  };
}

export default async function PartySlugLayout({ children, params }: Props) {
  const { slug } = await params;
  const party = await resolveParty(slug);

  if (!party) {
    return <>{children}</>;
  }

  const lowestPrice = getLowestPartyPrice(party);
  const eventSchema = buildPartyEventSchema({
    slug: party.slug || slug,
    id: party.id,
    title: party.title,
    description: party.tagline || party.description,
    date: party.dateISO,
    city: party.city,
    locality: party.locality,
    venueName: party.venueName,
    address: party.maskAddressUntilBooked ? `${party.locality}, ${party.city}` : party.fullAddress,
    coverImage: party.coverImage,
    lowestPrice,
    hostName: party.hostName,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Parties', url: '/parties' },
    { name: party.title, url: `/parties/${party.slug || slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
      />
      {children}
    </>
  );
}
