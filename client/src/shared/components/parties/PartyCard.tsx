'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar,
  MapPin,
  ShieldCheck,
  Heart,
  Users,
  UserCheck as UserIcon,
  Lock,
  Building2,
  UserCheck,
  ImageIcon,
  Clock,
} from 'lucide-react';
import {
  PartyEvent,
  getLowestPartyPrice,
  getRemainingCapacity,
  formatLastBookingLabel,
  isBookingClosed,
} from '@/data/parties';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

interface PartyCardProps {
  party: PartyEvent;
  isWishlisted?: boolean;
  onToggleWishlist?: (partyId: string) => void;
}

export default function PartyCard({
  party,
  isWishlisted = false,
  onToggleWishlist,
}: PartyCardProps) {
  const lowestPrice = getLowestPartyPrice(party);
  const remaining = getRemainingCapacity(party);
  const isSoldOut = remaining === 0;
  const isFillingFast = remaining > 0 && remaining <= 25;
  const bookingClosed = isBookingClosed(party);

  return (
    <article className="group bg-white rounded-[24px] border border-[#EAEAEA] overflow-hidden shadow-[0_6px_24px_-8px_rgba(0,0,0,0.06)] hover:shadow-[0_18px_40px_-12px_rgba(225,29,72,0.16)] hover:-translate-y-1 transition-all duration-300 flex flex-col h-full">
      {/* Poster Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <Link href={`/parties/${party.slug}`} className="block w-full h-full">
          <Image
            src={party.coverImage || STOCK_PHOTOS.royalBallroom}
            alt={party.title}
            fill
            unoptimized={
              !party.coverImage ||
              party.coverImage.startsWith('data:') ||
              party.coverImage.startsWith('http')
            }
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 text-[#202124] shadow-sm">
              {party.hostType === 'venue' ? (
                <Building2 size={12} className="text-[#e11d48]" aria-hidden="true" />
              ) : (
                <UserCheck size={12} className="text-[#7c3aed]" aria-hidden="true" />
              )}
              <span>{party.hostType === 'venue' ? 'Venue Hosted' : 'Community Host'}</span>
            </span>

            {party.layoutImage && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/85 text-white backdrop-blur-xs">
                <ImageIcon size={11} aria-hidden="true" />
                <span>Floor Layout</span>
              </span>
            )}
          </div>

          {onToggleWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleWishlist(party.id);
              }}
              aria-pressed={isWishlisted}
              aria-label={isWishlisted ? `Remove ${party.title} from saved parties` : `Save ${party.title}`}
              className="pointer-events-auto w-10 h-10 shrink-0 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition-transform active:scale-95"
            >
              <Heart
                size={16}
                className={isWishlisted ? 'fill-[#e11d48] text-[#e11d48]' : 'text-slate-700'}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Bottom Date & Interest Strip */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 flex items-center justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg bg-[#e11d48] text-white text-[11px] sm:text-xs font-bold shadow-sm min-w-0">
            <Calendar size={12} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{party.dateLabel} • {party.timeLabel.split('–')[0].trim()}</span>
          </span>

          {bookingClosed ? (
            <span className="px-2.5 py-1 rounded-lg bg-slate-900/85 text-white text-[11px] font-bold shrink-0 whitespace-nowrap">
              Bookings Closed
            </span>
          ) : isSoldOut ? (
            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold shrink-0 whitespace-nowrap">
              Sold Out
            </span>
          ) : isFillingFast ? (
            <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold shrink-0 whitespace-nowrap">
              Only {remaining} left
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[11px] font-medium backdrop-blur-xs shrink-0 whitespace-nowrap">
              <Users size={11} aria-hidden="true" />
              <span>{party.interestedCount}+ going</span>
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e11d48]">
            {party.category}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {party.ageLimit}
          </span>
        </div>

        <Link href={`/parties/${party.slug}`} className="group/title">
          <h3 className="text-lg font-bold text-slate-900 leading-snug line-clamp-2 group-hover/title:text-[#e11d48] transition-colors">
            {party.title}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-slate-500 line-clamp-2 leading-relaxed">
          {party.tagline}
        </p>

        {/* Host & Location */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-xs text-slate-600">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
            <MapPin size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium text-slate-700 min-w-0">
              {party.locality}, {party.city}
            </span>
            {party.maskAddressUntilBooked && (
              <span
                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded shrink-0"
                title="Exact address unlocks after booking"
              >
                <Lock size={10} aria-hidden="true" />
                Exact pin after booking
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {party.hostVerified ? (
              <ShieldCheck size={14} className="text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <UserIcon size={14} className="text-amber-500 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">By {party.hostName}</span>
          </div>

          {party.lastBookingDate && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Clock size={13} className="text-[#e11d48] shrink-0" aria-hidden="true" />
              <span>
                {bookingClosed
                  ? 'Bookings closed'
                  : `Book by ${formatLastBookingLabel(party.lastBookingDate)}`}
              </span>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">
              {lowestPrice === 0 ? 'Entry' : 'Starts from'}
            </p>
            <p className="text-lg font-extrabold text-slate-900">
              {lowestPrice === 0 ? 'Free RSVP' : `₹${lowestPrice.toLocaleString('en-IN')}`}
            </p>
          </div>

          <Link
            href={`/parties/${party.slug}`}
            className={`inline-flex items-center justify-center min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm shrink-0 transition-all active:scale-[0.98] ${
              bookingClosed || isSoldOut
                ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                : 'bg-[#e11d48] hover:bg-[#be123c] text-white'
            }`}
          >
            {bookingClosed
              ? 'View Details'
              : isSoldOut
              ? 'Sold Out'
              : party.bookingMode === 'rsvp'
              ? 'RSVP Now'
              : 'Book Now'}
          </Link>
        </div>
      </div>
    </article>
  );
}
