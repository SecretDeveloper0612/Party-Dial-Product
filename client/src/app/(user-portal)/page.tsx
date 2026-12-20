import Link from 'next/link';
import { Metadata } from 'next';
import { DEFAULT_STATE_SLUG, SEO_CATEGORIES, SEO_CITIES_DATA, getSiteUrl } from '@/config/seo-data';
import { getVerifiedVenuesServer } from '@/shared/lib/server-seo';
import { buildHomeSchemas } from '@/shared/utils/schema-builders';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';
import HomeClient from '@/shared/components/home/HomeClient';

export const revalidate = 300;

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: clampSeoText('PartyDial: Book Banquet Halls & Wedding Venues Uttarakhand', 60),
  description: clampSeoText(
    'Discover & book verified banquet halls, wedding venues, marriage gardens, farmhouses, resorts & party places in Uttarakhand with zero brokerage.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('best party and wedding venues in uttarakhand', [
    'PartyDial',
    'event venues in Uttarakhand',
    'book banquet hall in Uttarakhand',
    'wedding venue booking Uttarakhand',
    'birthday party places Uttarakhand',
    'party lawn near me Uttarakhand',
    'destination wedding venues Uttarakhand',
    'host a party sell QR passes',
  ]),
  alternates: { canonical: `${siteUrl}/` },
  openGraph: {
    title: 'PartyDial - Book Banquet Halls, Wedding Venues & Party Places in Uttarakhand',
    description:
      'Compare verified venues, photos, prices, and reviews across Dehradun, Haldwani, Haridwar, Rishikesh, Nainital & 24 Uttarakhand cities.',
    url: `${siteUrl}/`,
    siteName: 'PartyDial',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PartyDial - Venues & Party Places in Uttarakhand',
    description:
      'Book banquet halls, wedding venues, farmhouses, resorts & party places in Uttarakhand with zero brokerage.',
  },
};

export default async function HomePage() {
  const [{ organization, website }, initialVenues] = [
    buildHomeSchemas(),
    await getVerifiedVenuesServer(),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
      />
      <HomeClient initialVenues={initialVenues} />
      <section className="bg-white border-t border-slate-100 py-10 px-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Explore Venues by City in Uttarakhand
            </h2>
            <div className="flex flex-wrap gap-2">
              {SEO_CITIES_DATA.map((city) => (
                <Link
                  key={city.slug}
                  href={`/venues/${city.slug}`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-medium text-slate-700 hover:text-rose-600 transition-colors"
                >
                  Venues in {city.name}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Popular Event Categories in Uttarakhand
            </h2>
            <div className="flex flex-wrap gap-2">
              {SEO_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/venues/${DEFAULT_STATE_SLUG}/${cat.slug}`}
                  prefetch={false}
                  className="px-3 py-1.5 rounded-full bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-medium text-slate-700 hover:text-rose-600 transition-colors"
                >
                  {cat.name} in Uttarakhand
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
