import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('List Your Venue Free on PartyDial | Partner Portal', 60),
  description: clampSeoText(
    'Register your banquet hall, wedding venue, resort, farmhouse or cafe free on PartyDial and receive verified customer enquiries.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('list your venue free on partydial', [
    'free venue listing Uttarakhand',
    'register banquet hall online',
    'venue partner onboarding',
    'get wedding leads Uttarakhand',
    'promote marriage garden online',
    'farmhouse owner listing free',
    'hotel banquet partner portal',
  ]),
  alternates: { canonical: `${getSiteUrl()}/free-listing` },
};

export default function FreeListingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
