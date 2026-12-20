import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('Host a Party & Sell QR Tickets | PartyDial', 60),
  description: clampSeoText(
    'Create your own live party page in Uttarakhand, set ticket tiers, manage guest capacity & verify instant QR entry passes with PartyDial.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('host a party and sell passes online', [
    'host live party Uttarakhand',
    'sell event passes online',
    'QR party ticket generator',
    'list DJ night event',
    'host house party tickets',
    'party pass ticketing India',
    'T+1 host payout party',
  ]),
  alternates: { canonical: `${getSiteUrl()}/host-party` },
};

export default function HostPartyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
