'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus, Ticket } from 'lucide-react';
import { PartyEvent, getStoredParties } from '@/data/parties';
import { STOCK_PHOTOS } from '@/data/stockPhotos';
import PartyCard from '@/shared/components/parties/PartyCard';

export default function HostYourOwnParty() {
  const [featuredParties, setFeaturedParties] = useState<PartyEvent[]>([]);

  useEffect(() => {
    const sync = () => {
      const all = getStoredParties();
      setFeaturedParties(all.slice(0, 3));
    };
    sync();
    window.addEventListener('partydial-parties-updated', sync);
    window.addEventListener('partydial-bookings-updated', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('partydial-parties-updated', sync);
      window.removeEventListener('partydial-bookings-updated', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  return (
    <section
      aria-label="Host Your Own Party and Live Ticketed Events"
      className="w-full bg-white py-8 md:py-12"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-12 space-y-10">
        {/* Single Theme-Gradient Banner with Party Background Image */}
        <div className="relative rounded-[28px] md:rounded-[32px] overflow-hidden shadow-[0_14px_40px_-10px_rgba(124,58,237,0.28)] border border-white/15 bg-[#1A0B2E]">
          <Image
            src={STOCK_PHOTOS.djNightlife}
            alt="Vibrant party crowd and lights"
            fill
            sizes="(max-width: 768px) 100vw, 1440px"
            className="object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1A0B2E]/85 via-[#6D28D9]/75 to-[#BE185D]/80"
          />
          {/* Soft PartyDial Brand Ambient Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full bg-pd-pink/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-pd-blue/35 blur-3xl"
          />

          <div className="relative z-10 min-h-[215px] sm:min-h-[230px] md:min-h-[250px] flex flex-col items-center justify-center text-center px-6 py-8">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 border border-white/20 backdrop-blur-xs text-[11px] font-semibold text-white mb-2.5">
              <Ticket size={12} aria-hidden="true" />
              New • Instant QR Party Passes
            </span>
            <h2
              className="text-2xl sm:text-3xl md:text-[38px] font-bold text-white tracking-tight leading-tight"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              Host Your Own Party
            </h2>
            <p className="mt-1.5 text-[13px] sm:text-sm md:text-base text-white/90 font-normal max-w-2xl">
              Sell passes, book VIP tables, or throw a private BYOB house party — all in one place.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/parties"
                prefetch={false}
                className="inline-flex items-center gap-1.5 bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full shadow-md shadow-black/20 transition-all duration-200 active:scale-[0.98]"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                <Ticket size={14} aria-hidden="true" />
                <span>Explore Live Parties</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                href="/host-party"
                prefetch={false}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-900 text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full shadow-md shadow-black/15 transition-all duration-200 active:scale-[0.98]"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                <Plus size={14} className="text-[#e11d48]" aria-hidden="true" />
                <span>Host a Party</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Trending Parties Preview Strip */}
        {featuredParties.length > 0 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Trending <span className="pd-gradient-text">Live Parties</span>
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Book passes for venue nights, pool cabanas &amp; curated house parties near you
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Link
                  href="/host-party"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 text-[#e11d48] hover:bg-rose-100 text-xs sm:text-sm font-bold transition-colors"
                >
                  <Plus size={15} aria-hidden="true" />
                  Host Your Party
                </Link>
                <Link
                  href="/parties"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-800 hover:border-[#e11d48]/40 text-xs sm:text-sm font-bold transition-colors"
                >
                  View All Parties
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredParties.map((party) => (
                <PartyCard key={party.id} party={party} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
