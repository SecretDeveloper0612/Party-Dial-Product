'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Building2,
  CheckCircle2,
  ArrowRight,
  Pencil,
  Loader2,
  MessageSquareHeart,
} from 'lucide-react';
import { account } from '@/lib/appwrite';
import MobileOtpAuthForm from '@/shared/components/auth/MobileOtpAuthForm';
import MultiPincodeSelector, { type PincodeItem } from './inquiry/MultiPincodeSelector';

const EVENT_TYPES = [
  'Wedding',
  'Reception',
  'Engagement',
  'Birthday Party',
  'Anniversary',
  'Corporate Event',
  'Conference',
  'Farewell Party',
  'Social Gathering',
  'Other',
];

const GUEST_CAPACITIES = [
  '0-50',
  '50-100',
  '100-200',
  '200-500',
  '500-1000',
  '1000-2000',
  '2000+',
];

const BUDGET_RANGES = [
  'Under ₹50,000',
  '₹50,000 - ₹1,50,000',
  '₹1,50,000 - ₹3,00,000',
  '₹3,00,000 - ₹5,00,000',
  '₹5,00,000+',
];

function getApiBaseUrl() {
  const base =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'https://party-dial-product-server.onrender.com/api';
  return base.endsWith('/api') ? base : `${base}/api`;
}

