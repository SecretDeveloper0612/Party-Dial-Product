import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('Help Center & Booking FAQs | PartyDial', 60),
  description: clampSeoText(
    'Find answers about venue inquiries, zero-brokerage booking, party passes, QR check-in & partner verification on PartyDial.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('partydial help center faqs', [
    'PartyDial booking FAQs',
    'how QR party pass works',
    'venue refund policy help',
    'zero brokerage quote guide',
    'host payout support',
    'verified venue badge guide',
  ]),
  alternates: { canonical: `${getSiteUrl()}/help-center` },
};

export default function HelpCenterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
