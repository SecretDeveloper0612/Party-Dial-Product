import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getSiteUrl } from '@/config/seo-data';
import {
  buildVenuesPresetForCityHub,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
  resolveCityWithBootstrap,
} from '@/shared/lib/server-seo';
import { buildBreadcrumbSchema, buildFaqSchema, buildItemListSchema } from '@/shared/utils/schema-builders';
import VenuesListingView from '@/shared/components/venues/VenuesListingView';

export const revalidate = 300;
export const dynamicParams = true;

interface Props {
  params: Promise<{ city: string }>;
}

const RESERVED_TOP_ROUTES = new Set([
  'venues',
  'categories',
  'parties',
  'host-party',
  'my-tickets',
  'event-inquiry',
  'free-listing',
  'about',
  'contact',
  'help-center',
  'login',
  'signup',
  'profile',
  'forgot-password',
  'reset-password',
  'sitemap',
  'terms',
  'privacy',
  'refund-policy',
  'classic',
  'uttarakhand',
  'api',
]);

export async function generateStaticParams() {
  const bootstrap = await getSeoBootstrapServer();
  return bootstrap.cities.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: rawCity } = await params;
  if (RESERVED_TOP_ROUTES.has(rawCity.toLowerCase())) return {};

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const city = resolveCityWithBootstrap(rawCity, bootstrap);
  if (!city) return {};

  const data = buildVenuesPresetForCityHub(city, venues, bootstrap);
  const canonicalUrl = `${getSiteUrl()}${data.canonicalPath}`;

  return {
    title: data.title,
    description: data.description,
    keywords: data.keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: data.shouldIndex, follow: true },
    openGraph: {
      title: data.title,
      description: data.description,
      url: canonicalUrl,
      siteName: 'PartyDial',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: data.title,
      description: data.description,
    },
  };
}

export default async function CityHubPage({ params }: Props) {
  const { city: rawCity } = await params;
  if (RESERVED_TOP_ROUTES.has(rawCity.toLowerCase())) {
    notFound();
  }

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const city = resolveCityWithBootstrap(rawCity, bootstrap);
  if (!city) {
    notFound();
  }

  if (rawCity !== city.slug) {
    permanentRedirect(`/venues/${city.slug}`);
  }

  const data = buildVenuesPresetForCityHub(city, venues, bootstrap);
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Venues', url: '/venues' },
    { name: city.name, url: data.canonicalPath },
  ]);
  const itemListLd = buildItemListSchema(
    `Event Venues & Party Places in ${city.name}`,
    data.topVenues.map((v) => ({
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
  const faqLd = buildFaqSchema(data.preset.faqs || []);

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
      <VenuesListingView initialVenues={venues} seoPreset={data.preset} />
    </>
  );
}