export default function PopupInquiry() {
  const pathname = usePathname();
  const isPartyRoute =
    pathname?.startsWith('/event-inquiry') ||
    pathname?.startsWith('/parties') ||
    pathname?.startsWith('/host-party') ||
    pathname?.startsWith('/my-tickets') ||
    pathname?.startsWith('/terms') ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/signup') ||
    pathname?.startsWith('/forgot-password') ||
    pathname?.startsWith('/reset-password') ||
    pathname?.startsWith('/auth');
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [step, setStep] = useState<'auth' | 'form' | 'review' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState('');
  const [guestCapacity, setGuestCapacity] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [budget, setBudget] = useState('');
  const [selectedPincodes, setSelectedPincodes] = useState<PincodeItem[]>([]);
  const [notes, setNotes] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    inquiryId: string;
    createdAt: string;
  } | null>(null);

  const loadUser = async () => {
    try {
      const u = await account.get();
      setUser(u);
      if (u.name && !fullName) setFullName(u.name);
      if (u.email && !email) setEmail(u.email);
      return u;
    } catch {
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    const handleOpen = async () => {
      setError('');
      const u = await loadUser();
      setStep(u ? 'form' : 'auth');
      setIsOpen(true);
    };
    window.addEventListener('open-inquiry-popup', handleOpen);
    return () => window.removeEventListener('open-inquiry-popup', handleOpen);
  }, []);

  const handleOpenClick = async () => {
    setError('');
    const u = await loadUser();
    setStep(u ? 'form' : 'auth');
    setIsOpen(true);
  };

  const handleGoogleLogin = async () => {
    try {
      const { startGoogleOAuth } = await import('@/lib/googleOAuth');
      await startGoogleOAuth(`${window.location.pathname}${window.location.search}`);
    } catch (error) {
      console.error('Google login failed:', error);
    }
  };

  const handleSubmitInquiry = async () => {
    if (!user) {
      setStep('auth');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch(`${getApiBaseUrl()}/leads/general-inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.$id,
          customerName: fullName,
          customerEmail: email,
          customerPhone: user.phone || 'Verified Mobile',
          eventType,
          guestCapacity,
          eventDate,
          budget,
          selectedPincodes: selectedPincodes.map((p) => p.pincode),
          requirementNotes: notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit inquiry.');
      }
      setSubmittedResult({
        inquiryId: data.inquiryId,
        createdAt: data.createdAt,
      });
      setStep('success');
    } catch (err: any) {
      setError(err?.message || 'Unable to submit inquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid =
    fullName.trim().length > 1 &&
    Boolean(eventType) &&
    Boolean(guestCapacity) &&
    Boolean(eventDate) &&
    selectedPincodes.length > 0;

  return (
    <>
      {/* Floating Contextual CTA Button (hidden on Host Party / Parties / My Tickets) */}
      {!isPartyRoute && (
        <button
          type="button"
          onClick={handleOpenClick}
          className="fixed bottom-4 md:bottom-5 right-5 z-40 inline-flex items-center gap-2 bg-[#E11D47] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-full shadow-[0_10px_28px_rgba(225,29,72,0.35)] transition-all hover:scale-105 active:scale-95"
          style={{ fontFamily: 'Poppins, sans-serif' }}
        >
          <MessageSquareHeart size={17} />
          <span>Get Free Quotes</span>
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[3px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#EAEAEA] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.22)] overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="bg-gradient-to-b from-rose-50/70 to-white px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#E11D47]/10 text-[#E11D47] flex items-center justify-center">
                    <Building2 size={19} />
                  </div>
                  <div>
                    <h3
                      className="text-base sm:text-lg font-bold text-[#202124]"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      {step === 'auth'
                        ? 'Welcome to PartyDial!'
                        : step === 'success'
                        ? 'Your Inquiry Has Been Submitted!'
                        : 'Tell Us About Your Celebration'}
                    </h3>
                    <p className="text-xs text-[#777777]">
                      {step === 'auth'
                        ? 'Sign in to connect with the best venues for your celebration.'
                        : step === 'success'
                        ? "We're finding the best venues for your celebration."
                        : 'Share your event requirements and get direct quotes from matching venues.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-[#F8F9FA] hover:bg-[#EAEAEA] flex items-center justify-center text-[#777777]"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-4">
                {step === 'auth' && (
                  <MobileOtpAuthForm
                    onSuccess={async () => {
                      await loadUser();
                      setStep('form');
                    }}
                    onGoogleLogin={handleGoogleLogin}
                  />
                )}

                {step === 'form' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your Name"
                          className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Email Address (Optional)
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Event Type *
                        </label>
                        <select
                          value={eventType}
                          onChange={(e) => setEventType(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        >
                          <option value="">Select Event</option>
                          {EVENT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Guest Capacity *
                        </label>
                        <select
                          value={guestCapacity}
                          onChange={(e) => setGuestCapacity(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        >
                          <option value="">Select Capacity</option>
                          {GUEST_CAPACITIES.map((c) => (
                            <option key={c} value={c}>
                              {c} Guests
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Proposed Event Date *
                        </label>
                        <input
                          type="date"
                          value={eventDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#202124] mb-1">
                          Approximate Budget
                        </label>
                        <select
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                          className="w-full h-11 px-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                        >
                          <option value="">Any Budget</option>
                          {BUDGET_RANGES.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] mb-1">
                        Pincode / Location * (Select one or more)
                      </label>
                      <MultiPincodeSelector
                        selected={selectedPincodes}
                        onChange={setSelectedPincodes}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202124] mb-1">
                        Additional Requirements (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Catering preferences, rooms needed, decor style..."
                        className="w-full p-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={!isFormValid}
                      onClick={() => setStep('review')}
                      className="w-full h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>Review Inquiry</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}

                {step === 'review' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-[#F8F9FA] border border-[#EAEAEA] space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Name</span>
                        <span className="font-semibold text-[#202124]">{fullName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Event Type</span>
                        <span className="font-semibold text-[#202124]">{eventType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Guest Capacity</span>
                        <span className="font-semibold text-[#202124]">{guestCapacity} Guests</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Event Date</span>
                        <span className="font-semibold text-[#202124]">{eventDate}</span>
                      </div>
                      {budget && (
                        <div className="flex justify-between">
                          <span className="text-[#777777]">Budget</span>
                          <span className="font-semibold text-[#202124]">{budget}</span>
                        </div>
                      )}
                      <div>
                        <span className="text-[#777777] block mb-1">Selected Pincodes</span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedPincodes.map((p) => (
                            <span
                              key={p.pincode}
                              className="px-2.5 py-0.5 rounded-full bg-rose-50 text-[#E11D47] text-xs font-semibold"
                            >
                              {p.pincode} — {p.locality}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {error && <p className="text-xs text-[#E11D47] font-medium">{error}</p>}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setStep('form')}
                        className="flex-1 h-11 rounded-xl border border-[#EAEAEA] text-sm font-semibold text-[#202124] flex items-center justify-center gap-1.5"
                      >
                        <Pencil size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleSubmitInquiry}
                        className="flex-[2] h-11 rounded-xl bg-[#E11D47] hover:bg-[#be123c] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <span>Submit My Inquiry</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {step === 'success' && submittedResult && (
                  <div className="text-center py-4 space-y-4">
                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 size={30} />
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F8F9FA] border border-[#EAEAEA] text-left text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Inquiry ID</span>
                        <span className="font-bold text-[#202124]">{submittedResult.inquiryId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Event Type</span>
                        <span className="font-semibold text-[#202124]">{eventType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#777777]">Locations</span>
                        <span className="font-semibold text-[#202124]">
                          {selectedPincodes.map((p) => p.pincode).join(', ')}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Link
                        href="/profile?tab=leads"
                        onClick={() => setIsOpen(false)}
                        className="flex-1 h-11 rounded-xl bg-[#E11D47] text-white text-sm font-semibold flex items-center justify-center"
                      >
                        View My Inquiries
                      </Link>
                      <Link
                        href="/venues"
                        onClick={() => setIsOpen(false)}
                        className="flex-1 h-11 rounded-xl border border-[#EAEAEA] text-[#202124] text-sm font-semibold flex items-center justify-center"
                      >
                        Explore Venues
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
