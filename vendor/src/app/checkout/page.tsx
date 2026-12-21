'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  ShieldCheck, 
  Check, 
  ArrowRight, 
  Lock, 
  User, 
  Phone, 
  Mail, 
  Building2, 
  FileText,
  AlertCircle,
  Loader2,
  ChevronLeft
} from 'lucide-react';
import { account, databases, DATABASE_ID, VENUES_COLLECTION_ID, Query } from '@/lib/appwrite';

// Pricing plans configured for checkout
type VenueSegment = 'above100' | 'below100';
type BillingDuration = 'quarterly' | 'halfYearly' | 'annually';

interface PlanOption {
  id: string;
  segment: VenueSegment;
  duration: BillingDuration;
  name: string;
  periodLabel: string;
  paxLabel: string;
  venueTypesLabel: string;
  weddingLeadsIncluded: boolean;
  monthlyRate: number;
  baseTotalPrice: number;
  gstAmount: number;        // 18% GST
  totalWithGst: number;     // Final payable
  features: string[];
}

const CHECKOUT_PLANS: Record<string, PlanOption> = {
  above100_quarterly: {
    id: 'above100_quarterly',
    segment: 'above100',
    duration: 'quarterly',
    name: 'Quarterly Plan',
    periodLabel: '3 Months',
    paxLabel: 'Above 100 PAX',
    venueTypesLabel: 'Resorts, Hotels, Banquets & Lawns',
    weddingLeadsIncluded: true,
    monthlyRate: 7999,
    baseTotalPrice: 20336,
    gstAmount: 3661,         // 20336 + 3661 = 23997
    totalWithGst: 23997,
    features: [
      'For Venues Above 100 PAX Capacity',
      'All Event Categories Incl. Wedding Leads',
      'Unlimited Verified Customer Inquiries',
      'Priority City Search Placement',
      'Direct WhatsApp & Phone Connect',
      'Lead CRM, Quotation & Digital Invoice Maker'
    ]
  },
  above100_halfYearly: {
    id: 'above100_halfYearly',
    segment: 'above100',
    duration: 'halfYearly',
    name: 'Half-Yearly Plan',
    periodLabel: '6 Months',
    paxLabel: 'Above 100 PAX',
    venueTypesLabel: 'Resorts, Hotels, Banquets & Lawns',
    weddingLeadsIncluded: true,
    monthlyRate: 7999,
    baseTotalPrice: 40673,
    gstAmount: 7321,         // 40673 + 7321 = 47994
    totalWithGst: 47994,
    features: [
      'For Venues Above 100 PAX Capacity',
      'All Event Categories Incl. Wedding Leads',
      'Priority Lead Dispatch Algorithm',
      'High Category & City Search Placement',
      'Official Verified Partner Badge',
      'Lead CRM, Quotation & PDF Invoice Maker'
    ]
  },
  above100_annually: {
    id: 'above100_annually',
    segment: 'above100',
    duration: 'annually',
    name: 'Yearly Plan',
    periodLabel: '12 Months',
    paxLabel: 'Above 100 PAX',
    venueTypesLabel: 'Resorts, Hotels, Banquets & Lawns',
    weddingLeadsIncluded: true,
    monthlyRate: 7999,
    baseTotalPrice: 81346,
    gstAmount: 14642,        // 81346 + 14642 = 95988
    totalWithGst: 95988,
    features: [
      'For Venues Above 100 PAX Capacity',
      'All Event Categories Incl. Wedding Leads',
      'Top-Tier Search Ranking & Featured Spotlight',
      'Dedicated Partner Growth Manager',
      'Citywide Venue & Social Media Promotion',
      '24/7 Priority VIP Phone & Email Support'
    ]
  },
  below100_quarterly: {
    id: 'below100_quarterly',
    segment: 'below100',
    duration: 'quarterly',
    name: 'Quarterly Plan',
    periodLabel: '3 Months',
    paxLabel: 'Below 100 PAX',
    venueTypesLabel: 'Cafes, Restaurants & Lounges',
    weddingLeadsIncluded: false,
    monthlyRate: 4999,
    baseTotalPrice: 12709,
    gstAmount: 2288,         // 12709 + 2288 = 14997
    totalWithGst: 14997,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Birthdays, Corporate, Kitty & Social Parties',
      'Excludes Wedding Category Leads',
      'Direct WhatsApp & Phone Connect',
      'Lead CRM, Quotation & Digital Invoice Maker',
      'Priority Email & Chat Support'
    ]
  },
  below100_halfYearly: {
    id: 'below100_halfYearly',
    segment: 'below100',
    duration: 'halfYearly',
    name: 'Half-Yearly Plan',
    periodLabel: '6 Months',
    paxLabel: 'Below 100 PAX',
    venueTypesLabel: 'Cafes, Restaurants & Lounges',
    weddingLeadsIncluded: false,
    monthlyRate: 4999,
    baseTotalPrice: 25419,
    gstAmount: 4575,         // 25419 + 4575 = 29994
    totalWithGst: 29994,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Birthdays, Corporate, Kitty & Social Parties',
      'Excludes Wedding Category Leads',
      'High Category & City Search Placement',
      'Official Verified Partner Badge',
      'Lead CRM, Quotation & PDF Invoice Maker'
    ]
  },
  below100_annually: {
    id: 'below100_annually',
    segment: 'below100',
    duration: 'annually',
    name: 'Yearly Plan',
    periodLabel: '12 Months',
    paxLabel: 'Below 100 PAX',
    venueTypesLabel: 'Cafes, Restaurants & Lounges',
    weddingLeadsIncluded: false,
    monthlyRate: 4999,
    baseTotalPrice: 50837,
    gstAmount: 9151,         // 50837 + 9151 = 59988
    totalWithGst: 59988,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Birthdays, Corporate, Kitty & Social Parties',
      'Excludes Wedding Category Leads',
      'Top-Tier Search Ranking for <100 PAX',
      'Dedicated Partner Growth Manager',
      '24/7 Priority VIP Phone & Email Support'
    ]
  }
};

