import React from 'react';
import type { Metadata } from 'next';
import { ACCOUNT_TERMS_SECTIONS } from '@/data/termsData';
import TermsDocumentLayout from '@/shared/components/legal/TermsDocumentLayout';
import { getSiteUrl } from '@/config/seo-data';

export const metadata: Metadata = {
  title: 'Terms & Conditions - Accounts & Venue Discovery | PartyDial',
  description:
    'Terms governing PartyDial user accounts, free venue quote requests, verified venue discovery, and platform compliance in India.',
  alternates: { canonical: `${getSiteUrl()}/terms` },
};

export default function AccountTermsPage() {
  return (
    <TermsDocumentLayout
      activeTab="account"
      eyebrow="Platform & Account Registration"
      titlePrefix="Account & Platform"
      titleHighlight="Terms & Conditions"
      subtitle="Terms governing PartyDial user accounts used to discover and compare venues for your parties, send venue inquiries, and browse live parties."
      complianceTag="Indian Contract Act, 1872 • IT Act, 2000 • DPDP Act, 2023"
      sections={ACCOUNT_TERMS_SECTIONS}
      backHref="/"
      backLabel="Back to Home"
    />
  );
}
