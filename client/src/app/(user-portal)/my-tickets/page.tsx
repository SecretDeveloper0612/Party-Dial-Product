'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Ticket,
  Calendar,
  MapPin,
  Plus,
  Copy,
  Check,
  Download,
  XCircle,
  PartyPopper,
  CheckCircle2,
  QrCode,
  ArrowRight,
  ExternalLink,
  Pencil,
  Trash2,
  PauseCircle,
  PlayCircle,
  Clock,
  Lock,
  Loader2,
} from 'lucide-react';
import {
  PartyBooking,
  PartyEvent,
  getStoredBookings,
  getStoredParties,
  fetchSyncedParties,
  fetchSyncedBookings,
  cancelPartyBooking,
  toggleTicketCheckIn,
  deleteHostedParty,
  toggleHostedPartyStatus,
  formatLastBookingLabel,
  isBookingClosed,
} from '@/data/parties';
import { STOCK_PHOTOS } from '@/data/stockPhotos';
import QrCodeSvg from '@/shared/components/parties/QrCodeSvg';
import MobileOtpAuthForm from '@/shared/components/auth/MobileOtpAuthForm';
import { account } from '@/lib/appwrite';

export default function MyTicketsPage() {
  const [activeTab, setActiveTab] = useState<'tickets' | 'hosting'>('tickets');
  const [bookings, setBookings] = useState<PartyBooking[]>([]);
  const [hostedParties, setHostedParties] = useState<PartyEvent[]>([]);
  const [currentUser, setCurrentUser] = useState<{
    $id: string;
    name?: string;
    email?: string;
  } | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [partyToDelete, setPartyToDelete] = useState<PartyEvent | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const syncAuthSession = useCallback(async () => {
    try {
      const user = await account.get();
      const isMasterAdmin =
        user?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

      if (user && !isMasterAdmin) {
        setCurrentUser(user);
        void fetchSyncedBookings(user.$id).then(() => {
          setBookings(getStoredBookings());
        });
        return user;
      }
      if (user && isMasterAdmin) {
        await account.deleteSession('current').catch(() => {});
      }
      setCurrentUser(null);
      return null;
    } catch {
      setCurrentUser(null);
      return null;
    } finally {
      setIsCheckingAuth(false);
    }
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const { startGoogleOAuth } = await import('@/lib/googleOAuth');
      await startGoogleOAuth(`${window.location.pathname}${window.location.search}`);
    } catch (error) {
      console.error('Google login failed:', error);
    }
  };

  useEffect(() => {
    const refresh = () => {
      setBookings(getStoredBookings());
      const allParties = getStoredParties();
      setHostedParties(allParties.filter((p) => p.isUserCreated));
    };
    const timer = window.setTimeout(() => {
      refresh();
      void fetchSyncedParties().then(() => refresh());
    }, 0);
    syncAuthSession();
    const handleAuthChange = () => {
      syncAuthSession();
    };
    window.addEventListener('partydial-bookings-updated', refresh);
    window.addEventListener('partydial-parties-updated', refresh);
    window.addEventListener('auth-change', handleAuthChange);
    const myTickets = currentUser
    ? bookings.filter((b) => {
        if (b.guestUserId && b.guestUserId === currentUser.$id) return true;
        if (
          b.guestEmail &&
          currentUser.email &&
          b.guestEmail.toLowerCase() === currentUser.email.toLowerCase()
        ) {
          return true;
        }
        return false;
      })
    : [];

  return () => {
      window.clearTimeout(timer);
      window.removeEventListener('partydial-bookings-updated', refresh);
      window.removeEventListener('partydial-parties-updated', refresh);
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, [syncAuthSession]);

  const visibleHostedParties = currentUser
    ? hostedParties.filter((p) => Boolean(p.hostUserId && p.hostUserId === currentUser.$id))
    : [];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadReceiptPdf = (booking: PartyBooking) => {
    if (!booking.pdfBase64) return;
    const byteChars = atob(booking.pdfBase64);
    const byteNums = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNums[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PartyDial_Ticket_${booking.bookingCode}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadIcs = (booking: PartyBooking) => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//PartyDial//Party Pass//EN',
      'BEGIN:VEVENT',
      `UID:${booking.bookingCode}@partydial.com`,
      `SUMMARY:${booking.partyTitle}`,
      `LOCATION:${booking.revealedAddress}`,
      `DESCRIPTION:Booking Code: ${booking.bookingCode} | Host: ${booking.hostName}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.bookingCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const myTickets = currentUser
    ? bookings.filter((b) => {
        if (b.guestUserId && b.guestUserId === currentUser.$id) return true;
        if (
          b.guestEmail &&
          currentUser.email &&
          b.guestEmail.toLowerCase() === currentUser.email.toLowerCase()
        ) {
          return true;
        }
        return false;
      })
    : [];

  return (
    <main className="min-h-screen bg-[#F8F9FA] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Party Passes &amp; Hosted Events
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Show your QR code at the door or manage guests for parties you&apos;re hosting.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/parties"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-slate-300 inline-flex items-center gap-1.5"
            >
              Browse Parties
            </Link>
            <Link
              href="/host-party"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus size={16} aria-hidden="true" />
              Host a Party
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Passes and hosted parties"
          className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex bg-white p-1.5 rounded-2xl border border-[#EAEAEA] shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tickets'}
            onClick={() => setActiveTab('tickets')}
            className={`min-h-[42px] px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
              activeTab === 'tickets'
                ? 'bg-[#e11d48] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Ticket size={16} className="shrink-0" aria-hidden="true" />
            <span className="truncate">My Tickets ({myTickets.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hosting'}
            onClick={() => setActiveTab('hosting')}
            className={`min-h-[42px] px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
              activeTab === 'hosting'
                ? 'bg-[#e11d48] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PartyPopper size={16} className="shrink-0" aria-hidden="true" />
            <span className="truncate">
              {currentUser ? `Hosted (${visibleHostedParties.length})` : 'Hosted Parties'}
            </span>
          </button>
        </div>

        {/* TAB 1: MY TICKETS */}
        {activeTab === 'tickets' && (
          <section className="space-y-5">
            {myTickets.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#EAEAEA] p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-rose-50 text-[#e11d48] flex items-center justify-center mx-auto mb-4">
                  <QrCode size={30} aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">No party passes yet</h2>
                <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                  Explore DJ nights, poolside cabanas, house parties, or free RSVPs and book your instant QR pass.
                </p>
                <Link
                  href="/parties"
                  className="mt-6 inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-[#e11d48] text-white text-sm font-bold hover:bg-[#be123c]"
                >
                  Explore Live Parties
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            ) : (
              myTickets.map((booking) => {
                const isCancelled = booking.status === 'cancelled';
                const myTickets = currentUser
    ? bookings.filter((b) => {
        if (b.guestUserId && b.guestUserId === currentUser.$id) return true;
        if (
          b.guestEmail &&
          currentUser.email &&
          b.guestEmail.toLowerCase() === currentUser.email.toLowerCase()
        ) {
          return true;
        }
        return false;
      })
    : [];

  return (
                  <article
                    key={booking.id}
                    className={`bg-white rounded-3xl border overflow-hidden shadow-sm ${
                      isCancelled ? 'border-slate-200 opacity-75' : 'border-[#EAEAEA]'
                    }`}
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      {/* Left Party Info */}
                      <div className="lg:col-span-8 p-6 sm:p-7 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              isCancelled
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {isCancelled ? 'Cancelled' : 'Confirmed Pass'}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-500">
                            Booking ID: {booking.bookingCode}
                          </span>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-slate-100">
                            <Image
                              src={booking.coverImage || STOCK_PHOTOS.royalBallroom}
                              alt={booking.partyTitle}
                              fill
                              unoptimized={
                                !booking.coverImage ||
                                booking.coverImage.startsWith('data:') ||
                                booking.coverImage.startsWith('http')
                              }
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <Link
                              href={`/parties/${booking.partySlug}`}
                              className="text-lg sm:text-xl font-extrabold text-slate-900 hover:text-[#e11d48] transition-colors"
                            >
                              {booking.partyTitle}
                            </Link>
                            <p className="text-xs text-slate-500 mt-0.5">Hosted by {booking.hostName}</p>
                            <p className="text-xs font-semibold text-slate-700 mt-2 flex items-center gap-1.5">
                              <Calendar size={13} className="text-[#e11d48]" aria-hidden="true" />
                              {booking.partyDateLabel} • {booking.partyTimeLabel}
                            </p>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <MapPin size={14} className="text-[#e11d48]" aria-hidden="true" />
                            Venue Address (Unlocked)
                          </p>
                          <p className="text-slate-600 pl-5">{booking.revealedAddress}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                          <div className="text-slate-600">
                            Guest: <strong className="text-slate-900">{booking.guestName}</strong> •{' '}
                            Total Paid:{' '}
                            <strong className="text-slate-900">
                              {booking.totalPaid === 0 ? 'FREE RSVP' : `₹${booking.totalPaid.toLocaleString('en-IN')}`}
                            </strong>
                            {booking.transactionId && (
                              <span className="block text-[11px] text-slate-400 mt-0.5 font-mono">
                                Txn: {booking.transactionId}
                                {booking.receiptNumber ? ` • ${booking.receiptNumber}` : ''}
                              </span>
                            )}
                          </div>

                          {!isCancelled && (
                            <div className="flex flex-wrap items-center gap-2">
                              {booking.pdfBase64 && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadReceiptPdf(booking)}
                                  className="min-h-[36px] px-3 rounded-lg border border-slate-300 bg-slate-900 text-white font-semibold inline-flex items-center gap-1.5 hover:bg-slate-800"
                                >
                                  <Download size={13} aria-hidden="true" />
                                  Receipt &amp; Ticket PDF
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDownloadIcs(booking)}
                                className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50"
                              >
                                <Download size={13} aria-hidden="true" />
                                Add to Calendar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Cancel this party booking?')) {
                                    cancelPartyBooking(booking.id);
                                  }
                                }}
                                className="min-h-[36px] px-3 rounded-lg border border-rose-200 text-rose-600 font-semibold inline-flex items-center gap-1.5 hover:bg-rose-50"
                              >
                                <XCircle size={13} aria-hidden="true" />
                                Cancel Pass
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right Perforated QR Passes */}
                      <div className="lg:col-span-4 bg-slate-950 text-white p-6 flex flex-col justify-center items-center gap-4 border-t lg:border-t-0 lg:border-l border-dashed border-slate-700">
                        {booking.tickets.slice(0, 1).map((t) => (
                          <div key={t.ticketId} className="text-center space-y-2.5">
                            <div className="p-2.5 bg-white rounded-2xl inline-block shadow-lg">
                              <QrCodeSvg value={t.qrPayload} size={136} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                                {t.tierName}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                                {t.ticketId}
                              </p>
                              {booking.tickets.length > 1 && (
                                <p className="text-xs font-semibold text-emerald-300 mt-1">
                                  +{booking.tickets.length - 1} more pass{booking.tickets.length > 2 ? 'es' : ''} in this booking
                                </p>
                              )}
                              {t.checkedIn && (
                                <span className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                                  <CheckCircle2 size={12} aria-hidden="true" />
                                  Checked In at {t.checkedInAt}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* TAB 2: PARTIES I HOST */}
        {activeTab === 'hosting' && (
          <section className="space-y-5">
            {isCheckingAuth ? (
              <div className="bg-white rounded-3xl border border-[#EAEAEA] p-12 text-center space-y-3">
                <Loader2 size={28} className="animate-spin text-[#e11d48] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-600">Checking your host account...</p>
              </div>
            ) : !currentUser ? (
              <div className="bg-white rounded-3xl border border-[#EAEAEA] p-6 sm:p-10 shadow-sm max-w-lg mx-auto space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-[#e11d48] flex items-center justify-center mx-auto">
                    <Lock size={22} aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Sign in first to manage your parties
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Verify your account to view, edit, pause bookings, or scan guest QR passes for parties you host.
                  </p>
                </div>

                <MobileOtpAuthForm
                  onSuccess={() => {
                    syncAuthSession();
                  }}
                  onGoogleLogin={handleGoogleLogin}
                />
              </div>
            ) : visibleHostedParties.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#EAEAEA] p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-700 flex items-center justify-center mx-auto mb-4">
                  <PartyPopper size={30} aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">You haven&apos;t hosted a party yet</h2>
                <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                  Launch a house party, club night, rooftop mixer, or private RSVP in 2 minutes and manage guest check-ins right here.
                </p>
                <Link
                  href="/host-party"
                  className="mt-6 inline-flex items-center gap-2 min-h-[46px] px-6 py-3 rounded-xl bg-[#e11d48] text-white text-sm font-bold hover:bg-[#be123c]"
                >
                  <Plus size={16} aria-hidden="true" />
                  Host Your First Party
                </Link>
              </div>
            ) : (
              visibleHostedParties.map((party) => {
                const partyBookings = bookings.filter(
                  (b) => b.partyId === party.id && b.status === 'confirmed'
                );
                const totalPassesSold = partyBookings.reduce((sum, b) => sum + b.tickets.length, 0);
                const grossSales = partyBookings.reduce(
                  (sum, b) => sum + Math.max(0, b.ticketSubtotal - (b.discountAmount || 0)),
                  0
                );
                const hostFee = Math.round(grossSales * 0.05);
                const netHostPayout = Math.max(0, grossSales - hostFee);
                const shareUrl =
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/parties/${party.slug}`
                    : `/parties/${party.slug}`;

                const myTickets = currentUser
    ? bookings.filter((b) => {
        if (b.guestUserId && b.guestUserId === currentUser.$id) return true;
        if (
          b.guestEmail &&
          currentUser.email &&
          b.guestEmail.toLowerCase() === currentUser.email.toLowerCase()
        ) {
          return true;
        }
        return false;
      })
    : [];

  return (
                  <article
                    key={party.id}
                    className="bg-white rounded-3xl border border-[#EAEAEA] p-5 sm:p-7 shadow-sm space-y-5"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#e11d48]">
                            {party.category} • {party.dateLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              party.bookingStatus === 'paused'
                                ? 'bg-amber-100 text-amber-800'
                                : isBookingClosed(party)
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {party.bookingStatus === 'paused'
                              ? 'Bookings Paused'
                              : isBookingClosed(party)
                              ? 'Booking Closed'
                              : 'Live'}
                          </span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 break-words">
                          {party.title}
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          {party.locality}, {party.city} • {party.timeLabel}
                        </p>
                        {party.lastBookingDate && (
                          <p className="text-xs font-semibold text-slate-600 mt-1.5 inline-flex items-center gap-1.5">
                            <Clock size={12} className="text-[#e11d48]" aria-hidden="true" />
                            Last Booking Date: {formatLastBookingLabel(party.lastBookingDate)}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          href={`/host-party?edit=${party.id}`}
                          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 hover:border-[#e11d48]/40 hover:text-[#e11d48]"
                        >
                          <Pencil size={13} aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentUser) return;
                            toggleHostedPartyStatus(party.id);
                          }}
                          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50"
                        >
                          {party.bookingStatus === 'paused' ? (
                            <>
                              <PlayCircle size={14} className="text-emerald-600" aria-hidden="true" />
                              Reopen
                            </>
                          ) : (
                            <>
                              <PauseCircle size={14} className="text-amber-600" aria-hidden="true" />
                              Pause
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(party.id, shareUrl)}
                          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50"
                        >
                          {copiedId === party.id ? (
                            <>
                              <Check size={14} className="text-emerald-600" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={14} aria-hidden="true" />
                              Share Link
                            </>
                          )}
                        </button>
                        <Link
                          href={`/parties/${party.slug}`}
                          className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          View
                          <ExternalLink size={13} aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setPartyToDelete(party);
                            deleteDialogRef.current?.showModal();
                          }}
                          aria-label={`Remove ${party.title}`}
                          className="min-h-[40px] px-3 rounded-xl border border-rose-200 text-xs font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {/* Mini Host Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                      <div className="p-2.5 sm:p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Bookings</p>
                        <p className="text-base sm:text-lg font-extrabold text-slate-900">{partyBookings.length}</p>
                      </div>
                      <div className="p-2.5 sm:p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Passes</p>
                        <p className="text-base sm:text-lg font-extrabold text-slate-900">{totalPassesSold}</p>
                      </div>
                      <div className="p-2.5 sm:p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                        <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Ticket Sales</p>
                        <p className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                          ₹{grossSales.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="p-2.5 sm:p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/70">
                        <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-800">Net Payout (95%)</p>
                        <p className="text-base sm:text-lg font-extrabold text-emerald-700 truncate">
                          ₹{netHostPayout.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-emerald-700/80">
                          After 5% host fee (-₹{hostFee.toLocaleString('en-IN')})
                        </p>
                      </div>
                    </div>

                    {/* Guest List & Door Check-In Simulator */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Guest List &amp; Door QR Check-In
                      </p>
                      {partyBookings.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          No bookings yet — share your invite link or book a test pass on your event page to test door check-in!
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {partyBookings.map((bk) =>
                            bk.tickets.map((t) => (
                              <div
                                key={t.ticketId}
                                className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                              >
                                <div>
                                  <p className="font-bold text-slate-900">
                                    {bk.guestName} • <span className="text-[#e11d48]">{t.tierName}</span>
                                  </p>
                                  <p className="font-mono text-slate-400 text-[11px]">{t.ticketId}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!currentUser) return;
                                    toggleTicketCheckIn(bk.id, t.ticketId);
                                  }}
                                  className={`min-h-[36px] px-3.5 rounded-lg font-bold transition-colors ${
                                    t.checkedIn
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                      : 'bg-slate-900 text-white hover:bg-[#e11d48]'
                                  }`}
                                >
                                  {t.checkedIn ? `✓ Checked In (${t.checkedInAt})` : 'Scan / Check In'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}
      </div>

      {/* Native <dialog> Confirm Remove Party */}
      <dialog
        ref={deleteDialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby="delete-party-title"
        className="m-auto w-[calc(100%-24px)] max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs"
      >
        <h1 id="delete-party-title" className="text-lg font-extrabold text-slate-900">
          Remove this party?
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {partyToDelete ? (
            <>
              Are you sure you want to delete <strong>{partyToDelete.title}</strong>? It will no longer appear on PartyDial.
            </>
          ) : (
            'This party will be removed from your hosted list.'
          )}
        </p>
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => {
              setPartyToDelete(null);
              deleteDialogRef.current?.close();
            }}
            className="min-h-[44px] px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Keep Party
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentUser && partyToDelete) {
                deleteHostedParty(partyToDelete.id);
              }
              setPartyToDelete(null);
              deleteDialogRef.current?.close();
            }}
            className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold"
          >
            Remove Party
          </button>
        </div>
      </dialog>
    </main>
  );
}
