'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  CheckCircle2,
  Loader2,
  MapPin,
  ArrowRight
} from 'lucide-react';

// --- SUBSCRIPTION MODEL ---
export type VenueSegment = 'above100' | 'below100';
export type BillingDuration = 'quarterly' | 'halfYearly' | 'annually';

export interface PlanOption {
  id: string;
  segment: VenueSegment;
  duration: BillingDuration;
  name: string;
  periodLabel: string;
  months: number;
  monthlyRate: number;
  totalWithGst: number;
  paxLabel: string;
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    id: 'above100_quarterly',
    segment: 'above100',
    duration: 'quarterly',
    name: 'Quarterly',
    periodLabel: '3 Months',
    months: 3,
    monthlyRate: 7999,
    totalWithGst: 23997,
    paxLabel: 'Above 100 PAX'
  },
  {
    id: 'above100_halfYearly',
    segment: 'above100',
    duration: 'halfYearly',
    name: 'Half-Yearly',
    periodLabel: '6 Months',
    months: 6,
    monthlyRate: 7999,
    totalWithGst: 47994,
    paxLabel: 'Above 100 PAX'
  },
  {
    id: 'above100_annually',
    segment: 'above100',
    duration: 'annually',
    name: 'Yearly',
    periodLabel: '12 Months',
    months: 12,
    monthlyRate: 7999,
    totalWithGst: 95988,
    paxLabel: 'Above 100 PAX'
  },
  {
    id: 'below100_quarterly',
    segment: 'below100',
    duration: 'quarterly',
    name: 'Quarterly',
    periodLabel: '3 Months',
    months: 3,
    monthlyRate: 4999,
    totalWithGst: 14997,
    paxLabel: 'Below 100 PAX'
  },
  {
    id: 'below100_halfYearly',
    segment: 'below100',
    duration: 'halfYearly',
    name: 'Half-Yearly',
    periodLabel: '6 Months',
    months: 6,
    monthlyRate: 4999,
    totalWithGst: 29994,
    paxLabel: 'Below 100 PAX'
  },
  {
    id: 'below100_annually',
    segment: 'below100',
    duration: 'annually',
    name: 'Yearly',
    periodLabel: '12 Months',
    months: 12,
    monthlyRate: 4999,
    totalWithGst: 59988,
    paxLabel: 'Below 100 PAX'
  }
];

const SEGMENT_META: Record<
  VenueSegment,
  {
    tabTitle: string;
    tabSub: string;
    cardEyebrow: string;
    cardTitle: string;
    cardDesc: string;
    monthlyRate: number;
    leadNote: string;
    weddingIncluded: boolean;
  }
> = {
  above100: {
    tabTitle: 'Above 100 PAX',
    tabSub: 'Resorts, Hotels & Banquets',
    cardEyebrow: 'Venues Above 100 PAX',
    cardTitle: 'Resorts, Hotels, Banquets & Lawns',
    cardDesc:
      'Designed for larger venues and hospitality properties hosting 100+ guests, including full-scale weddings and corporate events.',
    monthlyRate: 7999,
    leadNote: 'Includes Wedding & all event category leads.',
    weddingIncluded: true
  },
  below100: {
    tabTitle: 'Below 100 PAX',
    tabSub: 'Cafes & Restaurants',
    cardEyebrow: 'Venues Below 100 PAX',
    cardTitle: 'Cafes, Restaurants & Lounges',
    cardDesc:
      'Built for cafes, restaurants, and intimate spaces hosting gatherings under 100 guests such as birthdays, corporate mixers, and private dining.',
    monthlyRate: 4999,
    leadNote: 'Wedding category leads are not included in this plan.',
    weddingIncluded: false
  }
};

