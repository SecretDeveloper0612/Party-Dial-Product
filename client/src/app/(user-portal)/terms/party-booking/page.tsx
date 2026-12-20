import React from 'react';
import type { Metadata } from 'next';
import { GUEST_PARTY_TERMS_SECTIONS } from '@/data/termsData';
import TermsDocumentLayout from '@/shared/components/legal/TermsDocumentLayout';
import { getSiteUrl } from '@/config/seo-data';

export const metadata: Metadata = {
  title: 'Party Booking Terms for Guests | PartyDial',
  description:
    'Guest terms for booking QR party passes and RSVPs on PartyDial including pricing, venue entry rules, cancellations, and safety guidelines.',
  alternates: { canonical: `${getSiteUrl()}/terms/party-booking` },
};

export default function PartyBookingTermsPage() {
  return (
    <TermsDocumentLayout
      activeTab="party-booking"
      eyebrow="Guests Booking Party Passes & RSVPs"
      titlePrefix="Terms & Conditions"
      titleHighlight="for Users (Guests)"
      subtitle="Binding rules for booking party tickets and RSVPs—covering 18% GST at checkout, entry conduct, legal drinking age, NDPS safety, cancellations, refunds, and dispute resolution."
      complianceTag="IT Act, 2000 • Consumer Protection Rules, 2020 • DPDP Act, 2023"
      sections={GUEST_PARTY_TERMS_SECTIONS}
      backHref="/parties"
      backLabel="Back to Parties"
    />
  );
}
