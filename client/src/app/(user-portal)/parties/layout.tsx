import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('Live Parties & Events in Uttarakhand | PartyDial', 60),
  description: clampSeoText(
    'Discover upcoming DJ nights, pool parties, festival events & live gatherings across Uttarakhand. Book verified QR entry passes on PartyDial.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('live parties and events in uttarakhand', [
    'DJ nights in Uttarakhand',
    'pool parties near me',
    'live music concerts Uttarakhand',
    'rooftop mixers Uttarakhand',
    'house parties Uttarakhand',
    'New Year party passes',
    'book party tickets online',
    'QR entry pass booking',
  ]),
  alternates: { canonical: `${getSiteUrl()}/parties` },
};

export default function PartiesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
