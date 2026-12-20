import { Metadata } from 'next';
import { getSiteUrl } from '@/config/seo-data';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const metadata: Metadata = {
  title: clampSeoText('Contact PartyDial Support - Haldwani, Uttarakhand', 60),
  description: clampSeoText(
    'Get in touch with PartyDial for event venue booking help, partner onboarding, or party hosting support in Uttarakhand.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('contact partydial support', [
    'PartyDial customer care number',
    'PartyDial Haldwani office',
    'venue booking helpdesk Uttarakhand',
    'partner support PartyDial',
    'event enquiry assistance',
    'support@partydial.com',
  ]),
  alternates: { canonical: `${getSiteUrl()}/contact` },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
