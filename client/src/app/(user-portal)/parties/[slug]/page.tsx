'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Script from 'next/script';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  Users,
  Lock,
  CheckCircle2,
  Plus,
  Minus,
  Ticket,
  Share2,
  Heart,
  Tag,
  X,
  Building2,
  UserCheck,
  AlertCircle,
  Timer,
  Pencil,
  Clock,
  Mail,
  Download,
  Loader2,
  CreditCard,
} from 'lucide-react';
import {
  PartyEvent,
  PartyBooking,
  getPartyBySlugOrId,
  fetchSyncedParties,
  savePartyBooking,
  getStoredBookings,
  getWishlistPartyIds,
  toggleWishlistPartyId,
  formatLastBookingLabel,
  isBookingClosed,
  getRemainingCapacity,
  validateBookingSelection,
} from '@/data/parties';
import LayoutImageViewer from '@/shared/components/parties/LayoutImageViewer';
import QrCodeSvg from '@/shared/components/parties/QrCodeSvg';
import AuthGateDialog from '@/shared/components/auth/AuthGateDialog';
import { STOCK_PHOTOS } from '@/data/stockPhotos';
import { account } from '@/lib/appwrite';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function getApiBaseUrl() {
  const base =
    (process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api').replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
}

function ensureRazorpayLoaded(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src*="checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      const checkInterval = setInterval(() => {
        if (window.Razorpay) {
          clearInterval(checkInterval);
          resolve(true);
        }
      }, 100);
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve(Boolean(window.Razorpay));
      }, 6000);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function downloadPdfFromBase64(base64: string, filename: string) {
  const byteChars = atob(base64);
  const byteNums = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNums[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PartyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [party, setParty] = useState<PartyEvent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Selections
  const [tierQuantities, setTierQuantities] = useState<Record<string, number>>({});
  const [selectionError, setSelectionError] = useState('');
  const [rsvpPasscodeInput, setRsvpPasscodeInput] = useState('');
  const [rsvpPasscodeError, setRsvpPasscodeError] = useState('');

  // Auth State (Required to proceed with booking)
  const [currentUser, setCurrentUser] = useState<{
    $id: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthGateOpen, setIsAuthGateOpen] = useState(false);

  // Checkout Native <dialog>
  const checkoutDialogRef = useRef<HTMLDialogElement>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [holdSeconds, setHoldSeconds] = useState(600); // 10:00 ticket hold timer
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [acceptedBookingTerms, setAcceptedBookingTerms] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<PartyBooking | null>(null);
  const [existingBookingForParty, setExistingBookingForParty] = useState<PartyBooking | null>(null);

  const syncAuthSession = async () => {
    try {
      const user = await account.get();
      const isMasterAdmin =
        user?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

      if (user && !isMasterAdmin) {
        setCurrentUser(user);
        setGuestName((prev) => prev || user.name || '');
        setGuestEmail((prev) => prev || user.email || '');
        if (user.phone) {
          setGuestPhone((prev) => prev || user.phone.replace('+91', ''));
        }
        return user;
      }
      setCurrentUser(null);
      return null;
    } catch {
      setCurrentUser(null);
      return null;
    } finally {
      setIsCheckingAuth(false);
    }
  };

  useEffect(() => {
    const load = () => {
      const found = getPartyBySlugOrId(slug);
      setParty(found || null);
      if (found) {
        const w = getWishlistPartyIds();
        setIsWishlisted(w.includes(found.id));
        const allBookings = getStoredBookings();
        const prior = allBookings.find((b) => b.partyId === found.id && b.status === 'confirmed');
        setExistingBookingForParty(prior || null);
        // Clamp any in-progress tier selection to current remaining stock & per-booking cap
        setTierQuantities((prev) => {
          let changed = false;
          const next: Record<string, number> = {};
          for (const tier of found.tiers) {
            const cur = prev[tier.id] || 0;
            const rem = Math.max(0, tier.totalQty - tier.soldQty);
            const cap = Math.min(tier.maxPerBooking, rem);
            const clamped = Math.max(0, Math.min(cap, cur));
            if (clamped !== cur) changed = true;
            if (clamped > 0) next[tier.id] = clamped;
          }
          return changed ? next : prev;
        });
      }
      setIsLoading(false);
    };
    load();
    void fetchSyncedParties().then(() => load());
    syncAuthSession();

    const handleAuthChange = () => {
      syncAuthSession();
    };
    window.addEventListener('auth-change', handleAuthChange);
    window.addEventListener('partydial-parties-updated', load);
    window.addEventListener('partydial-bookings-updated', load);
    window.addEventListener('storage', load);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('auth-change', handleAuthChange);
      window.removeEventListener('partydial-parties-updated', load);
      window.removeEventListener('partydial-bookings-updated', load);
      window.removeEventListener('storage', load);
      window.removeEventListener('focus', load);
    };
  }, [slug]);

  // Countdown timer while checkout modal is open
  useEffect(() => {
    if (!isCheckoutOpen || confirmedBooking) return;
    const interval = setInterval(() => {
      setHoldSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isCheckoutOpen, confirmedBooking]);

  // Fallback light-dismiss for browsers lacking native closedby="any"
  useEffect(() => {
    const dialog = checkoutDialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      setIsCheckoutOpen(false);
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, [party]);

  const clampQuantitiesToParty = (targetParty: PartyEvent) => {
    setTierQuantities((prev) => {
      const next: Record<string, number> = {};
      for (const tier of targetParty.tiers) {
        const cur = prev[tier.id] || 0;
        const rem = Math.max(0, tier.totalQty - tier.soldQty);
        const clamped = Math.max(0, Math.min(tier.maxPerBooking, rem, cur));
        if (clamped > 0) next[tier.id] = clamped;
      }
      return next;
    });
  };

  const updateTierQty = (tierId: string, delta: number, maxAllowed: number) => {
    setSelectionError('');
    setTierQuantities((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, Math.min(maxAllowed, current + delta));
      return { ...prev, [tierId]: next };
    });
  };

  const selectionSummary = useMemo(() => {
    if (!party) return { items: [], totalQty: 0, subtotal: 0 };

    const items: {
      tierId: string;
      tierName: string;
      qty: number;
      unitPrice: number;
    }[] = [];

    for (const tier of party.tiers) {
      const qty = tierQuantities[tier.id] || 0;
      if (qty > 0) {
        items.push({
          tierId: tier.id,
          tierName: tier.name,
          qty,
          unitPrice: tier.price,
        });
      }
    }

    const totalQty = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
    return { items, totalQty, subtotal };
  }, [party, tierQuantities]);

  const pricingBreakdown = useMemo(() => {
    const subtotal = selectionSummary.subtotal;
    const platformFee = 0;
    const discountAmount = 0;
    const gstAmount = subtotal > 0 ? Math.round(subtotal * 0.18) : 0;
    const totalPayable = Math.max(0, subtotal + gstAmount);
    return { subtotal, platformFee, gstAmount, discountAmount, totalPayable };
  }, [selectionSummary.subtotal]);

  const openCheckoutModal = () => {
    setConfirmedBooking(null);
    setPaymentError('');
    setIsProcessingPayment(false);
    setHoldSeconds(600);
    setFormErrors({});
    setAcceptedBookingTerms(false);
    setIsCheckoutOpen(true);
    checkoutDialogRef.current?.showModal();
  };

  const ticketTiersRef = useRef<HTMLElement>(null);
  const [highlightTicketTiers, setHighlightTicketTiers] = useState(false);

  const scrollToTicketSelection = () => {
    const target = ticketTiersRef.current || document.getElementById('ticket-tiers');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightTicketTiers(true);
      window.setTimeout(() => setHighlightTicketTiers(false), 1600);
      const firstFocusable = target.querySelector<HTMLButtonElement>('button:not(:disabled)');
      if (firstFocusable) {
        window.setTimeout(() => firstFocusable.focus({ preventScroll: true }), 450);
      }
    }
  };

  const handleOpenCheckout = async () => {
    if (!party) return;
    if (selectionSummary.totalQty === 0) {
      setSelectionError('Please choose at least one pass below to continue.');
      scrollToTicketSelection();
      return;
    }
    setSelectionError('');

    const stockCheck = validateBookingSelection(party.id, selectionSummary.items);
    if (!stockCheck.ok) {
      if (stockCheck.party) {
        setParty(stockCheck.party);
        clampQuantitiesToParty(stockCheck.party);
      }
      setSelectionError(stockCheck.error || 'Selected passes are no longer available.');
      return;
    }

    if (party.passcode && rsvpPasscodeInput.trim().toUpperCase() !== party.passcode.toUpperCase()) {
      setRsvpPasscodeError('Invalid invite passcode. Please check your invitation and try again.');
      return;
    }
    setRsvpPasscodeError('');

    // Require signed-in user before proceeding to book
    const activeUser = currentUser || (await syncAuthSession());
    if (!activeUser) {
      setIsAuthGateOpen(true);
      return;
    }

    openCheckoutModal();
  };

  const validateCheckoutField = (field: string, value: string) => {
    if (field === 'guestName') {
      return value.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '';
    }
    if (field === 'guestPhone') {
      const digits = value.replace(/\D/g, '');
      return digits.length < 10 ? 'Enter a valid 10-digit mobile number.' : '';
    }
    if (field === 'guestEmail') {
      return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? 'Enter a valid email address.' : '';
    }
    return '';
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!party || isProcessingPayment) return;

    if (holdSeconds <= 0) {
      setPaymentError('Your 10-minute checkout hold expired. Click "Refresh Availability" to continue.');
      return;
    }

    const stockCheck = validateBookingSelection(party.id, selectionSummary.items);
    if (!stockCheck.ok) {
      if (stockCheck.party) {
        setParty(stockCheck.party);
        clampQuantitiesToParty(stockCheck.party);
      }
      setPaymentError(stockCheck.error || 'Ticket availability changed. Please update your selection.');
      return;
    }

    // Enforce login gate
    const activeUser = currentUser || (await syncAuthSession());
    if (!activeUser) {
      checkoutDialogRef.current?.close();
      setIsAuthGateOpen(true);
      return;
    }

    const errors: Record<string, string> = {};
    const nameErr = validateCheckoutField('guestName', guestName);
    const phoneErr = validateCheckoutField('guestPhone', guestPhone);
    const emailErr = validateCheckoutField('guestEmail', guestEmail);
    if (nameErr) errors.guestName = nameErr;
    if (phoneErr) errors.guestPhone = phoneErr;
    if (emailErr) errors.guestEmail = emailErr;
    if (!acceptedBookingTerms) {
      errors.acceptedBookingTerms = 'Please accept the Legal Terms & Conditions before booking.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      const firstId = Object.keys(errors)[0];
      document.getElementById(firstId)?.focus();
      return;
    }

    setPaymentError('');
    setIsProcessingPayment(true);

    const bookingCode = `PD-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now()
      .toString()
      .slice(-4)}`;

    const tickets = selectionSummary.items.flatMap((item, itemIdx) =>
      Array.from({ length: item.qty }).map((_, idx) => ({
        ticketId: `${bookingCode}-T${itemIdx + 1}${idx + 1}`,
        tierName: item.tierName,
        qrPayload: `PARTYDIAL|${bookingCode}|${party.id}|${item.tierId}|${itemIdx + 1}-${idx + 1}`,
        checkedIn: false,
      }))
    );

    const baseBooking: PartyBooking = {
      id: `bk-${Date.now()}`,
      bookingCode,
      partyId: party.id,
      partySlug: party.slug,
      partyTitle: party.title,
      partyDateLabel: party.dateLabel,
      partyTimeLabel: party.timeLabel,
      city: party.city,
      locality: party.locality,
      revealedAddress: party.fullAddress,
      coverImage: party.coverImage,
      hostName: party.hostName,
      hostType: party.hostType,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      guestEmail: guestEmail.trim(),
      items: selectionSummary.items,
      ticketSubtotal: pricingBreakdown.subtotal,
      platformFee: pricingBreakdown.platformFee,
      gstAmount: pricingBreakdown.gstAmount,
      discountAmount: pricingBreakdown.discountAmount,
      totalPaid: pricingBreakdown.totalPayable,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      tickets,
    };

    const serverUrl = getApiBaseUrl();

    const finalizeAndIssue = async (paymentResponse?: {
      razorpay_payment_id: string;
      razorpay_order_id?: string;
      razorpay_signature: string;
    }) => {
      const verifyRes = await fetch(`${serverUrl}/party-bookings/verify-and-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isFreeRsvp: pricingBreakdown.totalPayable === 0,
          ...(paymentResponse || {}),
          booking: baseBooking,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || verifyData.status !== 'success') {
        throw new Error(verifyData.message || 'Ticket issuance verification failed.');
      }

      const issuedBooking: PartyBooking = {
        ...baseBooking,
        tickets: verifyData.tickets || baseBooking.tickets,
        transactionId: verifyData.transactionId,
        receiptNumber: verifyData.receiptNumber,
        emailSent: Boolean(verifyData.emailSent),
        pdfBase64: verifyData.pdfBase64,
      };

      savePartyBooking(issuedBooking);
      const refreshedParty = getPartyBySlugOrId(party.id);
      if (refreshedParty) setParty(refreshedParty);
      setTierQuantities({});
      setSelectionError('');
      setConfirmedBooking(issuedBooking);
      setExistingBookingForParty(issuedBooking);
      setIsProcessingPayment(false);
    };

    try {
      if (pricingBreakdown.totalPayable === 0) {
        await finalizeAndIssue();
        return;
      }

      // Create Razorpay order on server
      const orderRes = await fetch(`${serverUrl}/party-bookings/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInr: pricingBreakdown.totalPayable,
          bookingCode,
          partyId: party.id,
          partyTitle: party.title,
          guestEmail: guestEmail.trim(),
          items: selectionSummary.items,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || orderData.status !== 'success' || !orderData.order?.id) {
        throw new Error(orderData.message || 'Unable to initialize Razorpay payment.');
      }

      const rzpReady = await ensureRazorpayLoaded();
      if (!rzpReady || !window.Razorpay) {
        throw new Error('Razorpay checkout failed to load. Please refresh and try again.');
      }

      const cleanPhone = guestPhone.replace(/\D/g, '').slice(-10);

      // Hide native <dialog> temporarily while Razorpay overlay opens so Razorpay stays interactive on top
      checkoutDialogRef.current?.close();

      const rzp = new window.Razorpay({
        key: orderData.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
        amount: orderData.order.amount,
        currency: orderData.order.currency || 'INR',
        name: 'PartyDial',
        description: `${party.title} (${selectionSummary.totalQty} pass${selectionSummary.totalQty > 1 ? 'es' : ''})`,
        order_id: orderData.order.id,
        prefill: {
          name: guestName.trim(),
          email: guestEmail.trim(),
          contact: cleanPhone,
        },
        theme: { color: '#e11d48' },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id?: string;
          razorpay_signature: string;
        }) => {
          try {
            setIsCheckoutOpen(true);
            checkoutDialogRef.current?.showModal();
            await finalizeAndIssue(response);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Payment verification failed.';
            setPaymentError(msg);
            setIsProcessingPayment(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessingPayment(false);
            setIsCheckoutOpen(true);
            checkoutDialogRef.current?.showModal();
          },
        },
      });

      rzp.open();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment failed. Please try again.';
      setPaymentError(msg);
      setIsProcessingPayment(false);
    }
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F8F9FA] py-16 px-4">
        <div className="max-w-6xl mx-auto animate-pulse space-y-6">
          <div className="h-8 w-40 bg-slate-200 rounded-lg" />
          <div className="h-80 bg-slate-200 rounded-3xl" />
        </div>
      </main>
    );
  }

  if (!party) {
    return (
      <main className="min-h-screen bg-[#F8F9FA] py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#EAEAEA] p-10">
          <h1 className="text-2xl font-bold text-slate-900">Party not found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This party link may have expired or been removed.
          </p>
          <Link
            href="/parties"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#e11d48] text-white text-sm font-semibold"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Browse All Parties
          </Link>
        </div>
      </main>
    );
  }

  const galleryImages = party.gallery.length > 0 ? party.gallery : [party.coverImage];
  const canRevealFullAddress = !party.maskAddressUntilBooked || Boolean(existingBookingForParty);
  const bookingClosed = isBookingClosed(party);
  const totalRemainingCapacity = getRemainingCapacity(party);
  const isAllSoldOut = totalRemainingCapacity === 0;

  return (
    <main className="min-h-screen bg-[#F8F9FA] pb-28 lg:pb-16">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-[#EAEAEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/parties"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#e11d48] transition-colors"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>All Parties</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {party.isUserCreated &&
              currentUser &&
              party.hostUserId &&
              party.hostUserId === currentUser.$id && (
                <Link
                  href={`/host-party?edit=${party.id}`}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-bold text-[#e11d48] hover:bg-rose-100"
                >
                  <Pencil size={14} aria-hidden="true" />
                  <span>Edit Party</span>
                </Link>
              )}
            <button
              type="button"
              onClick={() => {
                const next = toggleWishlistPartyId(party.id);
                setIsWishlisted(next.includes(party.id));
              }}
              aria-pressed={isWishlisted}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#e11d48]/40"
            >
              <Heart
                size={15}
                className={isWishlisted ? 'fill-[#e11d48] text-[#e11d48]' : ''}
                aria-hidden="true"
              />
              <span>{isWishlisted ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#e11d48]/40"
            >
              <Share2 size={15} aria-hidden="true" />
              <span>{shareCopied ? 'Link Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Poster + Thumbnails */}
          <div className="bg-white rounded-3xl border border-[#EAEAEA] overflow-hidden shadow-sm">
            <div className="relative aspect-[16/9] w-full bg-slate-900">
              <Image
                src={galleryImages[activePhotoIndex] || party.coverImage || STOCK_PHOTOS.royalBallroom}
                alt={party.title}
                fill
                priority
                unoptimized={
                  !(galleryImages[activePhotoIndex] || party.coverImage) ||
                  (galleryImages[activePhotoIndex] || party.coverImage).startsWith('data:') ||
                  (galleryImages[activePhotoIndex] || party.coverImage).startsWith('http')
                }
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-slate-900">
                  {party.hostType === 'venue' ? (
                    <Building2 size={13} className="text-[#e11d48]" aria-hidden="true" />
                  ) : (
                    <UserCheck size={13} className="text-violet-600" aria-hidden="true" />
                  )}
                  {party.hostType === 'venue' ? 'Venue Owner Event' : 'User-Hosted Party'}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#e11d48] text-white text-xs font-bold">
                  {party.category}
                </span>
              </div>
            </div>

            {galleryImages.length > 1 && (
              <div className="p-3 flex items-center gap-2.5 overflow-x-auto">
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      activePhotoIndex === idx ? 'border-[#e11d48] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={img}
                      alt=""
                      fill
                      unoptimized={img.startsWith('data:') || img.startsWith('http')}
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Key Info */}
          <section className="bg-white rounded-3xl border border-[#EAEAEA] p-6 sm:p-8 shadow-sm">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight">
              {party.title}
            </h1>
            <p className="mt-2 text-base text-slate-600">{party.tagline}</p>

            {/* Quick Facts Grid */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <Calendar size={20} className="text-[#e11d48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Date &amp; Time</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{party.dateLabel}</p>
                  <p className="text-xs text-slate-600">
                    {party.timeLabel} ({party.durationLabel})
                  </p>
                  {party.lastBookingDate && (
                    <p className="text-xs font-semibold text-[#e11d48] mt-1 inline-flex items-center gap-1">
                      <Clock size={12} aria-hidden="true" />
                      Last booking: {formatLastBookingLabel(party.lastBookingDate)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <MapPin size={20} className="text-[#e11d48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Location</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {party.locality}, {party.city}
                  </p>
                  {canRevealFullAddress ? (
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">
                      {party.fullAddress}
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-1 text-xs text-violet-700 font-medium mt-0.5">
                      <Lock size={11} aria-hidden="true" />
                      Exact address unlocks after booking
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <Users size={20} className="text-[#e11d48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Crowd &amp; Entry</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{party.ageLimit}</p>
                  <p className="text-xs text-slate-600">{party.interestedCount}+ interested / going</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <Tag size={20} className="text-[#e11d48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Dress Code</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{party.dressCode}</p>
                </div>
              </div>
            </div>

            {/* Host Strip */}
            <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-rose-50/70 to-violet-50/70 border border-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white border border-rose-200 flex items-center justify-center font-extrabold text-[#e11d48] shrink-0">
                  {party.hostName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900">{party.hostName}</p>
                    {party.hostVerified && (
                      <ShieldCheck size={15} className="text-emerald-600" aria-label="Verified Host" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{party.hostBio}</p>
                </div>
              </div>
              {party.venueId && (
                <Link
                  href={`/venues/${party.venueId}`}
                  className="text-xs font-bold text-[#e11d48] hover:underline shrink-0"
                >
                  View Venue Profile →
                </Link>
              )}
            </div>

            {/* About & Highlights */}
            <div className="mt-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">About This Party</h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{party.description}</p>

              <div className="flex flex-wrap gap-2 pt-1">
                {party.highlights.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    <CheckCircle2 size={13} className="text-emerald-600" aria-hidden="true" />
                    {h}
                  </span>
                ))}
              </div>
            </div>

            {/* Rules */}
            {party.rules.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900 mb-3">Event Guidelines</h2>
                <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
                  {party.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Venue & Floor Layout Image (when uploaded by host) */}
          {party.layoutImage && (
            <section id="floor-layout">
              <LayoutImageViewer layoutImage={party.layoutImage} partyTitle={party.title} />
            </section>
          )}

          {/* Ticket Tiers Selection */}
          <section
            id="ticket-tiers"
            ref={ticketTiersRef}
            className={`bg-white rounded-3xl border p-6 sm:p-8 shadow-sm space-y-5 scroll-mt-24 transition-all duration-300 ${
              highlightTicketTiers
                ? 'border-[#e11d48] ring-4 ring-rose-500/15'
                : 'border-[#EAEAEA]'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {party.bookingMode === 'rsvp' ? 'Confirm Your RSVP Pass' : 'Select Tickets & Passes'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Instant QR e-ticket delivered right after confirmation
                </p>
              </div>
            </div>

            {party.passcode && (
              <div className="p-4 rounded-2xl bg-violet-50 border border-violet-200 space-y-2">
                <label htmlFor="rsvp-passcode" className="block text-xs font-bold uppercase tracking-wider text-violet-900">
                  Invite Passcode Required
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="rsvp-passcode"
                    type="text"
                    value={rsvpPasscodeInput}
                    onChange={(e) => {
                      setRsvpPasscodeInput(e.target.value);
                      if (rsvpPasscodeError) setRsvpPasscodeError('');
                    }}
                    placeholder="Enter invite passcode"
                    className="flex-1 min-h-[44px] px-4 rounded-xl border border-violet-300 bg-white text-sm font-semibold text-slate-900 uppercase"
                  />
                </div>
                {rsvpPasscodeError && (
                  <p role="alert" className="text-xs font-semibold text-rose-600">
                    {rsvpPasscodeError}
                  </p>
                )}
              </div>
            )}

            {bookingClosed && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-900 flex items-start gap-2.5"
              >
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {party.bookingStatus === 'paused'
                      ? 'Bookings are temporarily paused by the host'
                      : 'Bookings have closed for this party'}
                  </p>
                  {party.lastBookingDate && (
                    <p className="text-xs mt-0.5 font-normal">
                      Last booking date was {formatLastBookingLabel(party.lastBookingDate)}.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {party.tiers.map((tier) => {
                const remaining = Math.max(0, tier.totalQty - tier.soldQty);
                const qty = tierQuantities[tier.id] || 0;
                const maxAllowed = Math.min(tier.maxPerBooking, remaining);
                const isSoldOut = remaining === 0 || bookingClosed;

                return (
                  <div
                    key={tier.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      qty > 0
                        ? 'border-[#e11d48] bg-rose-50/30 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{tier.name}</h3>
                        {remaining === 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                            Sold Out
                          </span>
                        ) : remaining <= 10 ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                            Only {remaining} left
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {remaining} left
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500">{tier.description}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {tier.perks.map((perk) => (
                          <span
                            key={perk}
                            className="px-2.5 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-700"
                          >
                            {perk}
                          </span>
                        ))}
                      </div>
                      {qty > 0 && qty >= maxAllowed && (
                        <p className="text-[11px] font-semibold text-amber-700 pt-0.5">
                          {remaining < tier.maxPerBooking
                            ? `Only ${remaining} pass${remaining === 1 ? '' : 'es'} left in stock`
                            : `Limit of ${tier.maxPerBooking} per booking reached`}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-lg font-extrabold text-slate-900">
                          {tier.price === 0 ? 'FREE' : `₹${tier.price.toLocaleString('en-IN')}`}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Max {tier.maxPerBooking} / booking • {remaining}/{tier.totalQty} left
                        </p>
                      </div>

                      {bookingClosed ? (
                        <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold">
                          Closed
                        </span>
                      ) : isSoldOut ? (
                        <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold">
                          Sold Out
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => updateTierQty(tier.id, 1, maxAllowed)}
                          className="min-h-[44px] px-5 py-2 rounded-xl border-2 border-[#e11d48] text-[#e11d48] hover:bg-[#e11d48] hover:text-white font-bold text-sm transition-colors"
                        >
                          Add
                        </button>
                      ) : (
                        <div className="inline-flex items-center rounded-xl bg-[#e11d48] text-white overflow-hidden shadow-sm">
                          <button
                            type="button"
                            onClick={() => updateTierQty(tier.id, -1, maxAllowed)}
                            aria-label={`Remove one ${tier.name}`}
                            className="w-11 h-11 flex items-center justify-center hover:bg-[#be123c] transition-colors"
                          >
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <span className="w-9 text-center font-bold text-sm" aria-live="polite">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={qty >= maxAllowed}
                            onClick={() => updateTierQty(tier.id, 1, maxAllowed)}
                            aria-label={`Add one more ${tier.name}`}
                            className="w-11 h-11 flex items-center justify-center hover:bg-[#be123c] disabled:opacity-40 transition-colors"
                          >
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sticky Summary Column (Desktop) */}
        <aside className="lg:col-span-4">
          <div className="sticky top-6 bg-white rounded-3xl border border-[#EAEAEA] p-6 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.08)] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Booking Summary</h2>
              <Ticket size={20} className="text-[#e11d48]" aria-hidden="true" />
            </div>

            {existingBookingForParty && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600" aria-hidden="true" />
                  You already booked this party ({existingBookingForParty.bookingCode})
                </p>
                <Link href="/my-tickets" className="inline-block font-bold underline text-emerald-800">
                  View your QR Pass →
                </Link>
              </div>
            )}

            {selectionSummary.totalQty === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/70">
                <p className="text-sm font-semibold text-slate-600">No passes selected yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Pick a ticket tier{party.layoutImage ? ' using the layout above' : ''} to continue
                </p>
              </div>
            ) : (
              <>
                <ul className="space-y-2.5 text-sm">
                  {selectionSummary.items.map((item) => (
                    <li key={item.tierId} className="flex items-center justify-between gap-2">
                      <span className="text-slate-700 font-medium">
                        {item.qty} × {item.tierName}
                      </span>
                      <span className="font-bold text-slate-900 shrink-0">
                        {item.unitPrice === 0
                          ? 'FREE'
                          : `₹${(item.qty * item.unitPrice).toLocaleString('en-IN')}`}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-500">
                  <div className="flex justify-between">
                    <span>Ticket Subtotal</span>
                    <span className="font-semibold text-slate-800">
                      ₹{pricingBreakdown.subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (18% GST)</span>
                    <span>₹{pricingBreakdown.gstAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between text-base font-extrabold text-slate-900">
                    <span>Total Payable</span>
                    <span>
                      {pricingBreakdown.totalPayable === 0
                        ? 'FREE'
                        : `₹${pricingBreakdown.totalPayable.toLocaleString('en-IN')}`}
                    </span>
                  </div>
                </div>
              </>
            )}

            {!isCheckingAuth && !currentUser && !bookingClosed && !isAllSoldOut && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock size={14} className="text-[#e11d48] shrink-0" aria-hidden="true" />
                  <span className="font-medium">Sign in required to book passes</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAuthGateOpen(true)}
                  className="text-xs font-bold text-[#e11d48] hover:underline shrink-0"
                >
                  Sign In
                </button>
              </div>
            )}

            {selectionError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectionError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={bookingClosed || isAllSoldOut}
              onClick={handleOpenCheckout}
              className="w-full min-h-[50px] rounded-2xl bg-[#e11d48] hover:bg-[#be123c] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm shadow-lg shadow-rose-500/25 disabled:shadow-none transition-all active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed"
            >
              {bookingClosed
                ? 'Bookings Closed'
                : isAllSoldOut
                ? 'Sold Out'
                : selectionSummary.totalQty === 0
                ? 'Select Tickets to Book'
                : !currentUser
                ? `Sign In to Book • ${
                    pricingBreakdown.totalPayable === 0
                      ? 'FREE'
                      : `₹${pricingBreakdown.totalPayable.toLocaleString('en-IN')}`
                  }`
                : pricingBreakdown.totalPayable === 0
                ? `Confirm ${selectionSummary.totalQty} RSVP Pass${selectionSummary.totalQty > 1 ? 'es' : ''}`
                : `Proceed to Pay • ₹${pricingBreakdown.totalPayable.toLocaleString('en-IN')}`}
            </button>

            <p className="text-[11px] text-center text-slate-400">
              {party.cancellationPolicy || '100% Buyer Protection • Instant QR Ticket • Verified Escrow'}
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.08)] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500 truncate">
            {bookingClosed
              ? 'Bookings closed'
              : isAllSoldOut
              ? 'All passes sold out'
              : selectionSummary.totalQty > 0
              ? `${selectionSummary.totalQty} pass${selectionSummary.totalQty > 1 ? 'es' : ''} selected`
              : 'Select passes'}
          </p>
          <p className="text-lg font-extrabold text-slate-900">
            {bookingClosed || isAllSoldOut || selectionSummary.totalQty === 0
              ? '—'
              : pricingBreakdown.totalPayable === 0
              ? 'FREE'
              : `₹${pricingBreakdown.totalPayable.toLocaleString('en-IN')}`}
          </p>
        </div>

        <button
          type="button"
          disabled={bookingClosed || isAllSoldOut}
          onClick={handleOpenCheckout}
          className="min-h-[46px] px-6 rounded-xl bg-[#e11d48] hover:bg-[#be123c] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm shrink-0"
        >
          {bookingClosed
            ? 'Closed'
            : isAllSoldOut
            ? 'Sold Out'
            : selectionSummary.totalQty === 0
            ? 'Select Tickets'
            : !currentUser
            ? 'Sign In & Book'
            : 'Proceed'}
        </button>
      </div>

      {/* Native <dialog> Checkout Modal */}
      <dialog
        ref={checkoutDialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby="checkout-dialog-title"
        className="m-auto w-[calc(100%-16px)] sm:w-[calc(100%-32px)] max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs"
      >
        {!confirmedBooking ? (
          <div className="p-6 sm:p-7 space-y-5">
            {/* Dialog Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 id="checkout-dialog-title" className="text-xl font-extrabold text-slate-900">
                  Complete Your Booking
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">{party.title}</p>
              </div>
              <button
                type="button"
                onClick={() => checkoutDialogRef.current?.close()}
                aria-label="Close checkout dialog"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {/* 10-Min Ticket Hold Timer */}
            {holdSeconds > 0 ? (
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Timer size={14} className="text-amber-600" aria-hidden="true" />
                  Tickets held for your checkout
                </span>
                <span className="font-mono font-bold text-sm">{formatTimer(holdSeconds)}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <span>Checkout hold expired. Re-verify pass availability.</span>
                <button
                  type="button"
                  onClick={() => {
                    const check = validateBookingSelection(party.id, selectionSummary.items);
                    if (check.party) {
                      setParty(check.party);
                      clampQuantitiesToParty(check.party);
                    }
                    if (!check.ok) {
                      setPaymentError(check.error || 'Passes are no longer available.');
                      return;
                    }
                    setPaymentError('');
                    setHoldSeconds(600);
                  }}
                  className="px-3 py-1 rounded-lg bg-[#e11d48] text-white font-bold hover:bg-[#be123c]"
                >
                  Refresh Availability
                </button>
              </div>
            )}

            <form onSubmit={handleConfirmBooking} noValidate className="space-y-4">
              {paymentError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{paymentError}</span>
                </div>
              )}

              {Object.values(formErrors).some(Boolean) && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Please fix the highlighted attendee fields below.</span>
                </div>
              )}

              <div>
                <label htmlFor="guestName" className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name <span aria-hidden="true" className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="guestName"
                  name="guestName"
                  type="text"
                  autoFocus
                  required
                  autoComplete="name"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    if (formErrors.guestName) setFormErrors((p) => ({ ...p, guestName: '' }));
                  }}
                  onBlur={(e) => {
                    const err = validateCheckoutField('guestName', e.target.value);
                    if (err) setFormErrors((p) => ({ ...p, guestName: err }));
                  }}
                  aria-invalid={Boolean(formErrors.guestName)}
                  aria-describedby={formErrors.guestName ? 'guestName-err' : undefined}
                  placeholder="Enter your name for the gate list"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#e11d48]"
                />
                {formErrors.guestName && (
                  <p id="guestName-err" className="mt-1 text-xs text-rose-600 font-medium">
                    {formErrors.guestName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="guestPhone" className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile Number <span aria-hidden="true" className="text-[#e11d48]">*</span>
                  </label>
                  <input
                    id="guestPhone"
                    name="guestPhone"
                    type="tel"
                    inputMode="numeric"
                    required
                    autoComplete="tel"
                    value={guestPhone}
                    onChange={(e) => {
                      setGuestPhone(e.target.value);
                      if (formErrors.guestPhone) setFormErrors((p) => ({ ...p, guestPhone: '' }));
                    }}
                    onBlur={(e) => {
                      const err = validateCheckoutField('guestPhone', e.target.value);
                      if (err) setFormErrors((p) => ({ ...p, guestPhone: err }));
                    }}
                    aria-invalid={Boolean(formErrors.guestPhone)}
                    aria-describedby={formErrors.guestPhone ? 'guestPhone-err' : undefined}
                    placeholder="9876543210"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#e11d48]"
                  />
                  {formErrors.guestPhone && (
                    <p id="guestPhone-err" className="mt-1 text-xs text-rose-600 font-medium">
                      {formErrors.guestPhone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="guestEmail" className="block text-xs font-bold text-slate-700 mb-1">
                    Email (for QR Pass) <span aria-hidden="true" className="text-[#e11d48]">*</span>
                  </label>
                  <input
                    id="guestEmail"
                    name="guestEmail"
                    type="email"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={guestEmail}
                    onChange={(e) => {
                      setGuestEmail(e.target.value);
                      if (formErrors.guestEmail) setFormErrors((p) => ({ ...p, guestEmail: '' }));
                    }}
                    onBlur={(e) => {
                      const err = validateCheckoutField('guestEmail', e.target.value);
                      if (err) setFormErrors((p) => ({ ...p, guestEmail: err }));
                    }}
                    aria-invalid={Boolean(formErrors.guestEmail)}
                    aria-describedby={formErrors.guestEmail ? 'guestEmail-err' : undefined}
                    placeholder="you@example.com"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#e11d48]"
                  />
                  {formErrors.guestEmail && (
                    <p id="guestEmail-err" className="mt-1 text-xs text-rose-600 font-medium">
                      {formErrors.guestEmail}
                    </p>
                  )}
                </div>
              </div>

              {/* Final Price Summary */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Passes ({selectionSummary.totalQty})</span>
                  <span className="font-semibold text-slate-900">
                    ₹{pricingBreakdown.subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18% GST)</span>
                  <span>
                    ₹{pricingBreakdown.gstAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-extrabold text-slate-900">
                  <span>Amount to Pay</span>
                  <span>
                    {pricingBreakdown.totalPayable === 0
                      ? 'FREE'
                      : `₹${pricingBreakdown.totalPayable.toLocaleString('en-IN')}`}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    id="acceptedBookingTerms"
                    type="checkbox"
                    checked={acceptedBookingTerms}
                    onChange={(e) => {
                      setAcceptedBookingTerms(e.target.checked);
                      if (e.target.checked) {
                        setFormErrors((prev) => ({ ...prev, acceptedBookingTerms: '' }));
                      }
                    }}
                    className="mt-0.5 w-4 h-4 accent-[#e11d48] rounded shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-snug">
                    I confirm I am 18+ (or attending with a guardian where permitted) and agree to the{' '}
                    <Link href="/terms/party-booking" target="_blank" className="text-[#e11d48] font-semibold underline">
                      Party Booking Terms &amp; Conditions
                    </Link>
                    ,{' '}
                    <Link href="/privacy" target="_blank" className="text-[#e11d48] font-semibold underline">
                      Privacy Policy
                    </Link>
                    , and{' '}
                    <Link href="/refund-policy" target="_blank" className="text-[#e11d48] font-semibold underline">
                      Refund Policy
                    </Link>
                    .
                  </span>
                </label>
                {formErrors.acceptedBookingTerms && (
                  <p className="text-xs font-medium text-rose-600">{formErrors.acceptedBookingTerms}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isProcessingPayment || holdSeconds <= 0}
                className="w-full min-h-[50px] rounded-2xl bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-rose-500/25 transition-all inline-flex items-center justify-center gap-2"
              >
                {isProcessingPayment ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    <span>Processing &amp; Issuing QR Passes...</span>
                  </>
                ) : pricingBreakdown.totalPayable === 0 ? (
                  <span>Confirm Free RSVP &amp; Email Pass</span>
                ) : (
                  <>
                    <CreditCard size={17} aria-hidden="true" />
                    <span>
                      Pay ₹{pricingBreakdown.totalPayable.toLocaleString('en-IN')} via Razorpay
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Booking Confirmed View */
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={34} aria-hidden="true" />
            </div>

            <div>
              <h1 id="checkout-dialog-title" className="text-2xl font-extrabold text-slate-900">
                You&apos;re Going!
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Booking ID <span className="font-mono font-bold text-slate-900">{confirmedBooking.bookingCode}</span> •{' '}
                {confirmedBooking.tickets.length} QR Pass{confirmedBooking.tickets.length > 1 ? 'es' : ''} issued
              </p>
              {confirmedBooking.receiptNumber && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Receipt: <span className="font-mono font-semibold">{confirmedBooking.receiptNumber}</span>
                  {confirmedBooking.transactionId ? ` • Txn: ${confirmedBooking.transactionId}` : ''}
                </p>
              )}
            </div>

            {confirmedBooking.tickets[0] && (
              <div className="inline-flex flex-col items-center p-4 rounded-2xl bg-slate-950 text-white shadow-md">
                <div className="p-2 bg-white rounded-xl">
                  <QrCodeSvg value={confirmedBooking.tickets[0].qrPayload} size={132} />
                </div>
                <p className="text-[11px] font-mono text-slate-300 mt-2">
                  {confirmedBooking.tickets[0].ticketId}
                </p>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-center gap-2">
              <Mail size={15} className="text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                {confirmedBooking.emailSent
                  ? `Genuine QR passes & PDF receipt emailed to ${confirmedBooking.guestEmail}`
                  : `Receipt ready for ${confirmedBooking.guestEmail}`}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-1.5 text-xs">
              <p className="font-bold text-slate-900 text-sm">{confirmedBooking.partyTitle}</p>
              <p className="text-slate-600">
                {confirmedBooking.partyDateLabel} • {confirmedBooking.partyTimeLabel}
              </p>
              <p className="text-emerald-700 font-semibold pt-1">
                Unlocked Venue Address: {confirmedBooking.revealedAddress}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              {confirmedBooking.pdfBase64 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadPdfFromBase64(
                      confirmedBooking.pdfBase64!,
                      `PartyDial_Ticket_${confirmedBooking.bookingCode}.pdf`
                    )
                  }
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  <Download size={16} aria-hidden="true" />
                  Download PDF Receipt &amp; Ticket
                </button>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    checkoutDialogRef.current?.close();
                    router.push('/my-tickets');
                  }}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-sm"
                >
                  Open QR Tickets Wallet
                </button>
                <button
                  type="button"
                  onClick={() => checkoutDialogRef.current?.close()}
                  className="min-h-[48px] px-5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>

      {/* Sign-In / Sign-Up Gate Dialog */}
      <AuthGateDialog
        isOpen={isAuthGateOpen}
        onClose={() => setIsAuthGateOpen(false)}
        onAuthenticated={async () => {
          setIsAuthGateOpen(false);
          const user = await syncAuthSession();
          if (user) {
            openCheckoutModal();
          }
        }}
      />
    </main>
  );
}
