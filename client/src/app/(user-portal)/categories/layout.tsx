import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: clampSeoText('Event Venue Categories in Uttarakhand | PartyDial', 60),
  description: clampSeoText(
    'Explore all 15 event venue & vendor categories in Uttarakhand including banquet halls, wedding venues, marriage gardens, farmhouses & resorts.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('event venue categories in uttarakhand', [
    'banquet hall category Uttarakhand',
    'wedding venue category Uttarakhand',
    'rooftops and lounges Uttarakhand',
    'cafes and restaurants for party',
    'party lawns Uttarakhand',
    'decorators in Uttarakhand',
    'DJs in Uttarakhand',
  ]),
  alternates: { canonical: `${siteUrl}/categories` },
};

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
