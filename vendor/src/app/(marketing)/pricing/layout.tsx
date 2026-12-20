import type { Metadata } from 'next';
import PricingPage from './page';

export const metadata: Metadata = {
  title: 'Pricing & Membership Plans for Venues | PartyDial Partner',
  description:
    'Join PartyDial with zero booking commission. Plans for Cafes & Restaurants below 100 PAX at ₹4,999/month and Resorts, Hotels & Banquets above 100 PAX at ₹7,999/month — billed Quarterly, Half-Yearly, or Yearly.',
  keywords: [
    'PartyDial pricing',
    'venue partner plans',
    'banquet hall lead generation',
    'cafe and restaurant event leads',
    'resort and hotel venue promotion',
    'zero commission venue platform',
    'event leads India'
  ],
  openGraph: {
    title: 'PartyDial Partner Pricing — Zero Commission Venue Lead Platform',
    description:
      'Verified customer leads for Cafes & Restaurants (<100 PAX) at ₹4,999/mo and Resorts, Hotels & Venues (>100 PAX) at ₹7,999/mo.',
    url: 'https://partydial.com/pricing',
    siteName: 'PartyDial',
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PartyDial Partner Pricing | Zero Commission Venue Leads',
    description:
      'Boost venue bookings with verified customer inquiries delivered to your inbox. Compare flexible subscription plans.',
  },
  alternates: {
    canonical: 'https://partydial.com/pricing',
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
