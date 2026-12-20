import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText, ShieldCheck, ArrowRight } from 'lucide-react';
import type { TermsSection } from '@/data/termsData';

interface TermsDocumentLayoutProps {
  activeTab: 'account' | 'party-booking' | 'host';
  eyebrow: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  complianceTag: string;
  sections: TermsSection[];
  backHref?: string;
  backLabel?: string;
}

const LEGAL_PAGES = [
  { key: 'account' as const, label: 'Account & Venue Discovery Terms', href: '/terms' },
  { key: 'party-booking' as const, label: 'Party Booking Terms (Guests)', href: '/terms/party-booking' },
  { key: 'host' as const, label: 'Host Terms & Conditions', href: '/terms/host' },
];

export default function TermsDocumentLayout({
  activeTab,
  eyebrow,
  titlePrefix,
  titleHighlight,
  subtitle,
  complianceTag,
  sections,
  backHref = '/',
  backLabel = 'Back to Home',
}: TermsDocumentLayoutProps) {
  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative pt-12 pb-14 md:pt-16 md:pb-20 px-6 overflow-hidden bg-slate-50 border-b border-slate-100">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="relative max-w-4xl mx-auto text-center z-10">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 text-[#e11d48] text-sm font-bold tracking-wide mb-6 hover:bg-rose-100 transition-colors"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <p className="text-xs font-extrabold uppercase tracking-widest text-[#e11d48] mb-2">
            {eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold text-slate-900 mb-5 tracking-tight leading-tight">
            {titlePrefix}{' '}
            <span className="text-[#e11d48]">{titleHighlight}</span>
          </h1>
          <p className="text-slate-600 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>

          {/* Distinct Terms Switcher */}
          <nav
            aria-label="Legal agreement documents"
            className="mt-8 inline-flex flex-wrap items-center justify-center gap-2.5 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs"
          >
            {LEGAL_PAGES.map((tab) => {
              const isActive = tab.key === activeTab;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-[#e11d48] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-slate-500 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5">
              <FileText size={15} aria-hidden="true" /> Effective: December 2026
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-600" aria-hidden="true" />
              <span>{complianceTag}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Clauses Content */}
      <section className="py-14 md:py-20 px-6">
        <div className="max-w-4xl mx-auto space-y-10">
          {sections.map((section) => (
            <article key={section.num} className="space-y-3.5">
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#e11d48] flex items-center justify-center text-sm font-extrabold shrink-0">
                  {section.num}
                </span>
                <span>{section.title}</span>
              </h2>
              <div className="space-y-3 pl-0 md:pl-12">
                {section.clauses.map((clause) => (
                  <p key={clause.id} className="text-slate-600 leading-relaxed text-sm md:text-base">
                    <span className="font-bold text-slate-800 mr-2">{clause.id}</span>
                    {clause.text}
                    {clause.link && (
                      <>
                        {' '}
                        <Link
                          href={clause.link.href}
                          className="inline-flex items-center gap-1 text-[#e11d48] font-semibold underline underline-offset-2 hover:text-[#be123c]"
                        >
                          <span>{clause.link.label}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      </>
                    )}
                  </p>
                ))}
              </div>
            </article>
          ))}

          {/* Related Policies Footer */}
          <div className="pt-8 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Questions or Grievance Support?
              </h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Contact our Grievance Officer at support@partydial.com or +91 8679933302.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-[#e11d48]">
                <Link href="/privacy" className="underline">
                  Privacy Policy
                </Link>
                <Link href="/refund-policy" className="underline">
                  Refund Policy
                </Link>
                <Link href="/contact" className="underline">
                  Contact Us
                </Link>
              </div>
            </div>
            <a
              href="mailto:support@partydial.com"
              className="inline-flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors"
            >
              support@partydial.com
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
