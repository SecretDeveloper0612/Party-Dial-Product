import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: clampSeoText('Browse All Event Venues in Uttarakhand | PartyDial', 60),
  description: clampSeoText(
    'Search and filter verified banquet halls, wedding venues, resorts, farmhouses & party halls in Uttarakhand by budget, capacity and locality.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('browse event venues in uttarakhand', [
    'all venues in Uttarakhand',
    'filter venues by capacity',
    'filter venues by budget',
    'per plate venue prices Uttarakhand',
    'AC banquet halls Uttarakhand',
    'pure veg wedding halls Uttarakhand',
    'verified party halls Uttarakhand',
  ]),
  alternates: { canonical: `${siteUrl}/venues` },
  openGraph: {
    title: 'Browse All Event Venues in Uttarakhand | PartyDial',
    description:
      'Compare verified venues across Uttarakhand with pricing, guest capacity, photos, and free direct quotes.',
    url: `${siteUrl}/venues`,
    siteName: 'PartyDial',
    type: 'website',
  },
};

export default function VenuesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
