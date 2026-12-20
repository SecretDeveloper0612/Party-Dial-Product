import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('Get Free Venue Quotes in Uttarakhand | PartyDial', 60),
  description: clampSeoText(
    'Share your city, event type, guest count & budget to receive free direct quotes from verified venues in Uttarakhand with zero brokerage.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('get free venue quotes in uttarakhand', [
    'free event quotes Uttarakhand',
    'direct banquet hall quotes',
    'wedding venue price quotes',
    'check venue availability online',
    'zero brokerage venue quotes',
    'custom party package quotes',
    'compare banquet rates Uttarakhand',
  ]),
  alternates: { canonical: `${getSiteUrl()}/event-inquiry` },
};

export default function EventInquiryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
