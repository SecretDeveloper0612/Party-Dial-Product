'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Building2, CheckCircle2, Loader2, Send } from 'lucide-react';
import { account } from '@/lib/appwrite';
import MobileOtpAuthForm from '@/shared/components/auth/MobileOtpAuthForm';

const EVENT_TYPES = [
  'Wedding',
  'Reception',
  'Engagement',
  'Birthday Party',
  'Anniversary',
  'Corporate Event',
  'Social Gathering',
  'Other',
];

function getApiBaseUrl() {
  const base =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'https://party-dial-product-server.onrender.com/api';
  return base.endsWith('/api') ? base : `${base}/api`;
}

interface DedicatedVenueInquiryCardProps {
  venueId: string;
  venueName: string;
  venueSlug?: string;
}

export default function DedicatedVenueInquiryCard({
  venueId,
  venueName,
  venueSlug = '',
}: DedicatedVenueInquiryCardProps) {
  const [user, setUser] = useState<any>(null);
  const [step, setStep] = useState<'form' | 'auth' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [notes, setNotes] = useState('');
  const [inquiryId, setInquiryId] = useState('');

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
    loadUser();
  }, []);

  const submitDedicated = async (currentUser: any) => {
    setIsSubmitting(true);
    setError('');
    try {
      const res = await fetch(`${getApiBaseUrl()}/leads/dedicated-inquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.$id,
          targetVenueId: venueId,
          venueName,
          venueSlug,
          customerName: fullName || currentUser.name || 'Guest',
          customerEmail: email || currentUser.email || '',
          customerPhone: currentUser.phone || 'Verified Mobile',
          eventType,
          guestCount,
          eventDate,
          requirementNotes: notes,
          sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to send inquiry.');
      }
      setInquiryId(data.inquiryId);
      setStep('success');
    } catch (err: any) {
      setError(err?.message || 'Unable to send inquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentUser = user || (await loadUser());
    if (!currentUser) {
      setStep('auth');
      return;
    }
    await submitDedicated(currentUser);
  };

  return (
    <div className="bg-white rounded-3xl border border-[#EAEAEA] shadow-[0_12px_36px_-10px_rgba(0,0,0,0.08)] p-6">
      <div className="flex items-center gap-3 pb-4 mb-4 border-b border-[#EAEAEA]">
        <div className="w-10 h-10 rounded-2xl bg-[#E11D47]/10 text-[#E11D47] flex items-center justify-center shrink-0">
          <Building2 size={19} />
        </div>
        <div className="min-w-0">
          <h3
            className="text-base font-bold text-[#202124] truncate"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            Get Free Customized Quotes
          </h3>
          <p className="text-xs text-[#777777] truncate">
            Contact {venueName} directly
          </p>
        </div>
      </div>

      {step === 'auth' && (
        <div className="space-y-3">
          <p className="text-xs text-[#777777]">
            Verify your mobile number to send your inquiry directly to{' '}
            <span className="font-semibold text-[#202124]">{venueName}</span>.
          </p>
          <MobileOtpAuthForm
            onSuccess={async () => {
              const u = await loadUser();
              if (u) await submitDedicated(u);
            }}
            onGoogleLogin={() => {
              import('@/lib/googleOAuth').then(({ startGoogleOAuth }) =>
                startGoogleOAuth(`${window.location.pathname}${window.location.search}`)
              );
            }}
          />
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={handleFormSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name *"
            className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address (Optional)"
            className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              required
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="w-full h-11 px-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
            >
              <option value="">Event Type *</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              min={1}
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              placeholder="Guests *"
              className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
            />
          </div>
          <input
            type="date"
            required
            min={new Date().toISOString().split('T')[0]}
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="w-full h-11 px-3.5 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
          />
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Requirement notes (optional)"
            className="w-full p-3 bg-white border border-[#EAEAEA] rounded-xl text-sm focus:outline-none focus:border-[#E11D47]"
          />

          {error && <p className="text-xs text-[#E11D47] font-medium">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <>
                <span>Get Best Rates</span>
                <Send size={15} />
              </>
            )}
          </button>
        </form>
      )}

      {step === 'success' && (
        <div className="text-center py-3 space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 size={26} />
          </div>
          <h4 className="text-base font-bold text-[#202124]">
            Your Inquiry Has Been Sent!
          </h4>
          <p className="text-xs text-[#777777]">
            Your requirements have been submitted to{' '}
            <span className="font-semibold text-[#202124]">{venueName}</span>.
          </p>
          {inquiryId && (
            <p className="text-xs font-semibold text-[#202124]">
              Inquiry ID: {inquiryId}
            </p>
          )}
          <Link
            href="/profile?tab=leads"
            className="inline-flex w-full h-10 rounded-xl bg-[#E11D47] text-white text-xs font-semibold items-center justify-center"
          >
            View My Inquiries
          </Link>
        </div>
      )}
    </div>
  );
}
