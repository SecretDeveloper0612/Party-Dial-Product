import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { DEFAULT_STATE, DEFAULT_STATE_SLUG, SEO_CATEGORIES, getSiteUrl } from '@/config/seo-data';
import {
  buildVenuesPresetForStateCategory,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
} from '@/shared/lib/server-seo';
import { resolveCategoryConfig } from '@/shared/utils/seo-utils';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildItemListSchema,
} from '@/shared/utils/schema-builders';
import VenuesListingView from '@/shared/components/venues/VenuesListingView';

export const revalidate = 300;
export const dynamicParams = true;

interface Props {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  return SEO_CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: rawCat } = await params;
  const category = resolveCategoryConfig(rawCat);
  if (!category) return {};

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const data = buildVenuesPresetForStateCategory(category, venues, bootstrap);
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

export default async function StateCategoryPage({ params }: Props) {
  const { category: rawCat } = await params;
  const category = resolveCategoryConfig(rawCat);
  if (!category) {
    notFound();
  }

  if (rawCat !== category.slug) {
    permanentRedirect(`/venues/${DEFAULT_STATE_SLUG}/${category.slug}`);
  }

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const data = buildVenuesPresetForStateCategory(category, venues, bootstrap);

  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Venues', url: '/venues' },
    { name: DEFAULT_STATE, url: `/venues/${DEFAULT_STATE_SLUG}` },
    { name: category.name, url: data.canonicalPath },
  ]);
  const itemListLd = buildItemListSchema(
    `${category.name} in ${DEFAULT_STATE}`,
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
  const faqLd = buildFaqSchema(data.faqs);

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
