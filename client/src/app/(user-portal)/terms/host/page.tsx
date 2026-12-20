import React from 'react';
import type { Metadata } from 'next';
import { HOST_TERMS_SECTIONS } from '@/data/termsData';
import TermsDocumentLayout from '@/shared/components/legal/TermsDocumentLayout';
import { getSiteUrl } from '@/config/seo-data';

export const metadata: Metadata = {
  title: 'Host Terms & Conditions | PartyDial',
  description:
    'Host obligations, KYC verification, statutory event licences, settlement payouts, and tax compliance terms for PartyDial event hosts.',
  alternates: { canonical: `${getSiteUrl()}/terms/host` },
};

export default function HostTermsPage() {
  return (
    <TermsDocumentLayout
      activeTab="host"
      eyebrow="Event Hosts & Partner Organisers"
      titlePrefix="Terms & Conditions"
      titleHighlight="for Hosts"
      subtitle="Host obligations, KYC verification, statutory licences, 5% Host Fee deducted at T+1 settlement, Sec 194-O TDS & GST compliance, guest data duties, and indemnity."
      complianceTag="Income-tax Act, 1961 (194-O) • Copyright Act, 1957 • DPDP Act, 2023"
      sections={HOST_TERMS_SECTIONS}
      backHref="/host-party"
      backLabel="Back to Host Party"
    />
  );
}
