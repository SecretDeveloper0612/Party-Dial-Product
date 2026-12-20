import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { SEO_CATEGORIES, getSiteUrl } from '@/config/seo-data';
import {
  buildCityCategoryPayload,
  buildVenuesPresetFromCityCategory,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
  resolveCityWithBootstrap,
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
  params: Promise<{
    city: string;
    category: string;
  }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getQueryParam(
  sp: Record<string, string | string[] | undefined>,
  key: string
): string {
  const val = sp[key];
  if (Array.isArray(val)) return String(val[0] || '');
  return String(val || '');
}

export async function generateStaticParams() {
  const bootstrap = await getSeoBootstrapServer();
  const params: Array<{ city: string; category: string }> = [];

  bootstrap.cities.forEach((city) => {
    SEO_CATEGORIES.forEach((cat) => {
      params.push({
        city: city.slug,
        category: cat.slug,
      });
    });
  });

  return params;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { city: rawCity, category: rawCategory } = await params;
  const sp = await searchParams;
  const category = resolveCategoryConfig(rawCategory);
  if (!category) return {};

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const city = resolveCityWithBootstrap(rawCity, bootstrap);
  if (!city) return {};

  const payload = buildCityCategoryPayload(city, category, venues, bootstrap);
  const siteUrl = getSiteUrl();

  const area = getQueryParam(sp, 'area');
  const capacity = getQueryParam(sp, 'capacity');
  const budget = getQueryParam(sp, 'budget');
  const veg = getQueryParam(sp, 'veg');
  const ac = getQueryParam(sp, 'ac');
  const sort = getQueryParam(sp, 'sort');
  const pageNum = Math.max(1, parseInt(getQueryParam(sp, 'page') || '1', 10) || 1);

  const hasFilterParams = Boolean(area || capacity || budget || veg || ac || sort);
  const baseCanonical = `${siteUrl}${payload.canonicalPath}`;
  const canonicalUrl =
    !hasFilterParams && pageNum > 1 ? `${baseCanonical}?page=${pageNum}` : baseCanonical;

  const isIndexable = payload.shouldIndex && !hasFilterParams;
  const firstImage = payload.displayVenues[0]?.img;

  return {
    title: payload.title,
    description: payload.metaDescription,
    keywords: Array.from(new Set([payload.focusKeyword, ...payload.relatedSearches])),
    alternates: { canonical: canonicalUrl },
    robots: { index: isIndexable, follow: true },
    openGraph: {
      title: payload.title,
      description: payload.metaDescription,
      url: canonicalUrl,
      siteName: 'PartyDial',
      type: 'website',
      ...(firstImage ? { images: [{ url: firstImage, alt: payload.h1 }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: payload.title,
      description: payload.metaDescription,
    },
  };
}

export default async function CityCategorySEOPage({ params }: Props) {
  const { city: rawCity, category: rawCategory } = await params;
  const category = resolveCategoryConfig(rawCategory);
  if (!category) {
    notFound();
  }

  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);
  const city = resolveCityWithBootstrap(rawCity, bootstrap);
  if (!city) {
    notFound();
  }

  if (rawCity !== city.slug || rawCategory !== category.slug) {
    permanentRedirect(`/venues/${city.slug}/${category.slug}`);
  }

  const payload = buildCityCategoryPayload(city, category, venues, bootstrap);
  const preset = buildVenuesPresetFromCityCategory(payload);

  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Venues', url: '/venues' },
    { name: city.name, url: `/venues/${city.slug}` },
    { name: category.name, url: payload.canonicalPath },
  ]);
  const itemListLd = buildItemListSchema(
    payload.h1,
    payload.displayVenues.slice(0, 12).map((v) => ({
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
  const faqLd = buildFaqSchema(payload.faqs);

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