function resolvePlanKey(param: string | null): string {
  if (!param) return 'above100_halfYearly';
  if (CHECKOUT_PLANS[param]) return param;
  if (param === 'quarterly') return 'above100_quarterly';
  if (param === 'halfYearly') return 'above100_halfYearly';
  if (param === 'annually' || param === 'yearly') return 'above100_annually';
  return 'above100_halfYearly';
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resolvedInitialKey = resolvePlanKey(
    searchParams.get('plan') ||
      (searchParams.get('planId') && searchParams.get('billingDuration')
        ? `${searchParams.get('planId')}_${searchParams.get('billingDuration')}`
        : searchParams.get('planId'))
  );

  const [selectedPlan, setSelectedPlan] = useState<PlanOption>(
    CHECKOUT_PLANS[resolvedInitialKey]
  );

  const urlDiscountRaw = Number(searchParams.get('discount') || 0);
  const urlDiscountType = searchParams.get('discountType') || 'percent';
  const urlGst = searchParams.get('gst') || '';
  const urlVenueId = searchParams.get('venueId') || '';

  const [user, setUser] = useState<{ $id: string; name?: string; email?: string; phone?: string } | null>(null);
  const [venue, setVenue] = useState<{
    $id: string;
    venueName?: string;
    name?: string;
    city?: string;
    state?: string;
    pincode?: string;
    contactNumber?: string;
    phone?: string;
    gstNumber?: string;
  } | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Calculate dynamic totals considering quotation discount
  const basePrice = selectedPlan.baseTotalPrice;
  const quoteFlatDiscount =
    urlDiscountRaw > 0
      ? urlDiscountType === 'value'
        ? Math.min(selectedPlan.totalWithGst, Math.round(urlDiscountRaw))
        : Math.round((selectedPlan.totalWithGst * urlDiscountRaw) / 100)
      : 0;

  const calculatedGst = selectedPlan.gstAmount;
  const finalTotalWithGst = Math.max(0, selectedPlan.totalWithGst - quoteFlatDiscount);

  // Billing form state
  const [billing, setBilling] = useState({
    businessName: '',
    contactName: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    pincode: '',
    gstNumber: ''
  });

  // Verify authentication on mount
  useEffect(() => {
    const checkAuthAndVenue = async () => {
      setIsCheckingAuth(true);
      try {
        const currentUser = await account.get().catch(() => null);

        if (!currentUser) {
          const fullReturn =
            typeof window !== 'undefined'
              ? `${window.location.pathname}${window.location.search}`
              : `/checkout?plan=${searchParams.get('plan') || 'annually'}`;
          router.push(`/login?redirect=${encodeURIComponent(fullReturn)}`);
          return;
        }

        setUser(currentUser);

        let partnerPrefill: Record<string, string> = {};
        try {
          const rawDetails = searchParams.get('partnerDetails');
          if (rawDetails) {
            partnerPrefill = JSON.parse(decodeURIComponent(rawDetails));
          }
        } catch {}

        // Pre-fill user details (with optional quotation partnerDetails fallback)
        setBilling(prev => ({
          ...prev,
          businessName: prev.businessName || partnerPrefill.name || '',
          contactName: prev.contactName || partnerPrefill.ownerName || currentUser.name || '',
          email: prev.email || partnerPrefill.email || currentUser.email || '',
          phone: prev.phone || partnerPrefill.mobile || currentUser.phone || '',
          city: prev.city || partnerPrefill.city || '',
          gstNumber: prev.gstNumber || partnerPrefill.gstNumber || urlGst || '',
        }));

        // Try to fetch venue document if already created
        try {
          const vRes = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [
            Query.equal('userId', currentUser.$id)
          ]);
          if (vRes.documents.length > 0) {
            const v = vRes.documents[0];
            setVenue(v);
            setBilling(prev => ({
              ...prev,
              businessName: prev.businessName || v.venueName || v.name || '',
              city: prev.city || v.city || '',
              state: prev.state || v.state || '',
              pincode: prev.pincode || v.pincode || '',
              phone: prev.phone || v.contactNumber || v.phone || currentUser.phone || '',
              gstNumber: prev.gstNumber || urlGst || v.gstNumber || ''
            }));
          } else if (urlVenueId && urlVenueId !== 'MANUAL' && urlVenueId !== 'QUICK-QUOTE') {
            try {
              const vDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, urlVenueId);
              if (vDoc) {
                setVenue(vDoc);
                setBilling(prev => ({
                  ...prev,
                  businessName: prev.businessName || vDoc.venueName || vDoc.name || '',
                  city: prev.city || vDoc.city || '',
                  state: prev.state || vDoc.state || '',
                  pincode: prev.pincode || vDoc.pincode || '',
                  phone: prev.phone || vDoc.contactNumber || vDoc.phone || currentUser.phone || '',
                  gstNumber: prev.gstNumber || urlGst || vDoc.gstNumber || ''
                }));
              }
            } catch {}
          }
        } catch (e) {
          console.warn('Could not fetch existing venue profile:', e);
        }
      } catch (err) {
        console.error('Auth error:', err);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuthAndVenue();
  }, [router, searchParams, urlGst, urlVenueId]);

  // Update selected plan if URL param changes
  useEffect(() => {
    const key = resolvePlanKey(
      searchParams.get('plan') ||
        (searchParams.get('planId') && searchParams.get('billingDuration')
          ? `${searchParams.get('planId')}_${searchParams.get('billingDuration')}`
          : searchParams.get('planId'))
    );
    if (CHECKOUT_PLANS[key]) {
      setSelectedPlan(CHECKOUT_PLANS[key]);
    }
  }, [searchParams]);

  const handleInputChange = (field: string, value: string) => {
    setBilling(prev => ({ ...prev, [field]: value }));
    setErrorMessage('');
  };

  const handleProceedPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    // Form validations
    if (!billing.contactName.trim()) {
      setErrorMessage('Please enter your contact / owner name.');
      return;
    }
    if (!billing.email.trim()) {
      setErrorMessage('Please enter your billing email address.');
      return;
    }
    if (!billing.phone.trim() || billing.phone.replace(/\D/g, '').length < 10) {
      setErrorMessage('Please enter a valid 10-digit phone number.');
      return;
    }

    setIsProcessing(true);

    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
      const serverUrl = base.endsWith('/api') ? base : `${base}/api`;

      const totalPaise = Math.round(finalTotalWithGst * 100);

      // Create standard Razorpay Order
      const orderRes = await fetch(`${serverUrl}/payments/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: totalPaise,
          venueId: venue?.$id || null,
          receipt: `rcpt_${Date.now()}`
        })
      });
      const orderOrSub = (await orderRes.json()) as {
        error?: boolean;
        message?: string;
        id?: string;
        key_id?: string;
        amount?: number;
        currency?: string;
      };

      if (orderOrSub.error || !orderOrSub.id) {
        setErrorMessage(orderOrSub.message || 'Failed to initialize payment with Razorpay.');
        setIsProcessing(false);
        return;
      }

      // Clean contact phone for Razorpay (must be 10 digits or empty/undefined)
      const cleanPhone = billing.phone.replace(/\D/g, '').slice(-10);

      const fullPlanName =
        selectedPlan.segment === 'below100'
          ? `Cafe & Restaurant Below 100 PAX (${selectedPlan.name})`
          : `Partner Pro Above 100 PAX (${selectedPlan.name})`;

      // 2. Open Razorpay Checkout modal
      const options: Record<string, unknown> = {
        key: orderOrSub.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_live_Tref0fxZCuBhCF',
        name: 'PartyDial',
        description: fullPlanName,
        order_id: orderOrSub.id,
        amount: Number(orderOrSub.amount),
        currency: orderOrSub.currency || 'INR',
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id?: string;
          razorpay_subscription_id?: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch(`${serverUrl}/payments/verify-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                userId: user?.$id || null,
                venueId: venue?.$id || null,
                venueName: billing.businessName || billing.contactName || 'Partner Venue',
                ownerEmail: billing.email,
                planId: `pro_${selectedPlan.id}`,
                planName: fullPlanName,
                billingDuration: selectedPlan.duration,
                amount: finalTotalWithGst,
                basePrice,
                gstAmount: calculatedGst,
                addons: [],
                discount: quoteFlatDiscount,
                couponUsed: '',
                billingDetails: {
                  name: billing.contactName,
                  businessName: billing.businessName,
                  email: billing.email,
                  mobile: billing.phone,
                  city: billing.city,
                  state: billing.state,
                  pincode: billing.pincode,
                  gstNumber: billing.gstNumber
                }
              })
            });

            const verifyResult = await verifyRes.json();

            if (verifyResult.status === 'success') {
              window.location.href = '/dashboard';
            } else {
              setErrorMessage('Payment verification failed. Please contact PartyDial support.');
            }
          } catch (err) {
            console.error('Verification error:', err);
            setErrorMessage('Payment verification error. Please contact support.');
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: billing.contactName ? billing.contactName.trim() : undefined,
          email: billing.email ? billing.email.trim() : undefined,
          contact: cleanPhone.length === 10 ? cleanPhone : undefined
        },
        theme: {
          color: '#ec4899'
        },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
          }
        }
      };

      const RazorpayConstructor = (
        window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => {
            on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
            open: () => void;
          };
        }
      ).Razorpay;
      if (!RazorpayConstructor) {
        setErrorMessage('Razorpay SDK failed to load. Please refresh the page and try again.');
        setIsProcessing(false);
        return;
      }

      const rzp = new RazorpayConstructor(options);
      rzp.on('payment.failed', function (resp: { error?: { description?: string } }) {
        setErrorMessage(resp?.error?.description || 'Payment was cancelled or failed. Please try again.');
        setIsProcessing(false);
      });
      rzp.open();
    } catch (err) {
      console.error('Order creation error:', err);
      setErrorMessage('Something went wrong initiating the order. Please try again.');
      setIsProcessing(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFBFD]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-pink-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Securing your session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBFD] text-slate-900 selection:bg-pink-500 selection:text-white py-6 sm:py-12 px-3 sm:px-6 lg:px-8 font-pd antialiased">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="max-w-6xl mx-auto">
        {/* Navigation Bar */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link 
            href="/pricing"
            className="inline-flex items-center gap-2 text-xs font-semibold font-pd uppercase tracking-wider text-slate-500 hover:text-slate-800 transition-colors w-fit"
          >
            <ChevronLeft size={16} />
            <span>Back to Pricing</span>
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] sm:text-xs font-semibold font-pd border border-emerald-200 w-fit">
            <ShieldCheck size={14} className="text-emerald-500" />
            <span>256-Bit SSL Encrypted Checkout</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: Billing Details Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-5 sm:p-10 shadow-sm">
            <div className="mb-6 sm:mb-8">
              <span className="text-[10px] font-semibold font-pd uppercase tracking-widest text-pink-600 bg-pink-50 px-3 py-1 rounded-full border border-pink-100">
                Partner Subscription
              </span>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold font-sf text-slate-900 tracking-tight mt-3">
                Complete Your Subscription
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-normal font-pd mt-1">
                Enter your business and billing details to activate your subscription. Tax invoices are shared manually upon request.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3 text-xs font-semibold">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleProceedPayment} className="space-y-5">
              {/* Business Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Venue / Business Name <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="relative">
                  <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={billing.businessName}
                    onChange={e => handleInputChange('businessName', e.target.value)}
                    placeholder="e.g. Royal Palace Banquet & Lawn"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Contact Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Contact Person Name <span className="text-pink-600">*</span>
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={billing.contactName}
                      onChange={e => handleInputChange('contactName', e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Mobile Number <span className="text-pink-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={billing.phone}
                      onChange={e => handleInputChange('phone', e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Billing Email Address <span className="text-pink-600">*</span>
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={billing.email}
                    onChange={e => handleInputChange('email', e.target.value)}
                    placeholder="e.g. contact@royalpalace.com"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* City, State & Pincode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={billing.city}
                    onChange={e => handleInputChange('city', e.target.value)}
                    placeholder="e.g. Delhi"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl px-4 text-sm font-normal text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    value={billing.state}
                    onChange={e => handleInputChange('state', e.target.value)}
                    placeholder="e.g. Delhi NCR"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl px-4 text-sm font-normal text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={billing.pincode}
                    onChange={e => handleInputChange('pincode', e.target.value)}
                    placeholder="e.g. 110001"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl px-4 text-sm font-normal text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* GSTIN (Optional) */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  GSTIN <span className="text-slate-400 font-normal">(Optional for 18% Input Tax Credit)</span>
                </label>
                <div className="relative">
                  <FileText size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={billing.gstNumber}
                    onChange={e => handleInputChange('gstNumber', e.target.value.toUpperCase())}
                    placeholder="e.g. 07AAAAA0000A1Z5"
                    className="w-full h-12 bg-white border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-pink-500 focus:ring-4 focus:ring-pink-500/10 transition-all outline-none placeholder:text-slate-400 uppercase"
                  />
                </div>
              </div>

              {/* Submit Button (Desktop Only — on mobile only the bottom floating button is shown) */}
              <div className="pt-4 hidden lg:block">
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-4 rounded-xl text-sm font-extrabold uppercase tracking-wider text-white shadow-xl bg-gradient-to-r from-red-500 via-pink-600 to-purple-600 hover:opacity-95 shadow-pink-500/25 cursor-pointer flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Opening Razorpay Gateway...</span>
                    </>
                  ) : (
                    <>
                      <Lock size={16} />
                      <span className="truncate">
                        {`Pay ₹${finalTotalWithGst.toLocaleString()} with Razorpay`}
                      </span>
                      <ArrowRight size={16} className="shrink-0" />
                    </>
                  )}
                </button>
                <p className="text-center text-[11px] text-slate-400 mt-3 font-medium">
                  Supports UPI, Credit/Debit Cards, NetBanking, and Wallets via Razorpay.
                </p>
              </div>
            </form>
          </div>

          {/* RIGHT COLUMN: Order Summary Card */}
          <div className="lg:col-span-5 space-y-6 pb-24 lg:pb-0">
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-base font-extrabold text-slate-900">
                  Order Summary
                </h3>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  selectedPlan.segment === 'above100'
                    ? 'text-pink-600 bg-pink-50 border-pink-100'
                    : 'text-blue-600 bg-blue-50 border-blue-100'
                }`}>
                  {selectedPlan.paxLabel}
                </span>
              </div>

              {/* Venue Category Switcher */}
              <div className="mt-5 mb-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Venue Category:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { seg: 'above100' as const, title: 'Above 100 PAX', sub: 'Resorts & Hotels • ₹7,999/mo' },
                    { seg: 'below100' as const, title: 'Below 100 PAX', sub: 'Cafes & Restaurants • ₹4,999/mo' }
                  ]).map(item => {
                    const isSelected = selectedPlan.segment === item.seg;
                    return (
                      <button
                        key={item.seg}
                        type="button"
                        onClick={() => {
                          const nextKey = `${item.seg}_${selectedPlan.duration}`;
                          if (CHECKOUT_PLANS[nextKey]) {
                            setSelectedPlan(CHECKOUT_PLANS[nextKey]);
                          }
                        }}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-pink-50/80 border-pink-500 text-pink-900 font-bold shadow-xs'
                            : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100 font-semibold'
                        }`}
                      >
                        <div className="text-xs">{item.title}</div>
                        <div className="text-[10px] text-slate-500 font-medium mt-0.5">{item.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plan Duration Switcher */}
              <div className="mb-5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Select Billing Cycle:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['quarterly', 'halfYearly', 'annually'] as const).map(dur => {
                    const p = CHECKOUT_PLANS[`${selectedPlan.segment}_${dur}`];
                    const isSelected = selectedPlan.duration === dur;
                    return (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setSelectedPlan(p)}
                        className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-pink-50/80 border-pink-500 text-pink-900 font-extrabold shadow-xs'
                            : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100 font-semibold'
                        }`}
                      >
                        <div className="text-xs">{p.periodLabel}</div>
                        <div className="text-[11px] text-slate-500 font-bold mt-0.5">₹{p.totalWithGst.toLocaleString()}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plan Details Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 mb-5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-slate-900">
                    {selectedPlan.paxLabel} • {selectedPlan.name}
                  </span>
                  <span className="text-xs font-bold text-emerald-700">
                    ₹{selectedPlan.monthlyRate.toLocaleString()}/mo
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-medium">
                  {selectedPlan.venueTypesLabel}
                </div>
                {!selectedPlan.weddingLeadsIncluded && (
                  <div className="mt-2.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 flex items-center gap-1.5">
                    <AlertCircle size={13} className="shrink-0 text-amber-600" />
                    <span>Excludes wedding category leads</span>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 pb-4 border-b border-slate-100 text-xs">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Base Subscription ({selectedPlan.periodLabel})</span>
                  <span className="font-bold text-slate-900">₹{selectedPlan.baseTotalPrice.toLocaleString()}</span>
                </div>

                {quoteFlatDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Quotation Discount</span>
                    <span>-₹{quoteFlatDiscount.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600 font-medium">
                  <span>GST (18% Extra)</span>
                  <span className="font-bold text-slate-900">₹{calculatedGst.toLocaleString()}</span>
                </div>
              </div>

              {/* Total Payable */}
              <div className="pt-4 flex items-baseline justify-between mb-6">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Total Payable
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    One-time payment • Incl. 18% GST
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-950 tracking-tight">
                  ₹{finalTotalWithGst.toLocaleString()}
                </div>
              </div>

              {/* Key Features Included */}
              <div className="pt-4 border-t border-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Included in this plan:
                </p>
                <div className="space-y-2">
                  {selectedPlan.features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                      <div className="w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                        <Check size={10} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Floating Sticky Checkout Bar */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 p-4 shadow-[0_-10px_25px_-5px_rgba(0,0,0,0.1)] pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="max-w-md mx-auto flex items-center gap-3">
            <div className="flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total Payable
              </div>
              <div className="text-lg font-black text-slate-950 leading-tight">
                ₹{finalTotalWithGst.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={handleProceedPayment}
              disabled={isProcessing}
              className="flex-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white shadow-lg bg-gradient-to-r from-red-500 via-pink-600 to-purple-600 hover:opacity-95 shadow-pink-500/25 cursor-pointer flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Lock size={14} />
                  <span className="truncate">
                    Pay with Razorpay
                  </span>
                  <ArrowRight size={14} className="shrink-0" />
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#FAFBFD]">
        <div className="w-10 h-10 border-3 border-pink-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
