'use client';

import React, { Suspense, useState, useRef, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  UserCheck,
  PartyPopper,
  MapPin,
  Lock,
  Ticket,
  ImageIcon,
  Upload,
  X,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Search,
  Loader2,
  Check,
  Landmark,
} from 'lucide-react';
import {
  HostType,
  BookingMode,
  PartyCategory,
  PartyEvent,
  PartyTicketTier,
  HostPayoutDetails,
  PARTY_CATEGORIES,
  INDIA_STATES_CITIES,
  getPartyBySlugOrId,
  fetchSyncedParties,
  saveHostedPartyAsync,
  compressImageToDataUrl,
} from '@/data/parties';
import { MOCK_VENUES, type Venue } from '@/data/venues';
import { STOCK_PHOTOS } from '@/data/stockPhotos';
import { account } from '@/lib/appwrite';
import MobileOtpAuthForm from '@/shared/components/auth/MobileOtpAuthForm';
import PartyCityAutocomplete from '@/shared/components/parties/PartyCityAutocomplete';

interface ListedVenueOption {
  id: string;
  name: string;
  location: string;
  city: string;
  state?: string;
  type: string;
  capacity: number;
  img: string;
}

function mapMockVenues(): ListedVenueOption[] {
  return MOCK_VENUES.map((v: Venue) => ({
    id: v.id,
    name: v.name,
    location: v.location,
    city: v.city,
    type: v.type,
    capacity: v.capacity,
    img: v.img,
  }));
}

function findStateForCity(targetCity: string): string {
  const lower = targetCity.trim().toLowerCase();
  for (const [st, cities] of Object.entries(INDIA_STATES_CITIES)) {
    if (cities.some((c) => c.toLowerCase() === lower)) {
      return st;
    }
  }
  return Object.keys(INDIA_STATES_CITIES)[0];
}

const STEPS = [
  { id: 1, title: 'Party Vibe & Basics' },
  { id: 2, title: 'Venue & Privacy' },
  { id: 3, title: 'Tickets & Layout' },
  { id: 4, title: 'Preview & Publish' },
];

const LAYOUT_PRESETS = [
  { label: 'Table & Cabana Setup', src: STOCK_PHOTOS.partyHall },
  { label: 'Stage & Concert Layout', src: STOCK_PHOTOS.liveConcert },
];

function HostPartyWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editPartyId = searchParams.get('edit');
  const [editingParty, setEditingParty] = useState<PartyEvent | null>(null);
  const [currentUser, setCurrentUser] = useState<{
    $id: string;
    name?: string;
    email?: string;
    phone?: string;
  } | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);

  // Step 1
  const [hostType, setHostType] = useState<HostType>('user');
  const [hostName, setHostName] = useState('');
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PartyCategory>('House Parties');
  const [dateISO, setDateISO] = useState('2026-12-26');
  const [lastBookingDate, setLastBookingDate] = useState('2026-12-25');
  const [startTime, setStartTime] = useState('7:30 PM');
  const [endTime, setEndTime] = useState('11:30 PM');
  const [ageLimit, setAgeLimit] = useState('21+ Only');
  const [dressCode, setDressCode] = useState('Smart Casual');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [coverImage, setCoverImage] = useState('');

  // Step 2
  const [locationMode, setLocationMode] = useState<'custom' | 'partydial_venue'>('custom');
  const [venueCatalog, setVenueCatalog] = useState<ListedVenueOption[]>(mapMockVenues);
  const [selectedVenueId, setSelectedVenueId] = useState(MOCK_VENUES[0]?.id || '');
  const [venueSearchQuery, setVenueSearchQuery] = useState('');
  const [venueCityFilter, setVenueCityFilter] = useState('All Cities');
  const [isSearchingVenues, setIsSearchingVenues] = useState(false);
  const [hasSearchedVenues, setHasSearchedVenues] = useState(false);
  const [stateName, setStateName] = useState('Delhi');
  const [city, setCity] = useState('New Delhi');
  const [locality, setLocality] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [maskAddressUntilBooked, setMaskAddressUntilBooked] = useState(true);

  // Step 3
  const [bookingMode, setBookingMode] = useState<BookingMode>('tiers');
  const [layoutImage, setLayoutImage] = useState('');
  const [passcode, setPasscode] = useState('');
  const [tiers, setTiers] = useState<PartyTicketTier[]>([
    {
      id: 't-1',
      name: 'Early Bird Entry',
      description: 'Includes entry + welcome drink',
      price: 499,
      totalQty: 40,
      soldQty: 0,
      maxPerBooking: 4,
      perks: ['Instant QR Pass', 'Welcome Drink'],
    },
    {
      id: 't-2',
      name: 'Couple Pass (2 Guests)',
      description: 'Priority entry for two guests',
      price: 899,
      totalQty: 25,
      soldQty: 0,
      maxPerBooking: 2,
      perks: ['2 Entries', 'Priority Check-in'],
    },
  ]);

  // Step 4 (Host Payout, KYC & Terms)
  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountType, setAccountType] = useState<'savings' | 'current'>('savings');
  const [payoutUpi, setPayoutUpi] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [gstin, setGstin] = useState('');
  const [hostContact, setHostContact] = useState('');
  const [cancellationPolicy, setCancellationPolicy] = useState('Full refund up to 24 hrs before event');
  const [byobAllowed, setByobAllowed] = useState(false);
  const [acceptedHostTerms, setAcceptedHostTerms] = useState(false);

  const hasPaidTiers = bookingMode === 'tiers' && tiers.some((t) => t.price > 0);

  const syncAuthSession = useCallback(async () => {
    try {
      const user = await account.get();
      const labels = Array.isArray(user?.labels) ? user.labels : [];
      const isVendor = labels.includes('vendor');
      const isMasterAdmin =
        user?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

      if (user && !isMasterAdmin) {
        setCurrentUser(user);
        if (user.name) setHostName((prev) => prev || user.name);
        if (isVendor) setHostType((prev) => (prev === 'user' && !editPartyId ? 'venue' : prev));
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

  useEffect(() => {
    syncAuthSession();
    const handleAuthChange = () => {
      syncAuthSession();
    };
    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, [syncAuthSession]);

  const handleGoogleLogin = async () => {
    try {
      const { startGoogleOAuth } = await import('@/lib/googleOAuth');
      await startGoogleOAuth(`${window.location.pathname}${window.location.search}`);
    } catch (error) {
      console.error('Google login failed:', error);
    }
  };

  // Load existing party when editing (?edit=<partyId>)
  useEffect(() => {
    if (!editPartyId) return;
    let active = true;
    const applyFound = () => {
      const found = getPartyBySlugOrId(editPartyId);
      if (!found || !active) return false;
      setEditingParty(found);
      setHostType(found.hostType);
      setHostName(found.hostName);
      setTitle(found.title);
      setTagline(found.tagline);
      setDescription(found.description);
      setCategory(found.category);
      setDateISO(found.dateISO);
      setLastBookingDate(found.lastBookingDate || found.dateISO);
      const parts = found.timeLabel.split('–').map((s) => s.trim());
      if (parts[0]) setStartTime(parts[0]);
      if (parts[1]) setEndTime(parts[1]);
      setAgeLimit(found.ageLimit);
      setDressCode(found.dressCode);
      setCoverImage(found.coverImage || '');
      const existingGallery =
        found.gallery && found.gallery.length > 0
          ? found.gallery
          : found.coverImage
          ? [found.coverImage]
          : [];
      setUploadedPhotos(existingGallery);
      if (found.venueId) {
        setLocationMode('partydial_venue');
        setSelectedVenueId(found.venueId);
      } else {
        setLocationMode('custom');
        setStateName(found.state || findStateForCity(found.city));
        setCity(found.city);
        setLocality(found.locality);
        setFullAddress(found.fullAddress);
        setMaskAddressUntilBooked(found.maskAddressUntilBooked);
      }
      setBookingMode(found.bookingMode);
      setLayoutImage(found.layoutImage || '');
      setPasscode(found.passcode || '');
      setTiers(found.tiers);
      setCancellationPolicy(found.cancellationPolicy || 'Full refund up to 24 hrs before event');
      setHostContact(found.hostContact || '');
      setByobAllowed(found.highlights.includes('BYOB Friendly'));
      if (found.payoutDetails) {
        setAccountHolderName(found.payoutDetails.accountHolderName || '');
        setAccountNumber(found.payoutDetails.accountNumber || '');
        setConfirmAccountNumber(found.payoutDetails.accountNumber || '');
        setIfscCode(found.payoutDetails.ifscCode || '');
        setBankName(found.payoutDetails.bankName || '');
        setAccountType(found.payoutDetails.accountType || 'savings');
        setPayoutUpi(found.payoutDetails.upiId || '');
        setPanNumber(found.payoutDetails.panNumber || '');
        setGstin(found.payoutDetails.gstin || '');
      }
      return true;
    };

    const timer = window.setTimeout(() => {
      if (!applyFound()) {
        void fetchSyncedParties().then(() => {
          applyFound();
        });
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [editPartyId]);

  const focusStepHeading = () => {
    requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const validateCurrentStep = (): boolean => {
    setStepError('');
    if (step === 1) {
      if (!hostName.trim()) {
        setStepError('Please enter your name or venue/brand name.');
        return false;
      }
      if (title.trim().length < 5) {
        setStepError('Please give your party a catchy title (at least 5 characters).');
        return false;
      }
      if (!dateISO) {
        setStepError('Please choose a party date.');
        return false;
      }
      if (lastBookingDate && lastBookingDate > dateISO) {
        setStepError('Last booking date cannot be after the party date.');
        return false;
      }
      if (uploadedPhotos.length === 0 || !coverImage.trim()) {
        setStepError('Please upload or add at least 1 party photo before continuing.');
        return false;
      }
    }
    if (step === 2) {
      if (locationMode === 'custom') {
        if (!city.trim() || !locality.trim() || !fullAddress.trim()) {
          setStepError('Please enter your city, locality, and full address.');
          return false;
        }
      } else if (!selectedVenueId) {
        setStepError('Please search and select a PartyDial listed venue.');
        return false;
      }
    }
    if (step === 3) {
      if (tiers.length === 0) {
        setStepError('Add at least one ticket tier or RSVP pass.');
        return false;
      }
      if (tiers.some((t) => !t.name.trim() || t.totalQty < 1)) {
        setStepError('Every ticket tier needs a name and at least 1 spot.');
        return false;
      }
      const underSold = tiers.find((t) => t.soldQty > 0 && t.totalQty < t.soldQty);
      if (underSold) {
        setStepError(
          `Total Qty for "${underSold.name}" cannot be less than ${underSold.soldQty} already booked passes.`
        );
        return false;
      }
      const badMax = tiers.find((t) => t.maxPerBooking < 1 || t.maxPerBooking > Math.min(10, t.totalQty));
      if (badMax) {
        setStepError(
          `Max / User for "${badMax.name}" must be between 1 and ${Math.min(10, badMax.totalQty)}.`
        );
        return false;
      }
    }
    if (step === 4) {
      const cleanAcct = accountNumber.replace(/\D/g, '');
      const cleanConfirmAcct = confirmAccountNumber.replace(/\D/g, '');
      const cleanIfsc = ifscCode.trim().toUpperCase();
      const cleanPan = panNumber.trim().toUpperCase();
      const cleanGstin = gstin.trim().toUpperCase();
      const cleanUpi = payoutUpi.trim();

      if (hasPaidTiers) {
        if (accountHolderName.trim().length < 2) {
          setStepError('Please enter the bank account holder name (must match your KYC).');
          document.getElementById('accountHolderName')?.focus();
          return false;
        }
        if (cleanAcct.length < 9 || cleanAcct.length > 18) {
          setStepError('Please enter a valid bank account number (9 to 18 digits).');
          document.getElementById('accountNumber')?.focus();
          return false;
        }
        if (cleanAcct !== cleanConfirmAcct) {
          setStepError('Account numbers do not match. Please re-enter to confirm.');
          document.getElementById('confirmAccountNumber')?.focus();
          return false;
        }
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
          setStepError('Please enter a valid 11-character IFSC code (e.g. HDFC0001234).');
          document.getElementById('ifscCode')?.focus();
          return false;
        }
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
          setStepError('Please enter a valid 10-character PAN number (e.g. ABCDE1234F) for TDS & KYC.');
          document.getElementById('panNumber')?.focus();
          return false;
        }
      } else {
        if (cleanAcct && (cleanAcct.length < 9 || cleanAcct.length > 18)) {
          setStepError('Bank account number must be 9 to 18 digits.');
          document.getElementById('accountNumber')?.focus();
          return false;
        }
        if (cleanAcct && cleanAcct !== cleanConfirmAcct) {
          setStepError('Account numbers do not match.');
          document.getElementById('confirmAccountNumber')?.focus();
          return false;
        }
        if (cleanIfsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
          setStepError('IFSC code must be 11 characters (e.g. HDFC0001234).');
          document.getElementById('ifscCode')?.focus();
          return false;
        }
        if (cleanPan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
          setStepError('PAN number must be 10 characters (e.g. ABCDE1234F).');
          document.getElementById('panNumber')?.focus();
          return false;
        }
      }

      if (cleanUpi && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(cleanUpi)) {
        setStepError('Please enter a valid UPI ID (e.g. name@okaxis).');
        document.getElementById('payoutUpi')?.focus();
        return false;
      }

      if (cleanGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(cleanGstin)) {
        setStepError('Please enter a valid 15-character GSTIN.');
        document.getElementById('gstin')?.focus();
        return false;
      }

      if (!acceptedHostTerms) {
        setStepError('Please accept the Legal Terms & Conditions before publishing your party.');
        document.getElementById('acceptedHostTerms')?.focus();
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(4, s + 1));
    focusStepHeading();
  };

  const handleBack = () => {
    setStepError('');
    setStep((s) => Math.max(1, s - 1));
    focusStepHeading();
  };

  const addTier = () => {
    setTiers((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        name: bookingMode === 'rsvp' ? 'Guest RSVP Pass' : 'VIP Pass',
        description: bookingMode === 'rsvp' ? 'Free guest list confirmation' : 'Access with priority perks',
        price: bookingMode === 'rsvp' ? 0 : 1299,
        totalQty: 30,
        soldQty: 0,
        maxPerBooking: 4,
        perks: ['QR Door Pass'],
      },
    ]);
  };

  const updateTier = (id: string, patch: Partial<PartyTicketTier>) => {
    setTiers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const merged = { ...t, ...patch };
        const minQty = Math.max(1, t.soldQty || 0);
        const clampedTotal = Math.max(minQty, Math.floor(Number(merged.totalQty) || minQty));
        const maxUserCap = Math.min(10, clampedTotal);
        const clampedMax = Math.max(1, Math.min(maxUserCap, Math.floor(Number(merged.maxPerBooking) || 1)));
        const clampedPrice = bookingMode === 'rsvp' ? 0 : Math.max(0, Number(merged.price) || 0);
        return {
          ...merged,
          price: clampedPrice,
          totalQty: clampedTotal,
          maxPerBooking: clampedMax,
        };
      })
    );
  };

  const removeTier = (id: string) => {
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  const formatDateLabel = (iso: string) => {
    try {
      const d = new Date(`${iso}T00:00:00`);
      return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch {
      return iso;
    }
  };

  const selectedVenue = venueCatalog.find((v) => v.id === selectedVenueId) || null;

  const handleSearchVenues = async () => {
    setIsSearchingVenues(true);
    setHasSearchedVenues(true);
    try {
      const base =
        process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const serverUrl = base.endsWith('/api') ? base : `${base}/api`;
      const res = await fetch(`${serverUrl}/venues?verified=true`);
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.data)) {
        const liveList: ListedVenueOption[] = json.data.map((doc: Record<string, unknown>) => {
          let img: string = STOCK_PHOTOS.royalBallroom;
          try {
            const rawPhotos =
              typeof doc.photos === 'string' ? JSON.parse(doc.photos) : doc.photos;
            if (Array.isArray(rawPhotos) && rawPhotos.length > 0) {
              const first = rawPhotos[0] as { id?: string; $id?: string } | string;
              const fileId = typeof first === 'string' ? first : first?.id || first?.$id;
              if (fileId) {
                img = `${serverUrl}/venues/proxy/image/venues_photos/${fileId}`;
              }
            }
          } catch {
            // fallback to default image
          }
          return {
            id: String(doc.$id || ''),
            name: String(doc.venueName || doc.name || 'Listed Venue'),
            location: String(doc.address || doc.landmark || doc.city || ''),
            city: String(doc.city || ''),
            state: String(doc.state || ''),
            type: String(doc.venueType || 'Venue'),
            capacity: Number(doc.capacity || 100),
            img,
          };
        });
        const mockFallback = mapMockVenues();
        const liveIds = new Set(liveList.map((v) => v.id));
        setVenueCatalog([...liveList, ...mockFallback.filter((m) => !liveIds.has(m.id))]);
      }
    } catch {
      setVenueCatalog(mapMockVenues());
    } finally {
      setIsSearchingVenues(false);
    }
  };

  const filteredVenueResults = venueCatalog.filter((v) => {
    if (venueCityFilter !== 'All Cities' && !v.city.toLowerCase().includes(venueCityFilter.toLowerCase())) {
      return false;
    }
    if (venueSearchQuery.trim()) {
      const q = venueSearchQuery.toLowerCase();
      const hay = `${v.name} ${v.location} ${v.city} ${v.state || ''} ${v.type}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || isPublishing) return;
    if (!validateCurrentStep()) return;

    const finalState =
      locationMode === 'partydial_venue' && selectedVenue
        ? selectedVenue.state || findStateForCity(selectedVenue.city)
        : stateName;
    const finalCity = locationMode === 'partydial_venue' && selectedVenue ? selectedVenue.city : city;
    const finalLocality =
      locationMode === 'partydial_venue' && selectedVenue ? selectedVenue.location : locality.trim();
    const finalAddress =
      locationMode === 'partydial_venue' && selectedVenue
        ? `${selectedVenue.name}, ${selectedVenue.location}, ${selectedVenue.city}`
        : fullAddress.trim();

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const slug = editingParty?.slug || `${slugBase}-${Date.now().toString().slice(-4)}`;

    const newParty: PartyEvent = {
      id: editingParty?.id || `pty-${Date.now()}`,
      slug,
      title: title.trim(),
      tagline: tagline.trim() || `${category} in ${finalLocality}, ${finalCity}`,
      description:
        description.trim() ||
        `Join ${hostName.trim()} for ${title.trim()} in ${finalLocality}, ${finalCity}. Instant QR passes and verified check-in powered by PartyDial.`,
      category,
      hostType,
      hostName: hostName.trim(),
      hostVerified: hostType === 'venue',
      hostBio:
        hostType === 'venue'
          ? 'Venue Owner • Listed on PartyDial'
          : 'Community Host • Hosted via PartyDial',
      venueId: locationMode === 'partydial_venue' ? selectedVenue?.id : undefined,
      venueName: locationMode === 'partydial_venue' ? selectedVenue?.name : undefined,
      state: finalState,
      city: finalCity,
      locality: finalLocality,
      fullAddress: finalAddress,
      maskAddressUntilBooked: locationMode === 'custom' ? maskAddressUntilBooked : false,
      dateISO,
      dateLabel: formatDateLabel(dateISO),
      timeLabel: `${startTime} – ${endTime}`,
      lastBookingDate: lastBookingDate || dateISO,
      durationLabel: '4+ Hours',
      ageLimit,
      dressCode,
      cancellationPolicy,
      hostContact: hostContact.trim() || undefined,
      bookingStatus: editingParty?.bookingStatus || 'live',
      highlights: [
        byobAllowed ? 'BYOB Friendly' : 'Curated Vibe',
        'Instant QR Pass',
        locationMode === 'custom' && maskAddressUntilBooked ? 'Address Unlocks on Booking' : 'Verified Location',
      ],
      rules: [
        'Carry your QR ticket pass from My Tickets for gate check-in.',
        `Cancellation Policy: ${cancellationPolicy}`,
        ...(byobAllowed ? ['BYOB friendly — please celebrate responsibly.'] : []),
      ],
      coverImage:
        coverImage || uploadedPhotos[0] || (locationMode === 'partydial_venue' && selectedVenue ? selectedVenue.img : ''),
      gallery: Array.from(
        new Set([
          coverImage || uploadedPhotos[0],
          ...uploadedPhotos,
          ...(locationMode === 'partydial_venue' && selectedVenue ? [selectedVenue.img] : []),
        ].filter(Boolean))
      ),
      layoutImage: layoutImage.trim() || undefined,
      bookingMode,
      isPrivate: false,
      passcode: bookingMode === 'rsvp' && passcode.trim() ? passcode.trim().toUpperCase() : undefined,
      tiers,
      interestedCount: editingParty?.interestedCount || 1,
      featured: true,
      isUserCreated: true,
      hostUserId: editingParty?.hostUserId || currentUser.$id,
      payoutDetails:
        accountHolderName.trim() || accountNumber.trim() || panNumber.trim() || payoutUpi.trim()
          ? ({
              accountHolderName: accountHolderName.trim(),
              accountNumber: accountNumber.replace(/\D/g, ''),
              ifscCode: ifscCode.trim().toUpperCase(),
              bankName: bankName.trim() || undefined,
              accountType,
              upiId: payoutUpi.trim() || undefined,
              panNumber: panNumber.trim().toUpperCase(),
              gstin: gstin.trim().toUpperCase() || undefined,
            } satisfies HostPayoutDetails)
          : undefined,
    };

    setIsPublishing(true);
    try {
      const result = await saveHostedPartyAsync(newParty);
      if (!result.ok) {
        setStepError(result.error || 'Could not save your party to the server. Please try again.');
        return;
      }
      router.push(`/parties/${newParty.slug}`);
    } finally {
      setIsPublishing(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <main className="min-h-screen bg-[#F8F9FA] py-16 px-4 flex items-center justify-center">
        <div className="bg-white rounded-3xl border border-[#EAEAEA] p-8 shadow-sm text-center space-y-3 max-w-sm w-full">
          <Loader2 size={28} className="animate-spin text-[#e11d48] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">Checking your host account...</p>
        </div>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <main className="min-h-screen bg-[#F8F9FA] py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-lg mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/parties"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#e11d48]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Parties
            </Link>
            <span className="text-xs font-bold uppercase tracking-widest text-[#e11d48]">
              Host Sign-In Required
            </span>
          </div>

          <div className="bg-white rounded-3xl border border-[#EAEAEA] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-[#e11d48] flex items-center justify-center mx-auto">
                <Lock size={22} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Sign in first to host or manage parties
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Log in with your mobile number, Google, or email to publish a party and manage your guest list, passes, and check-ins.
              </p>
            </div>

            <MobileOtpAuthForm
              onSuccess={() => {
                syncAuthSession();
              }}
              onGoogleLogin={handleGoogleLogin}
            />
          </div>
        </div>
      </main>
    );
  }

  if (editingParty && editingParty.hostUserId !== currentUser.$id) {
    return (
      <main className="min-h-screen bg-[#F8F9FA] py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-[#EAEAEA] p-8 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#e11d48] flex items-center justify-center mx-auto">
            <Lock size={22} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Host Access Required</h1>
          <p className="text-sm text-slate-500">
            This party was created under another host account. Sign in with the host account or create a new party of your own.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/my-tickets"
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center"
            >
              My Tickets &amp; Hosted
            </Link>
            <Link
              href="/host-party"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#e11d48] text-white text-sm font-bold hover:bg-[#be123c] inline-flex items-center"
            >
              Host a New Party
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F9FA] py-4 sm:py-10 px-3.5 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/parties"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#e11d48]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Parties</span>
          </Link>
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#e11d48]">
            Host Party Studio
          </span>
        </div>

        {/* Intro + Stepper */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#EAEAEA] p-4 sm:p-7 shadow-xs">
          <h1 className="text-lg sm:text-2xl lg:text-3xl font-extrabold text-slate-900 leading-snug">
            {editingParty ? `Edit Party: ${editingParty.title}` : 'Host Any Party & Sell Passes'}
          </h1>
          <p className="hidden sm:block mt-1.5 text-sm text-slate-500">
            {editingParty
              ? 'Update your party details, last booking cutoff date, photos, or ticket tiers below.'
              : "Whether you own a club/banquet or you're throwing a house party, rooftop mixer, or birthday bash—launch your ticketed event & RSVP booking page in minutes."}
          </p>

          {/* Compact Mobile Stepper */}
          <nav aria-label="Host party steps" className="mt-3 sm:mt-5">
            <div className="sm:hidden space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#e11d48]">
                    Step {step} of {STEPS.length}
                  </span>
                  <p className="text-sm font-bold text-slate-900 leading-tight">
                    {STEPS.find((s) => s.id === step)?.title}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {STEPS.map((s) => {
                    const isActive = step === s.id;
                    const isDone = step > s.id;
                    return (
                      <span
                        key={s.id}
                        aria-current={isActive ? 'step' : undefined}
                        className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center border transition-colors ${
                          isActive
                            ? 'bg-[#e11d48] text-white border-[#e11d48]'
                            : isDone
                            ? 'bg-emerald-500 text-white border-emerald-500'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {isDone ? '✓' : s.id}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#e11d48] rounded-full transition-all duration-300"
                  style={{ width: `${(step / STEPS.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Desktop 4-Step Cards */}
            <ol className="hidden sm:grid sm:grid-cols-4 gap-2.5">
              {STEPS.map((s) => {
                const isActive = step === s.id;
                const isDone = step > s.id;
                return (
                  <li
                    key={s.id}
                    aria-current={isActive ? 'step' : undefined}
                    className={`p-3 rounded-2xl border text-xs transition-all ${
                      isActive
                        ? 'border-[#e11d48] bg-rose-50/70 text-[#e11d48]'
                        : isDone
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <p className="font-extrabold uppercase tracking-wider text-[10px]">
                      Step 0{s.id} {isDone ? '✓' : ''}
                    </p>
                    <p className="font-bold mt-0.5 text-slate-900">{s.title}</p>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* Form Card */}
        <form onSubmit={handlePublish} className="bg-white rounded-2xl sm:rounded-3xl border border-[#EAEAEA] p-4 sm:p-8 shadow-xs space-y-5 sm:space-y-6">
          {stepError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-semibold text-rose-700 flex items-center gap-2"
            >
              <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
              <span>{stepError}</span>
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold text-slate-900 focus:outline-none"
              >
                1. Who is hosting &amp; what&apos;s the vibe?
              </h2>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  I am hosting as a
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`cursor-pointer p-4 rounded-2xl border-2 flex items-start gap-3 transition-all ${
                      hostType === 'user'
                        ? 'border-[#e11d48] bg-rose-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hostType"
                      value="user"
                      checked={hostType === 'user'}
                      onChange={() => setHostType('user')}
                      className="mt-1 accent-[#e11d48]"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <UserCheck size={15} className="text-violet-600" aria-hidden="true" />
                        Individual / Community Host
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        House party, birthday, rooftop social, college fest, or meetup
                      </p>
                    </div>
                  </label>

                  <label
                    className={`cursor-pointer p-4 rounded-2xl border-2 flex items-start gap-3 transition-all ${
                      hostType === 'venue'
                        ? 'border-[#e11d48] bg-rose-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hostType"
                      value="venue"
                      checked={hostType === 'venue'}
                      onChange={() => setHostType('venue')}
                      className="mt-1 accent-[#e11d48]"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Building2 size={15} className="text-[#e11d48]" aria-hidden="true" />
                        Venue Owner / Organizer
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Club night, poolside bash, banquet gala, or ticketed live show
                      </p>
                    </div>
                  </label>
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="hostName" className="block text-xs font-bold text-slate-700 mb-1">
                    {hostType === 'venue' ? 'Venue / Brand Name' : 'Your Name / Crew Name'} *
                  </label>
                  <input
                    id="hostName"
                    type="text"
                    required
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    placeholder={hostType === 'venue' ? 'e.g. Luna Rooftop Lounge' : 'e.g. Kabir & Friends'}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="partyCategory" className="block text-xs font-bold text-slate-700 mb-1">
                    Party Category *
                  </label>
                  <select
                    id="partyCategory"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PartyCategory)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {PARTY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="partyTitle" className="block text-xs font-bold text-slate-700 mb-1">
                  Party Title *
                </label>
                <input
                  id="partyTitle"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sunset Rooftop BYOB & Indie Acoustic Night"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="partyTagline" className="block text-xs font-bold text-slate-700 mb-1">
                  Short Catchy Tagline
                </label>
                <input
                  id="partyTagline"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Wood-fired pizzas, live DJ & curated 40-guest terrace vibe"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label htmlFor="partyDesc" className="block text-xs font-bold text-slate-700 mb-1">
                  What can guests expect?
                </label>
                <textarea
                  id="partyDesc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share music genre, food/drinks included, vibe, and special highlights..."
                  className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="partyDate" className="block text-xs font-bold text-slate-700 mb-1">
                    Party Date *
                  </label>
                  <input
                    id="partyDate"
                    type="date"
                    required
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="lastBookingDate" className="block text-xs font-bold text-slate-700 mb-1">
                    Last Booking Date
                  </label>
                  <input
                    id="lastBookingDate"
                    type="date"
                    max={dateISO}
                    value={lastBookingDate}
                    onChange={(e) => setLastBookingDate(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="startTime" className="block text-xs font-bold text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    id="startTime"
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="7:30 PM"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="endTime" className="block text-xs font-bold text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    id="endTime"
                    type="text"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="11:30 PM"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ageLimit" className="block text-xs font-bold text-slate-700 mb-1">
                    Age &amp; Crowd Policy
                  </label>
                  <select
                    id="ageLimit"
                    value={ageLimit}
                    onChange={(e) => setAgeLimit(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="21+ Only">21+ Only</option>
                    <option value="18+ Only">18+ Only</option>
                    <option value="All Ages / Family Friendly">All Ages / Family Friendly</option>
                    <option value="Invite Only">Invite Only</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="dressCode" className="block text-xs font-bold text-slate-700 mb-1">
                    Dress Code
                  </label>
                  <input
                    id="dressCode"
                    type="text"
                    value={dressCode}
                    onChange={(e) => setDressCode(e.target.value)}
                    placeholder="e.g. Smart Casual / Neon"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Compulsory Party Photos Upload */}
              <div className="space-y-4">
                <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3.5">
                  <div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Upload size={16} className="text-[#e11d48]" aria-hidden="true" />
                      Add Your Party Photos <span className="text-[#e11d48]">*</span>
                      <span className="ml-1 text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                        Required (min 1)
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload at least one photo of your venue, past parties, or event flyer from your device (the first photo becomes your cover poster).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="partyPhotosUpload"
                        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#e11d48] text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Upload size={15} className="text-[#e11d48]" aria-hidden="true" />
                        <span>Upload Photos from Device</span>
                      </label>
                      <input
                        id="partyPhotosUpload"
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length === 0) return;
                          setStepError('');
                          try {
                            const compressed = await Promise.all(
                              files.map((file) => compressImageToDataUrl(file))
                            );
                            setUploadedPhotos((prev) => {
                              const next = [...prev, ...compressed];
                              if (prev.length === 0 && compressed[0]) {
                                setCoverImage(compressed[0]);
                              }
                              return next;
                            });
                          } catch {
                            setStepError('Could not process selected photo(s). Please try a smaller image.');
                          } finally {
                            e.target.value = '';
                          }
                        }}
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <label htmlFor="customPhotoUrl" className="sr-only">
                        Or paste a photo URL
                      </label>
                      <input
                        id="customPhotoUrl"
                        type="url"
                        value={photoUrlInput}
                        onChange={(e) => setPhotoUrlInput(e.target.value)}
                        placeholder="Or paste photo URL (https://...)"
                        className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = photoUrlInput.trim();
                          if (!trimmed) return;
                          setStepError('');
                          setUploadedPhotos((prev) => {
                            const next = [...prev, trimmed];
                            if (prev.length === 0) setCoverImage(trimmed);
                            return next;
                          });
                          setPhotoUrlInput('');
                        }}
                        className="min-h-[46px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0"
                      >
                        Add Photo
                      </button>
                    </div>
                  </div>

                  {uploadedPhotos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {uploadedPhotos.map((src, idx) => {
                        const isCover = coverImage === src;
                        return (
                          <div
                            key={`${idx}-${src.slice(0, 24)}`}
                            className={`relative rounded-xl overflow-hidden border-2 bg-white ${
                              isCover ? 'border-[#e11d48] ring-2 ring-rose-200' : 'border-slate-200'
                            }`}
                          >
                            <div className="relative h-24 w-full bg-slate-900">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={src} alt={`Uploaded party photo ${idx + 1}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                aria-label={`Remove uploaded photo ${idx + 1}`}
                                onClick={() => {
                                  const remaining = uploadedPhotos.filter((_, i) => i !== idx);
                                  setUploadedPhotos(remaining);
                                  if (isCover) {
                                    setCoverImage(remaining[0] || '');
                                  }
                                }}
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-[#e11d48]"
                              >
                                <X size={12} aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCoverImage(src)}
                              className={`w-full py-1.5 px-2 text-[11px] font-bold text-center transition-colors ${
                                isCover ? 'bg-[#e11d48] text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {isCover ? 'Cover Photo' : 'Set as Cover'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold text-slate-900 focus:outline-none"
              >
                2. Where is the party happening?
              </h2>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Select Venue Source
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`cursor-pointer p-4 rounded-2xl border-2 flex items-start gap-3 ${
                      locationMode === 'custom'
                        ? 'border-[#e11d48] bg-rose-50/40'
                        : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="locationMode"
                      value="custom"
                      checked={locationMode === 'custom'}
                      onChange={() => setLocationMode('custom')}
                      className="mt-1 accent-[#e11d48]"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">My Own Place / Custom Address</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Apartment, penthouse, farmhouse, studio, or private lawn
                      </p>
                    </div>
                  </label>

                  <label
                    className={`cursor-pointer p-4 rounded-2xl border-2 flex items-start gap-3 ${
                      locationMode === 'partydial_venue'
                        ? 'border-[#e11d48] bg-rose-50/40'
                        : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="locationMode"
                      value="partydial_venue"
                      checked={locationMode === 'partydial_venue'}
                      onChange={() => setLocationMode('partydial_venue')}
                      className="mt-1 accent-[#e11d48]"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">A PartyDial Listed Venue</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Link your event to a verified hotel, banquet, or rooftop lounge
                      </p>
                    </div>
                  </label>
                </div>
              </fieldset>

              {locationMode === 'partydial_venue' ? (
                <div className="space-y-4">
                  {/* Search Venues Filter + Button */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Search &amp; Select a PartyDial Listed Venue
                    </p>

                    <div>
                      <label htmlFor="venueCityFilter" className="block text-[11px] font-bold text-slate-600 mb-1">
                        Search City
                      </label>
                      <PartyCityAutocomplete
                        id="venueCityFilter"
                        value={venueCityFilter === 'All Cities' ? '' : venueCityFilter}
                        allowAllCities
                        placeholder="Type city to filter venues (e.g. Delhi, Mumbai)..."
                        inputClassName="min-h-[44px] bg-white border-slate-300"
                        onSelectCity={(chosenCity) => setVenueCityFilter(chosenCity || 'All Cities')}
                        onClear={() => setVenueCityFilter('All Cities')}
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <label htmlFor="venueSearchInput" className="sr-only">
                          Search venue by name or locality
                        </label>
                        <Search
                          size={16}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="venueSearchInput"
                          type="search"
                          value={venueSearchQuery}
                          onChange={(e) => setVenueSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSearchVenues();
                            }
                          }}
                          placeholder="Search venue name, area, banquet, club..."
                          className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSearchVenues}
                        disabled={isSearchingVenues}
                        className="min-h-[46px] px-5 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 shadow-sm"
                      >
                        {isSearchingVenues ? (
                          <>
                            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                            <span>Searching...</span>
                          </>
                        ) : (
                          <>
                            <Search size={15} aria-hidden="true" />
                            <span>Search Venues</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Selected Venue Card */}
                  {selectedVenue && (
                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-4">
                      <div className="relative w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-900">
                        <Image
                          src={selectedVenue.img}
                          alt={selectedVenue.name}
                          fill
                          unoptimized={selectedVenue.img.startsWith('http')}
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          Selected Venue
                        </p>
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {selectedVenue.name}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {selectedVenue.location}, {selectedVenue.city} • {selectedVenue.type} • Cap: {selectedVenue.capacity}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Search Results List */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-500">
                      {hasSearchedVenues
                        ? `Found ${filteredVenueResults.length} matching venue${filteredVenueResults.length === 1 ? '' : 's'}`
                        : `Featured PartyDial Venues (${filteredVenueResults.length}) — click Search Venues to load all live venues`}
                    </p>

                    {filteredVenueResults.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                        No venues matched your filters. Try another city or click Search Venues.
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                        {filteredVenueResults.map((v) => {
                          const isSelected = selectedVenueId === v.id;
                          return (
                            <div
                              key={v.id}
                              className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                                isSelected
                                  ? 'border-[#e11d48] bg-rose-50/40'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="relative w-14 h-12 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                                  <Image
                                    src={v.img}
                                    alt={v.name}
                                    fill
                                    unoptimized={v.img.startsWith('http')}
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-900 truncate">{v.name}</p>
                                  <p className="text-xs text-slate-500 truncate">
                                    {v.location}, {v.city} • Cap: {v.capacity}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedVenueId(v.id)}
                                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-[#e11d48] text-white'
                                    : 'bg-slate-900 hover:bg-[#e11d48] text-white'
                                }`}
                              >
                                {isSelected ? (
                                  <>
                                    <Check size={13} aria-hidden="true" />
                                    Selected
                                  </>
                                ) : (
                                  'Select'
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="partyCity" className="block text-xs font-bold text-slate-700 mb-1">
                        City *
                      </label>
                      <PartyCityAutocomplete
                        id="partyCity"
                        value={city}
                        required
                        placeholder="Type your city (e.g. Delhi, Haldwani, Mumbai)..."
                        inputClassName="min-h-[46px] bg-white border-slate-300"
                        onSelectCity={(chosenCity, chosenState) => {
                          setCity(chosenCity);
                          setStateName(chosenState || findStateForCity(chosenCity));
                        }}
                        onClear={() => {
                          setCity('');
                          setStateName('');
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="partyLocality" className="block text-xs font-bold text-slate-700 mb-1">
                        Locality / Neighborhood *
                      </label>
                      <input
                        id="partyLocality"
                        type="text"
                        required
                        value={locality}
                        onChange={(e) => setLocality(e.target.value)}
                        placeholder="e.g. Bandra West, Hauz Khas, Indiranagar"
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="partyAddress" className="block text-xs font-bold text-slate-700 mb-1">
                      Full Exact Address *
                    </label>
                    <textarea
                      id="partyAddress"
                      rows={2}
                      required
                      autoComplete="street-address"
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      placeholder="Flat / House No., Building, Landmark, Pincode"
                      className="w-full p-3.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-2xl bg-violet-50 border border-violet-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={maskAddressUntilBooked}
                      onChange={(e) => setMaskAddressUntilBooked(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#e11d48]"
                    />
                    <div>
                      <p className="text-sm font-bold text-violet-950 flex items-center gap-1.5">
                        <Lock size={14} className="text-violet-700" aria-hidden="true" />
                        Hide exact address until ticket is confirmed (Recommended for house parties)
                      </p>
                      <p className="text-xs text-violet-800 mt-0.5">
                        Guests publicly see only &ldquo;{locality || 'your locality'}, {city}&rdquo;. Full door address unlocks on their QR pass after booking.
                      </p>
                    </div>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold text-slate-900 focus:outline-none"
              >
                3. Choose Booking Style &amp; Ticket Passes
              </h2>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Booking Experience
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      mode: 'tiers' as BookingMode,
                      label: 'Ticket & Table Passes',
                      desc: 'Early Bird, Stag, Couple, VIP Booths, or Cabanas',
                      icon: <Ticket size={18} className="text-[#e11d48]" aria-hidden="true" />,
                    },
                    {
                      mode: 'rsvp' as BookingMode,
                      label: 'Invite / Free RSVP',
                      desc: 'Optional passcode + instant guest list',
                      icon: <Users size={18} className="text-violet-600" aria-hidden="true" />,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.mode}
                      className={`cursor-pointer p-4 rounded-2xl border-2 flex flex-col gap-1.5 transition-all ${
                        bookingMode === opt.mode
                          ? 'border-[#e11d48] bg-rose-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        {opt.icon}
                        <input
                          type="radio"
                          name="bookingMode"
                          value={opt.mode}
                          checked={bookingMode === opt.mode}
                          onChange={() => {
                            setBookingMode(opt.mode);
                            if (opt.mode === 'rsvp') {
                              setTiers([
                                {
                                  id: 't-rsvp',
                                  name: 'Confirmed Guest RSVP',
                                  description: 'Entry confirmed on guest list',
                                  price: 0,
                                  totalQty: 50,
                                  soldQty: 0,
                                  maxPerBooking: 2,
                                  perks: ['QR Door Pass'],
                                },
                              ]);
                            }
                          }}
                          className="accent-[#e11d48]"
                        />
                      </div>
                      <p className="text-sm font-bold text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-500">{opt.desc}</p>
                    </label>
                  ))}
                </div>
              </fieldset>

              {bookingMode === 'rsvp' && (
                <div>
                  <label htmlFor="invitePasscode" className="block text-xs font-bold text-slate-700 mb-1">
                    Optional Invite Passcode (leave blank for open RSVP)
                  </label>
                  <input
                    id="invitePasscode"
                    type="text"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="e.g. BDAY2026"
                    className="w-full sm:w-72 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm uppercase font-semibold"
                  />
                </div>
              )}

              {/* Venue / Floor Layout Image Option */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <ImageIcon size={16} className="text-[#e11d48]" aria-hidden="true" />
                      Venue / Floor Layout Image (Optional)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload a seating chart, VIP cabana map, or stage floor plan image for guests to preview before booking.
                    </p>
                  </div>
                  {layoutImage && (
                    <button
                      type="button"
                      onClick={() => setLayoutImage('')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <X size={13} aria-hidden="true" />
                      Remove Layout
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="layoutFileUpload"
                      className="min-h-[46px] px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#e11d48] text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Upload size={15} className="text-[#e11d48]" aria-hidden="true" />
                      <span>Upload Layout Image from Device</span>
                    </label>
                    <input
                      id="layoutFileUpload"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const compressedUrl = await compressImageToDataUrl(file);
                          setLayoutImage(compressedUrl);
                        } catch {
                          // fallback ignored
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                  </div>

                  <div>
                    <label htmlFor="layoutImageUrl" className="sr-only">
                      Or paste layout image URL
                    </label>
                    <input
                      id="layoutImageUrl"
                      type="url"
                      value={layoutImage.startsWith('data:') ? '' : layoutImage}
                      onChange={(e) => setLayoutImage(e.target.value)}
                      placeholder="Or paste layout image URL (https://...)"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Quick sample layouts:</span>
                  {LAYOUT_PRESETS.map((preset) => (
                    <button
                      key={preset.src}
                      type="button"
                      onClick={() => setLayoutImage(preset.src)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        layoutImage === preset.src
                          ? 'bg-[#e11d48] border-[#e11d48] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {layoutImage && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={layoutImage}
                      alt="Uploaded party floor layout preview"
                      className="w-full max-h-56 object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Ticket Tiers Editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">Ticket Tiers</p>
                  <button
                    type="button"
                    onClick={addTier}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add Tier
                  </button>
                </div>

                {tiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Tier #{idx + 1}
                        </span>
                        {tier.soldQty > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            {tier.soldQty} booked • {Math.max(0, tier.totalQty - tier.soldQty)} left
                          </span>
                        )}
                      </div>
                      {tiers.length > 1 && tier.soldQty === 0 && (
                        <button
                          type="button"
                          onClick={() => removeTier(tier.id)}
                          aria-label={`Remove ${tier.name}`}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label htmlFor={`t-name-${tier.id}`} className="block text-[11px] font-bold text-slate-600 mb-1">
                          Pass Name
                        </label>
                        <input
                          id={`t-name-${tier.id}`}
                          type="text"
                          value={tier.name}
                          onChange={(e) => updateTier(tier.id, { name: e.target.value })}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label htmlFor={`t-price-${tier.id}`} className="block text-[11px] font-bold text-slate-600 mb-1">
                          {bookingMode === 'rsvp' ? 'Price (₹0 RSVP)' : 'Price (₹, 0 = Free)'}
                        </label>
                        <input
                          id={`t-price-${tier.id}`}
                          type="number"
                          min={0}
                          disabled={bookingMode === 'rsvp'}
                          value={bookingMode === 'rsvp' ? 0 : tier.price}
                          onChange={(e) => updateTier(tier.id, { price: Math.max(0, Number(e.target.value)) })}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-500 text-sm"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor={`t-qty-${tier.id}`} className="block text-[11px] font-bold text-slate-600 mb-1">
                          Total Qty
                        </label>
                        <input
                          id={`t-qty-${tier.id}`}
                          type="number"
                          min={Math.max(1, tier.soldQty || 0)}
                          value={tier.totalQty}
                          onChange={(e) =>
                            updateTier(tier.id, {
                              totalQty: Math.max(Math.max(1, tier.soldQty || 0), Number(e.target.value)),
                            })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor={`t-max-${tier.id}`} className="block text-[11px] font-bold text-slate-600 mb-1">
                          Max / User
                        </label>
                        <input
                          id={`t-max-${tier.id}`}
                          type="number"
                          min={1}
                          max={Math.min(10, tier.totalQty)}
                          value={tier.maxPerBooking}
                          onChange={(e) =>
                            updateTier(tier.id, {
                              maxPerBooking: Math.max(
                                1,
                                Math.min(10, tier.totalQty, Number(e.target.value))
                              ),
                            })
                          }
                          className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`t-desc-${tier.id}`} className="block text-[11px] font-bold text-slate-600 mb-1">
                        What&apos;s included?
                      </label>
                      <input
                        id={`t-desc-${tier.id}`}
                        type="text"
                        value={tier.description}
                        onChange={(e) => updateTier(tier.id, { description: e.target.value })}
                        className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={byobAllowed}
                  onChange={(e) => setByobAllowed(e.target.checked)}
                  className="w-4 h-4 accent-[#e11d48]"
                />
                BYOB (Bring Your Own Beverage) friendly
              </label>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-6">
              <h2
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-xl font-bold text-slate-900 focus:outline-none"
              >
                4. Preview &amp; Go Live
              </h2>

              {/* Live Card Preview */}
              <div className="rounded-3xl border border-slate-200 overflow-hidden bg-slate-50 grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 relative min-h-[190px] bg-slate-900">
                  {(coverImage || uploadedPhotos[0]) && (
                    <Image
                      src={coverImage || uploadedPhotos[0]}
                      alt={title || 'Party Cover'}
                      fill
                      unoptimized={
                        (coverImage || uploadedPhotos[0]).startsWith('data:') ||
                        (coverImage || uploadedPhotos[0]).startsWith('http')
                      }
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="sm:col-span-7 p-5 space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e11d48] text-white text-[11px] font-bold">
                      {category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
                      {hostType === 'venue' ? 'Venue Hosted' : 'Community Host'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{title || 'Untitled Party'}</h3>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#e11d48]" aria-hidden="true" />
                    {formatDateLabel(dateISO)} • {startTime} – {endTime}
                  </p>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#e11d48]" aria-hidden="true" />
                    {locationMode === 'partydial_venue' && selectedVenue
                      ? `${selectedVenue.name}, ${selectedVenue.location}, ${selectedVenue.city}`
                      : `${locality}, ${city}`}
                  </p>
                  <p className="text-xs font-bold text-emerald-700 pt-1">
                    {tiers.length} ticket tier{tiers.length > 1 ? 's' : ''} configured • Instant QR check-in ready
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="cancellationPolicy" className="block text-xs font-bold text-slate-700 mb-1">
                    Cancellation &amp; Refund Policy
                  </label>
                  <select
                    id="cancellationPolicy"
                    value={cancellationPolicy}
                    onChange={(e) => setCancellationPolicy(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Full refund up to 24 hrs before event">Full refund up to 24 hrs before event</option>
                    <option value="50% refund up to 48 hrs before event">50% refund up to 48 hrs before event</option>
                    <option value="Non-refundable / Final Sale">Non-refundable / Final Sale</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hostContact" className="block text-xs font-bold text-slate-700 mb-1">
                    Host Contact / WhatsApp (shared on confirmed ticket)
                  </label>
                  <input
                    id="hostContact"
                    type="tel"
                    inputMode="numeric"
                    value={hostContact}
                    onChange={(e) => setHostContact(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Host Payout & KYC Details */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Landmark size={16} className="text-[#e11d48]" aria-hidden="true" />
                      <span>Payout Bank Account &amp; Tax KYC Details</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Settlements are transferred T+1 working day after your event directly to this verified bank account.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      hasPaidTiers
                        ? 'bg-rose-50 text-[#e11d48] border-rose-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {hasPaidTiers ? 'Required for Paid Tickets' : 'Optional for Free RSVP'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="accountHolderName" className="block text-xs font-bold text-slate-700 mb-1">
                      Account Holder Name {hasPaidTiers && <span className="text-[#e11d48]">*</span>}
                    </label>
                    <input
                      id="accountHolderName"
                      type="text"
                      value={accountHolderName}
                      onChange={(e) => {
                        setAccountHolderName(e.target.value);
                        if (stepError) setStepError('');
                      }}
                      placeholder="Name as on bank passbook"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="accountType" className="block text-xs font-bold text-slate-700 mb-1">
                      Account Type
                    </label>
                    <select
                      id="accountType"
                      value={accountType}
                      onChange={(e) => setAccountType(e.target.value as 'savings' | 'current')}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="savings">Savings Account</option>
                      <option value="current">Current / Business Account</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="accountNumber" className="block text-xs font-bold text-slate-700 mb-1">
                      Bank Account Number {hasPaidTiers && <span className="text-[#e11d48]">*</span>}
                    </label>
                    <input
                      id="accountNumber"
                      type="text"
                      inputMode="numeric"
                      value={accountNumber}
                      onChange={(e) => {
                        setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18));
                        if (stepError) setStepError('');
                      }}
                      placeholder="9–18 digit account number"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="confirmAccountNumber" className="block text-xs font-bold text-slate-700 mb-1">
                      Confirm Account Number {hasPaidTiers && <span className="text-[#e11d48]">*</span>}
                    </label>
                    <input
                      id="confirmAccountNumber"
                      type="text"
                      inputMode="numeric"
                      value={confirmAccountNumber}
                      onChange={(e) => {
                        setConfirmAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18));
                        if (stepError) setStepError('');
                      }}
                      placeholder="Re-enter account number"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="ifscCode" className="block text-xs font-bold text-slate-700 mb-1">
                      IFSC Code {hasPaidTiers && <span className="text-[#e11d48]">*</span>}
                    </label>
                    <input
                      id="ifscCode"
                      type="text"
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => {
                        setIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                        if (stepError) setStepError('');
                      }}
                      placeholder="e.g. HDFC0001234"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="bankName" className="block text-xs font-bold text-slate-700 mb-1">
                      Bank &amp; Branch Name (Optional)
                    </label>
                    <input
                      id="bankName"
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="e.g. HDFC Bank, Connaught Place"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="panNumber" className="block text-xs font-bold text-slate-700 mb-1">
                      PAN Number (TDS &amp; KYC) {hasPaidTiers && <span className="text-[#e11d48]">*</span>}
                    </label>
                    <input
                      id="panNumber"
                      type="text"
                      maxLength={10}
                      value={panNumber}
                      onChange={(e) => {
                        setPanNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                        if (stepError) setStepError('');
                      }}
                      placeholder="e.g. ABCDE1234F"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="gstin" className="block text-xs font-bold text-slate-700 mb-1">
                      GSTIN (Optional — if GST registered)
                    </label>
                    <input
                      id="gstin"
                      type="text"
                      maxLength={15}
                      value={gstin}
                      onChange={(e) => {
                        setGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                        if (stepError) setStepError('');
                      }}
                      placeholder="15-character GSTIN"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="payoutUpi" className="block text-xs font-bold text-slate-700 mb-1">
                    Backup UPI ID (Optional)
                  </label>
                  <input
                    id="payoutUpi"
                    type="text"
                    value={payoutUpi}
                    onChange={(e) => {
                      setPayoutUpi(e.target.value);
                      if (stepError) setStepError('');
                    }}
                    placeholder="yourname@okaxis"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <p className="text-[11px] text-slate-500">
                  Note: A <strong>5% platform &amp; payment gateway fee</strong> (plus applicable 1% TDS u/s 194-O where applicable) is deducted from Gross Ticket Sales during T+1 payout to your verified bank account (18% GST tax is billed to guests at checkout). Free RSVPs carry ₹0 fee.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Terms &amp; Conditions for Hosts
                </p>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong>5% Host Fee &amp; T+1 Payouts:</strong> A 5% platform &amp; payment gateway fee (exclusive of applicable GST) is deducted from Gross Ticket Sales at T+1 settlement to your verified bank/UPI (₹0 on Free RSVPs). Applicable TDS (e.g., Sec 194-O) and your GST/income tax duties apply; no off-platform payment redirection is permitted.
                  </li>
                  <li>
                    <strong>Licences, Safety &amp; Content Compliance:</strong> You warrant true KYC/pricing, state excise licences for any alcohol/BYOB service, IPRS/PPL/Novex music copyrights, noise limits, fire/police/capacity clearances, and zero illegal substances (NDPS Act, 1985) or unlawful activity.
                  </li>
                  <li>
                    <strong>Guest Data, Cancellations &amp; Jurisdiction:</strong> Guest data is strictly event-only under the DPDP Act, 2023. The listing&apos;s refund policy cannot worsen after sales begin, and full refunds apply if you cancel. You indemnify PartyDial; governed by Indian law (Agra, UP arbitration &amp; exclusive court jurisdiction).
                  </li>
                </ul>
                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    id="acceptedHostTerms"
                    type="checkbox"
                    checked={acceptedHostTerms}
                    onChange={(e) => {
                      setAcceptedHostTerms(e.target.checked);
                      if (e.target.checked) setStepError('');
                    }}
                    className="mt-0.5 w-4 h-4 accent-[#e11d48] rounded shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-snug">
                    I confirm I am 18+ with valid KYC/permissions and agree to the{' '}
                    <Link href="/terms/host" target="_blank" className="text-[#e11d48] font-bold underline">
                      Terms &amp; Conditions for Hosts
                    </Link>
                    , including the 5% Host Fee deduction on paid ticket sales.
                  </span>
                </label>
                {stepError && (
                  <p className="text-xs font-semibold text-rose-600">{stepError}</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {editingParty ? 'Ready to save your changes' : 'Ready to publish immediately'}
                  </p>
                  <p className="mt-0.5">
                    {editingParty
                      ? 'Saving updates your live party listing immediately across /parties and /my-tickets.'
                      : 'Publishing makes your party discoverable on /parties with a shareable booking link and door QR check-in inside /my-tickets.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                enterKeyHint="previous"
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Previous
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                enterKeyHint="next"
                className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-md"
              >
                Continue
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isPublishing}
                className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-rose-500/25"
              >
                {isPublishing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    {editingParty ? 'Saving Changes...' : 'Publishing Party...'}
                  </>
                ) : (
                  <>
                    <PartyPopper size={16} aria-hidden="true" />
                    {editingParty ? 'Save Party Changes' : 'Publish Party Live'}
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}

export default function HostPartyWizardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F9FA]" />}>
      <HostPartyWizardContent />
    </Suspense>
  );
}