// --- INQUIRY POPUP COMPONENT ---
const InquiryPopup = React.memo(({
  plan,
  onClose
}: {
  plan: PlanOption | null;
  onClose: () => void;
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    venueName: '',
    city: '',
    pincode: '',
    selectedPlanId: plan?.id || 'above100_quarterly'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [suggestions, setSuggestions] = useState<{ display: string; city: string; district: string; pincode: string }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingPincode, setIsLoadingPincode] = useState(false);

  useEffect(() => {
    if (plan) {
      setFormData(prev => ({ ...prev, selectedPlanId: plan.id }));
    }
  }, [plan]);

  useEffect(() => {
    const fetchPincode = async () => {
      const input = formData.pincode.trim();
      if (input.length < 3) {
        setSuggestions([]);
        return;
      }

      setIsLoadingPincode(true);
      try {
        const url = /^\d+$/.test(input)
          ? `https://api.postalpincode.in/pincode/${input}`
          : `https://api.postalpincode.in/postoffice/${input}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data[0]?.Status === 'Success') {
          const offices = data[0].PostOffice || [];
          setSuggestions(
            offices
              .map((o: { Name: string; District: string; Pincode: string }) => ({
                display: `${o.Name}, ${o.District}`,
                city: o.Name,
                district: o.District,
                pincode: o.Pincode
              }))
              .slice(0, 5)
          );
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error('Pincode fetch error:', err);
      } finally {
        setIsLoadingPincode(false);
      }
    };

    const timer = setTimeout(fetchPincode, 400);
    return () => clearTimeout(timer);
  }, [formData.pincode]);

  const selectPincode = (suggestion: { city: string; district: string; pincode: string }) => {
    setFormData(prev => ({
      ...prev,
      pincode: suggestion.pincode,
      city: `${suggestion.city}, ${suggestion.district}`
    }));
    setShowSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const selectedPlan = PLAN_OPTIONS.find(p => p.id === formData.selectedPlanId) || plan;
      const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
      const serverUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

      const response = await fetch(`${serverUrl}/leads/partner-enquiry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          plan: selectedPlan
            ? `${selectedPlan.paxLabel} (${selectedPlan.name}) - ₹${selectedPlan.monthlyRate.toLocaleString()}/mo (₹${selectedPlan.totalWithGst.toLocaleString()} for ${selectedPlan.periodLabel})`
            : 'Partner Membership',
          venueName: formData.venueName,
          city: formData.city,
          pincode: formData.pincode,
          guestCapacity: selectedPlan?.paxLabel || 'Above 100 PAX'
        })
      });

      if (response.ok) {
        setIsSubmitted(true);
      } else {
        alert('Failed to submit inquiry. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      alert('Internal error. Please check your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        className="bg-white rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative border border-slate-200 max-h-[90vh] overflow-y-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>

        {isSubmitted ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={28} />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">Inquiry Received</h3>
            <p className="text-slate-500 text-sm mb-6">
              Our partner team will contact you within 2 hours to activate your venue account.
            </p>
            <button
              onClick={onClose}
              className="w-full py-3 bg-slate-900 text-white rounded-xl font-semibold text-xs uppercase tracking-wider hover:bg-slate-800 transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                Partner Consultation
              </p>
              <h3 className="text-xl font-semibold font-sf text-slate-900 mt-1 tracking-tight">
                Talk to Our Team
              </h3>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">
                Share your venue details and we will help you get onboarded.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 font-pd">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selected Plan
                </label>
                <select
                  value={formData.selectedPlanId}
                  onChange={(e) => setFormData(prev => ({ ...prev, selectedPlanId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  <optgroup label="Above 100 PAX (Resorts & Hotels — ₹7,999/mo)">
                    {PLAN_OPTIONS.filter(p => p.segment === 'above100').map(p => (
                      <option key={p.id} value={p.id}>
                        Above 100 PAX • {p.name} ({p.periodLabel}) — ₹{p.totalWithGst.toLocaleString()}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Below 100 PAX (Cafes & Restaurants — ₹4,999/mo)">
                    {PLAN_OPTIONS.filter(p => p.segment === 'below100').map(p => (
                      <option key={p.id} value={p.id}>
                        Below 100 PAX • {p.name} ({p.periodLabel}) — ₹{p.totalWithGst.toLocaleString()}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Ramesh Chandra"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="contact@myvenue.com"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Venue Name</label>
                <input
                  type="text"
                  required
                  value={formData.venueName}
                  onChange={(e) => setFormData(prev => ({ ...prev, venueName: e.target.value }))}
                  placeholder="Royal Greens Resort / Urban Brew Cafe"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formData.pincode}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, pincode: e.target.value }));
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      placeholder="110001"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                    {isLoadingPincode && (
                      <Loader2 size={16} className="animate-spin text-slate-400 absolute right-3 top-3" />
                    )}
                  </div>
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                      {suggestions.map((s, idx) => (
                        <div
                          key={idx}
                          onClick={() => selectPincode(s)}
                          className="px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 border-b border-slate-100 last:border-0"
                        >
                          <MapPin size={12} className="text-slate-500" />
                          <span>{s.display} ({s.pincode})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="New Delhi"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl text-xs font-semibold uppercase tracking-wider text-white bg-slate-900 hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
});

InquiryPopup.displayName = 'InquiryPopup';

// --- MAIN PRICING PAGE ---
export default function PricingPage() {
  const [segment, setSegment] = useState<VenueSegment>('above100');
  const [inquiryPlan, setInquiryPlan] = useState<PlanOption | null>(null);
  const router = useRouter();

  const meta = SEGMENT_META[segment];
  const segmentPlans = PLAN_OPTIONS.filter(p => p.segment === segment);
  const defaultPlan = segmentPlans[0];

  const handleBuyNow = (plan: PlanOption) => {
    router.push(`/checkout?plan=${plan.id}`);
  };

  return (
    <div className="bg-[#FAFBFD] min-h-screen text-slate-900 font-pd antialiased">
      <AnimatePresence>
        {inquiryPlan && (
          <InquiryPopup plan={inquiryPlan} onClose={() => setInquiryPlan(null)} />
        )}
      </AnimatePresence>

      {/* HEADER + TWO VENUE CAPACITY SWITCHER */}
      <section className="relative pt-28 pb-10 md:pt-36 md:pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[380px] bg-gradient-to-b from-pink-500/8 via-purple-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold uppercase tracking-[0.18em] text-pink-600 shadow-2xs mb-4">
            Partner Pricing
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold font-sf text-slate-950 tracking-tight leading-[1.12]">
            Simple pricing by venue capacity
          </h1>
          <p className="mt-3.5 text-slate-500 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto leading-relaxed">
            Two transparent plans with zero booking commission. Choose your venue capacity below.
          </p>

          {/* 2-OPTION SEGMENT TOGGLE: ABOVE 100 PAX vs BELOW 100 PAX */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto text-left p-2 rounded-2xl bg-slate-100/90 border border-slate-200/80">
            {(['above100', 'below100'] as VenueSegment[]).map((key) => {
              const info = SEGMENT_META[key];
              const isSelected = segment === key;
              const isAbove = key === 'above100';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSegment(key)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${isSelected
                      ? isAbove
                        ? 'bg-white border-pink-300 shadow-sm ring-2 ring-pink-500/15'
                        : 'bg-white border-blue-300 shadow-sm ring-2 ring-blue-500/15'
                      : 'bg-transparent border-transparent hover:bg-white/60'
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold font-sf text-slate-950">
                      {info.tabTitle}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${isSelected
                          ? isAbove
                            ? 'bg-pink-50 text-pink-700'
                            : 'bg-blue-50 text-blue-700'
                          : 'text-slate-500'
                        }`}
                    >
                      ₹{info.monthlyRate.toLocaleString()}/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{info.tabSub}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* WIDE SINGLE PRICING CARD */}
      <section className="pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_18px_50px_-18px_rgba(15,23,42,0.12)] overflow-hidden">
            {/* Subtle Top Accent Bar */}
            <div
              className={`h-1.5 w-full ${segment === 'above100'
                  ? 'bg-gradient-to-r from-rose-500 via-pink-600 to-purple-600'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                }`}
            />

            <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Explanation & Price */}
              <div className="lg:col-span-5 lg:pr-8 lg:border-r lg:border-slate-100">
                <span
                  className={`inline-block text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full border ${segment === 'above100'
                      ? 'bg-pink-50 text-pink-700 border-pink-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                >
                  {meta.cardEyebrow}
                </span>

                <h2 className="text-2xl sm:text-[26px] font-semibold font-sf text-slate-950 mt-3 leading-snug">
                  {meta.cardTitle}
                </h2>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  {meta.cardDesc}
                </p>

                <div className="mt-6 pt-6 border-t border-slate-100">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-semibold font-sf tracking-tight text-slate-950">
                      ₹{meta.monthlyRate.toLocaleString()}
                    </span>
                    <span className="text-sm text-slate-500 font-medium">/ month</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5">
                    Billed Quarterly, Half-Yearly, or Yearly • Inclusive of 18% GST
                  </p>

                  <div
                    className={`mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium ${meta.weddingIncluded
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50/80 border-amber-200 text-amber-800'
                      }`}
                  >
                    {meta.weddingIncluded ? (
                      <Check size={14} strokeWidth={2.5} className="shrink-0 text-emerald-600" />
                    ) : (
                      <X size={14} strokeWidth={2.5} className="shrink-0 text-amber-600" />
                    )}
                    <span>{meta.leadNote}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Highlights & CTA */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                    Plan Highlights
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {[
                      {
                        label: segment === 'above100' ? 'Capacity above 100 PAX' : 'Capacity below 100 PAX',
                        ok: true
                      },
                      {
                        label: segment === 'above100' ? 'Wedding & all event leads included' : 'Excludes wedding category leads',
                        ok: segment === 'above100'
                      },
                      {
                        label: 'OTP-verified customer phone & email alerts',
                        ok: true
                      },
                      {
                        label: 'Lead CRM, Quotation & GST Invoice Maker',
                        ok: true
                      },
                      {
                        label: 'Quarterly, Half-Yearly & Yearly billing',
                        ok: true
                      },
                      {
                        label: '0% commission on venue bookings',
                        ok: true
                      }
                    ].map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 text-xs sm:text-[13px] font-medium text-slate-700"
                      >
                        {feat.ok ? (
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                            <Check size={12} strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                            <X size={12} strokeWidth={2.5} />
                          </span>
                        )}
                        <span className={!feat.ok ? 'text-rose-700 font-semibold' : ''}>{feat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Selected Plan
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {meta.tabTitle} ({meta.tabSub}) — ₹{meta.monthlyRate.toLocaleString()}/month
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInquiryPlan(defaultPlan)}
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Contact Sales
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBuyNow(defaultPlan)}
                      className={`px-6 py-3 rounded-xl text-white text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 shadow-md ${segment === 'above100'
                          ? 'bg-gradient-to-r from-rose-500 via-pink-600 to-purple-600 hover:opacity-95 shadow-pink-500/20'
                          : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 shadow-blue-500/20'
                        }`}
                    >
                      <span>Get Started</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT YOU WILL GET TABLE */}
      <section className="pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold font-sf text-slate-950">
                What You Will Get
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Side-by-side overview of features and lead categories included in each plan.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              All rates inclusive of 18% GST
            </span>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-4 px-6 font-semibold text-slate-700 bg-slate-50/70 w-[40%]">
                      Included Benefits
                    </th>
                    <th className="py-4 px-6 font-semibold text-slate-950 text-center bg-pink-50/35 border-l border-slate-100 w-[30%]">
                      Above 100 PAX
                      <span className="block text-xs font-medium text-pink-600 mt-0.5">
                        ₹7,999 / month
                      </span>
                    </th>
                    <th className="py-4 px-6 font-semibold text-slate-950 text-center bg-blue-50/35 border-l border-slate-100 w-[30%]">
                      Below 100 PAX
                      <span className="block text-xs font-medium text-blue-600 mt-0.5">
                        ₹4,999 / month
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">Ideal Venue Types</td>
                    <td className="py-4 px-6 text-slate-600 text-center border-l border-slate-100">
                      Resorts, Hotels, Banquets &amp; Lawns
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-center border-l border-slate-100">
                      Cafes, Restaurants &amp; Lounges
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">Billing Options (Incl. 18% GST)</td>
                    <td className="py-4 px-6 text-slate-600 text-center border-l border-slate-100">
                      Quarterly, Half-Yearly &amp; Yearly
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-center border-l border-slate-100">
                      Quarterly, Half-Yearly &amp; Yearly
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">Wedding Category Leads</td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                        <Check size={13} strokeWidth={2.5} />
                        Included
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                        <X size={13} strokeWidth={2.5} />
                        Not Included
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">
                      Birthday, Corporate, Anniversary &amp; Private Party Leads
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">
                      OTP-Verified Customer Phone &amp; Email Alerts
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">
                      Lead CRM, Quotation &amp; Digital GST Invoice Maker
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center border-l border-slate-100">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 text-slate-800 font-medium">Platform Booking Commission</td>
                    <td className="py-4 px-6 text-slate-900 font-semibold text-center border-l border-slate-100">
                      0% (Zero)
                    </td>
                    <td className="py-4 px-6 text-slate-900 font-semibold text-center border-l border-slate-100">
                      0% (Zero)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
            >
              Already a partner? Sign in to dashboard →
            </Link>
          </div>
        </div>
      </section>

      {/* JSON-LD STRUCTURED DATA */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            "name": "PartyDial Venue Partner Subscription",
            "description": "Subscription plans for venues above 100 PAX (₹7,999/mo) and cafes & restaurants below 100 PAX (₹4,999/mo, excluding wedding leads) billed Quarterly, Half-Yearly, or Yearly.",
            "brand": { "@type": "Brand", "name": "PartyDial" },
            "offers": PLAN_OPTIONS.map(p => ({
              "@type": "Offer",
              "name": `${p.paxLabel} - ${p.periodLabel}`,
              "price": String(p.totalWithGst),
              "priceCurrency": "INR",
              "availability": "https://schema.org/InStock"
            }))
          })
        }}
      />
    </div>
  );
}
