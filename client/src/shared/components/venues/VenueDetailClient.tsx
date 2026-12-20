/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Users, 
  Star, 
  CheckCircle2, 
  ParkingCircle, 
  Utensils, 
  Palette, 
  Wind, 
  Music, 
  Hotel,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Share2,
  Heart,
  MessageSquare,
  ArrowRight,
  Info,
  DollarSign,
  Calendar,
  Send,
  X,
  XCircle,
  Image as ImageIcon,
  Maximize2,
  Zap,
  Trees,
  ChefHat,
  Building,
  Wifi,
  Phone,
  MessageCircle,
  User,
  Mail,
  Building2,
  PartyPopper
} from 'lucide-react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { Camera, Trash2, Edit3, Filter as FilterIcon, IndianRupee, Search } from 'lucide-react';

import { MOCK_VENUES } from '@/data/venues';
import { STORAGE_BUCKET_ID } from '@/lib/appwrite';
import { getAppwriteImageUrl, parsePhotos } from '@/shared/utils/image';
import {
  buildVenueFaqs,
  normalizeVenueId,
  type ReviewDoc,
  type VenueDoc,
} from '@/app/(user-portal)/venues/[id]/venueSeoHelper';
import { getVenueCanonicalPath } from '@/shared/utils/seo-utils';
import { trackSeoEvent } from '@/shared/utils/analytics';
import VenueVideoCard, { extractYouTubeVideoId } from '@/shared/components/venues/VenueVideoCard';

// Helper to map amenity IDs/names to icons and labels
const AMENITY_DATA: Record<string, { label: string, icon: React.ReactNode }> = {
  "ac": { label: "Air Conditioning", icon: <Wind size={20} /> },
  "parking": { label: "Parking Available", icon: <ParkingCircle size={20} /> },
  "power": { label: "Power Backup", icon: <Zap size={20} /> },
  "indoor": { label: "Indoor Hall", icon: <Building size={20} /> },
  "outdoor": { label: "Outdoor Lawn", icon: <Trees size={20} /> },
  "catering_in": { label: "In-House Catering", icon: <Utensils size={20} /> },
  "catering_out": { label: "Outside Catering Allowed", icon: <ChefHat size={20} /> },
  "dj": { label: "DJ Allowed", icon: <Music size={20} /> },
  "decoration": { label: "Decoration Available", icon: <Palette size={20} /> },
  "bridal": { label: "Bridal Room", icon: <Hotel size={20} /> },
  "security": { label: "Security Available", icon: <ShieldCheck size={20} /> },
  "wifi": { label: "Wi-Fi Available", icon: <Wifi size={20} /> },
  // Legacy/Label Fallbacks
  "Ample Parking": { label: "Ample Parking", icon: <ParkingCircle size={20} /> },
  "Valet Parking": { label: "Valet Parking", icon: <ParkingCircle size={20} /> },
  "In-house Catering": { label: "In-house Catering", icon: <Utensils size={20} /> },
  "Thematic Decoration": { label: "Thematic Decoration", icon: <Palette size={20} /> },
  "AC Main Hall": { label: "AC Main Hall", icon: <Wind size={20} /> },
  "Live DJ & Sound": { label: "Live DJ & Sound", icon: <Music size={20} /> },
  "Default": { label: "Service", icon: <CheckCircle2 size={20} /> }
};

// Helper to map capacity integer to range label
const getCapacityLabel = (capacity: any) => {
  const cap = parseInt(capacity);
  if (isNaN(cap)) return "Flexible";
  return `Up to ${cap}`;
};

function mapRawVenueDocToClient(doc: any) {
  let logoUrl: string | null = null;
  try {
    const rawPhotos = typeof doc.photos === 'string' ? JSON.parse(doc.photos) : doc.photos;
    if (Array.isArray(rawPhotos)) {
      let firstPhoto: any = null;
      for (const p of rawPhotos) {
        if (typeof p === 'object' && p !== null) {
          if (!firstPhoto) firstPhoto = p;
          if (p.category === 'Profile') {
            logoUrl = getAppwriteImageUrl(p.id || p.$id);
            break;
          }
        }
        if (typeof p === 'string') {
          try {
            const obj = JSON.parse(p);
            if (!firstPhoto && obj) firstPhoto = obj;
            if (obj && obj.category === 'Profile') {
              logoUrl = getAppwriteImageUrl(obj.id || obj.$id);
              break;
            }
          } catch {
            if (!firstPhoto) firstPhoto = { id: p };
          }
        }
      }
      if (!logoUrl && firstPhoto) {
        logoUrl = getAppwriteImageUrl(firstPhoto.id || firstPhoto.$id);
      }
    }
  } catch {}
  const photoIds = parsePhotos(doc.photos);

  let p_data: any = { packages: [], halls: [], videos: [] };
  try {
    if (doc.packages) {
      const parsed = typeof doc.packages === 'string' ? JSON.parse(doc.packages) : doc.packages;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        p_data = parsed;
      } else {
        p_data.packages = Array.isArray(parsed) ? parsed : [];
      }
    }
  } catch {}

  let parsedAmenities: string[] = [];
  if (Array.isArray(doc.amenities)) {
    parsedAmenities = doc.amenities;
  } else if (typeof doc.amenities === 'string' && doc.amenities.trim()) {
    try {
      const parsed = JSON.parse(doc.amenities);
      parsedAmenities = Array.isArray(parsed) ? parsed : [];
    } catch {
      parsedAmenities = doc.amenities.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
  }

  return {
    id: doc.$id,
    name: doc.venueName || "Unnamed Venue",
    location: doc.landmark || doc.city || "India",
    city: doc.city || "Unknown",
    pincode: doc.pincode || "",
    type: doc.venueType || "Banquet Hall",
    verified: Boolean(doc.isVerified),
    popular: doc.status === 'active',
    claimStatus: (doc.userId === 'admin_import' || !doc.userId) ? 'UNCLAIMED' : (doc.userId === 'admin_claimed') ? 'CLAIMED' : 'NONE',
    rating: 0.0,
    reviewCount: 0,
    contactNumber: doc.contactNumber || "919058988455",
    pricePerPlate: doc.perPlateVeg || "N/A",
    pricePerPlateNonVeg: doc.perPlateNonVeg || "N/A",
    startingRental: "₹1,50,000",
    capacity: getCapacityLabel(doc.capacity),
    logo: logoUrl,
    about: doc.description || `${doc.venueName || 'This verified property'} is a sought-after ${doc.venueType || 'event venue'} located in ${doc.landmark || doc.city || 'Uttarakhand'}, offering customizable hospitality, catering, and event hosting spaces with zero brokerage through PartyDial.`,
    images: photoIds.length > 0 ? photoIds.map((p: any) => getAppwriteImageUrl(p.id)) : [],
    amenities: (Array.isArray(parsedAmenities) ? parsedAmenities : []).map((a: string) => {
      const data = AMENITY_DATA[a] || AMENITY_DATA["Default"];
      return { name: data.label, icon: data.icon };
    }),
    halls: p_data.halls && p_data.halls.length > 0 ? p_data.halls : [{ name: "Primary Event Space", capacity: `${getCapacityLabel(doc.capacity)} Guests`, area: "Main Hall" }],
    policies: [
      "Advance Payment: 25% at the time of booking.",
      "Cancellation: Non-refundable if cancelled within 30 days of event.",
      "Outside Food: Not allowed.",
      "Alcohol: Allowed with valid license.",
      "Music: Allowed till 11:00 PM as per local guidelines."
    ],
    reviews: [],
    similarVenues: [],
    packages: p_data.packages || [],
    videos: p_data.videos || [],
    blockedDates: (() => {
      const src = Array.isArray(doc.blockedDates)
        ? doc.blockedDates
        : Array.isArray(p_data.blockedDates)
          ? p_data.blockedDates
          : [];
      const set = new Set<string>();
      for (const item of src) {
        const d = typeof item === 'string' ? item.trim().slice(0, 10) : String(item?.date || '').trim().slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(d)) set.add(d);
      }
      return Array.from(set).sort();
    })(),
    blockedDateDetails: Array.isArray(doc.blockedDateDetails)
      ? doc.blockedDateDetails
      : Array.isArray(p_data.blockedDates)
        ? p_data.blockedDates
        : [],
    publicIntake: doc.publicIntake || null,
    isPaid: (() => {
      const plan = doc.subscriptionPlan;
      if (!plan || plan === 'free' || plan === 'None') return false;
      if (plan === 'trial_30') {
        if (doc.subscriptionExpiry) return new Date(doc.subscriptionExpiry).getTime() > Date.now();
        const createdAt = doc.$createdAt ? new Date(doc.$createdAt).getTime() : Date.now();
        return (Date.now() - createdAt) <= (30 * 24 * 60 * 60 * 1000);
      }
      return (!doc.subscriptionExpiry || new Date(doc.subscriptionExpiry).getTime() > Date.now());
    })(),
  };
}

export default function VenueDetailClient({
  venueSlugParam,
  initialVenueDoc,
  initialReviews,
}: {
  venueSlugParam?: string;
  initialVenueDoc?: VenueDoc | null;
  initialReviews?: ReviewDoc[];
} = {}) {
  const params = useParams();
  const router = useRouter();
  const paramId = venueSlugParam || (params?.id as string) || (params?.venue as string) || '';
  const id = normalizeVenueId(paramId);
  const [venue, setVenue] = useState<any>(() =>
    initialVenueDoc ? mapRawVenueDocToClient(initialVenueDoc) : null
  );
  const [isLoading, setIsLoading] = useState(!initialVenueDoc);
  const [activeImage, setActiveImage] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    eventType: 'Wedding',
    eventDate: '',
    guests: '',
    budget: '',
    requirements: ''
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState('');

  // Claim Business Modal State
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);
  const [claimSuccessMessage, setClaimSuccessMessage] = useState('');
  const [claimFormData, setClaimFormData] = useState({
    claimantName: '',
    claimantRole: 'Owner',
    phone: '',
    email: '',
    notes: ''
  });

  // Sync user details if logged in
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { account } = await import('@/lib/appwrite');
        const user = await account.get();
        const labels = user.labels || [];
        const isVendor = labels.includes('vendor');
        const isMasterAdmin = user.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@partydial.com");

        if (user && !isVendor && !isMasterAdmin) {
          setIsLoggedIn(true);
          setCurrentUserEmail(user.email || '');
          setFormData(prev => ({
            ...prev,
            name: user.name || prev.name,
            email: user.email || prev.email,
            phone: user.phone?.replace('+91', '') || prev.phone
          }));
          setNewReview(prev => ({
            ...prev,
            name: user.name || prev.name,
            email: user.email || prev.email
          }));
        }
      } catch (err) {
        setIsLoggedIn(false);
        setCurrentUserEmail('');
      }
    };

    checkAuth();
    window.addEventListener('auth-change', checkAuth);
    return () => window.removeEventListener('auth-change', checkAuth);
  }, []);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingLead(true);

    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
      const response = await fetch(`${baseUrl}/venues/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          venueId: id,
          pincode: venue?.pincode,
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          eventType: formData.eventType,
          eventDate: formData.eventDate,
          guests: formData.guests,
          notes: formData.requirements
        }),
      });

      const result = await response.json();

      if (result.status === 'success') {
        trackSeoEvent('venue_enquiry_submit', {
          city: venue?.city,
          category: venue?.type,
          venueName: venue?.name,
        });
        showToast('Lead submitted successfully! Our team will contact you soon.', 'success');
        setFormData({
          name: '',
          phone: '',
          email: '',
          eventType: 'Wedding',
          eventDate: '',
          guests: '',
          budget: '',
          requirements: ''
        });
      } else {
        showToast(result.message || 'Error submitting lead', 'error');
      }
    } catch (error) {
      console.error('Error submitting lead:', error);
      showToast('Failed to submit lead. Please try again.', 'error');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimFormData.claimantName.trim() || !claimFormData.phone.trim() || !claimFormData.email.trim()) {
      showToast('Please fill in your name, mobile number, and email.', 'error');
      return;
    }

    setIsSubmittingClaim(true);
    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const cleanBase = base.replace(/\/+$/, '');
      const baseUrl = cleanBase.endsWith('/api') ? cleanBase : `${cleanBase}/api`;

      const res = await fetch(`${baseUrl}/claims/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueId: id,
          claimantName: claimFormData.claimantName,
          claimantRole: claimFormData.claimantRole,
          phone: claimFormData.phone,
          email: claimFormData.email,
          notes: claimFormData.notes
        })
      });

      const responseText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(responseText);
      } catch (parseErr) {
        data = { message: responseText || `Server responded with status ${res.status}` };
      }

      if (res.ok) {
        setClaimSuccessMessage('Your claim request has been sent to the PartyDial team! We will coordinate with you to verify ownership.');
        showToast('Claim request submitted successfully!', 'success');
      } else {
        showToast(data.message || 'Failed to submit claim request.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Error submitting claim request.', 'error');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  const hasInitialDocRef = useRef(Boolean(initialVenueDoc));

  // Fetch venue data from backend or mock
  useEffect(() => {
    const fetchVenue = async () => {
      if (!hasInitialDocRef.current) {
        setIsLoading(true);
      }
      try {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
        const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
        const fetchUrl = `${baseUrl}/venues/${id}`;
        const response = await fetch(fetchUrl);
        const result = await response.json();

        if (result.status === 'success') {
          const doc = result.data;

          // CRITICAL: Only allow approved venues on client-side
          if (!doc.isVerified) {
            setVenue(null);
            setIsLoading(false);
            return;
          }

          const mappedVenue: any = mapRawVenueDocToClient(doc);

          // Fetch Similar Venues based on Pincode/City
          try {
            const baseS = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
            const baseUrl = baseS.endsWith('/api') ? baseS : `${baseS}/api`;
            const allResp = await fetch(`${baseUrl}/venues?verified=true`);
            const allResult = await allResp.json();
            if (allResult.status === 'success') {
              const similar = allResult.data
                .filter((v: any) => v.$id !== doc.$id && (
                  (doc.pincode && v.pincode === doc.pincode) || 
                  (doc.city && v.city === doc.city)
                ))
                .slice(0, 3)
                .map((v: any) => {
                  const vPhotos = parsePhotos(v.photos);
                  return {
                    id: v.$id,
                    name: v.venueName || "Similar Venue",
                    location: v.landmark || v.city || "Nearby",
                    city: v.city || doc.city || "Uttarakhand",
                    type: v.venueType || "Banquet Hall",
                    price: v.perPlateVeg || 1200,
                    rating: v.rating || 4.5,
                    img: vPhotos.length > 0 ? getAppwriteImageUrl(vPhotos[0]) : ""
                  };
                });
              mappedVenue.similarVenues = similar;
            }
          } catch (e) {
            console.warn('Failed to fetch similar venues:', e);
          }

          setVenue(mappedVenue);
          setIsLoading(false);
          return;
        }
      } catch (err) {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
        const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
        console.warn(`API Fetch failed from ${baseUrl}/venues/${id}, trying mock data:`, err);
      }

      // Fallback to MOCK_VENUES
      const mock = MOCK_VENUES.find(v => v.id === id);
      if (mock) {
          const mappedMock = {
            ...mock,
            images: [],
            pricePerPlate: mock.price,
            pricePerPlateNonVeg: mock.price + 300,
            contactNumber: "919058988455",
            about: "This is a premium venue listed on PartyDial. Experience excellence in service and ambiance.",
            amenities: (mock.amenities || []).map(a => {
              const data = AMENITY_DATA[a] || AMENITY_DATA["Default"];
              return {
                name: data.label,
                icon: data.icon
              };
            }),
            halls: [
              { name: "Main Hall", capacity: `${mock.capacity} Guests`, area: "8,000 sq ft" }
            ],
            policies: [
              "Advance Payment: 25% at the time of booking.",
              "Cancellation: Non-refundable if cancelled within 30 days of event.",
              "Outside Food: Not allowed.",
              "Alcohol: Allowed with valid license."
            ],
            reviews: [],
            similarVenues: [],
            isPaid: true // Mock venues are treated as paid for demo purposes
          };
          setVenue(mappedMock);
      }
      setIsLoading(false);
    };

    if (id) fetchVenue();
  }, [id]);

  const nextImage = () => venue && setActiveImage((prev) => (prev + 1) % venue.images.length);
  const prevImage = () => venue && setActiveImage((prev) => (prev - 1 + venue.images.length) % venue.images.length);

  const [reviews, setReviews] = useState<any[]>(() =>
    Array.isArray(initialReviews) ? initialReviews : []
  );
  const [isLoadingReviews, setIsLoadingReviews] = useState(!Array.isArray(initialReviews));
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isAmenitiesModalOpen, setIsAmenitiesModalOpen] = useState(false);
  const [isAllReviewsModalOpen, setIsAllReviewsModalOpen] = useState(false);
  const [isSpaceGalleryOpen, setIsSpaceGalleryOpen] = useState(false);
  const [activeSpaceImageIndex, setActiveSpaceImageIndex] = useState(0);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [photoGalleryIndex, setPhotoGalleryIndex] = useState(0);
  const [reviewSort, setReviewSort] = useState("Most Recent");
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const openPhotoGallery = (index = 0) => {
    setPhotoGalleryIndex(index);
    setIsPhotoGalleryOpen(true);
  };

  useEffect(() => {
    if (!isPhotoGalleryOpen || !venue?.images?.length) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPhotoGalleryOpen(false);
      } else if (e.key === 'ArrowRight') {
        setPhotoGalleryIndex((prev) => (prev + 1) % venue.images.length);
      } else if (e.key === 'ArrowLeft') {
        setPhotoGalleryIndex((prev) => (prev - 1 + venue.images.length) % venue.images.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPhotoGalleryOpen, venue?.images?.length]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).isOtherModalOpen = isReviewModalOpen || isAboutModalOpen || isAmenitiesModalOpen || isAllReviewsModalOpen || isSpaceGalleryOpen || isPhotoGalleryOpen;
    }
  }, [isReviewModalOpen, isAboutModalOpen, isAmenitiesModalOpen, isAllReviewsModalOpen, isSpaceGalleryOpen, isPhotoGalleryOpen]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const [newReview, setNewReview] = useState({
    name: '',
    email: '',
    rating: 0,
    comment: ''
  });
  const [hoverRating, setHoverRating] = useState(0);

  const fetchReviews = async () => {
    if (!id) return;
    if (!Array.isArray(initialReviews)) {
      setIsLoadingReviews(true);
    }
    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
      const fetchUrl = `${baseUrl}/venues/${id}/reviews`;
      const response = await fetch(fetchUrl, { cache: 'no-store' });
      const result = await response.json();
      if (result.status === 'success') {
        setReviews(result.data || []);
      }
    } catch (err) {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
      console.warn(`Could not refresh reviews from ${baseUrl}/venues/${id}/reviews:`, err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (!Array.isArray(initialReviews)) {
      fetchReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const ratingStats = useMemo(() => {
    if (reviews.length === 0) return { avg: "0.0", total: 0, breakdown: [0, 0, 0, 0, 0] };
    const total = reviews.length;
    const avg = (reviews.reduce((acc, r) => acc + r.rating, 0) / total).toFixed(1);
    const counts = [0, 0, 0, 0, 0]; // 1-5 stars
    reviews.forEach(r => {
      const rIndex = Math.floor(r.rating) - 1;
      if (rIndex >= 0 && rIndex < 5) counts[rIndex]++;
    });
    return { avg, total: reviews.length, breakdown: [...counts].reverse() }; // 5 to 1
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const rs = [...reviews];
    if (reviewSort === "Highest Rating") rs.sort((a, b) => b.rating - a.rating);
    else if (reviewSort === "Lowest Rating") rs.sort((a, b) => a.rating - b.rating);
    else rs.sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime());
    return rs;
  }, [reviews, reviewSort]);

  const validVideos = useMemo(() => {
    const rawVideos = Array.isArray(venue?.videos) ? venue.videos : [];
    return rawVideos
      .map((vid: string) => ({ url: vid, videoId: extractYouTubeVideoId(vid) }))
      .filter((item: { url: string; videoId: string }) => Boolean(item.videoId));
  }, [venue?.videos]);

  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);

  // Auto-play reviews slider
  useEffect(() => {
    if (sortedReviews.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentReviewIndex((prev) => (prev + 1) % sortedReviews.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [sortedReviews.length]);

  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newReview.rating === 0) return showToast("Please select a rating", 'error');
    if (!newReview.name.trim()) return showToast("Please provide your name", 'error');
    
    setIsSubmittingReview(true);
    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
      const response = await fetch(`${baseUrl}/venues/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          venueId: id,
          userName: newReview.name,
          userEmail: newReview.email,
          rating: newReview.rating,
          comment: newReview.comment
        }),
      });

      const result = await response.json();
      if (result.status === 'success') {
        showToast('Review submitted successfully!', 'success');
        setReviews(prev => {
          const index = prev.findIndex(r => r.$id === result.data.$id);
          if (index !== -1) {
            const newReviews = [...prev];
            newReviews[index] = result.data;
            return newReviews;
          }
          return [result.data, ...prev];
        });
        setIsReviewModalOpen(false);
        setNewReview({ name: '', email: '', rating: 0, comment: '' });
      } else {
        showToast(result.message || 'Failed to submit review', 'error');
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      showToast('Failed to submit review. Please try again.', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleShare = async () => {
    if (!venue) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: venue.name,
          text: `Check out ${venue.name} on PartyDial!`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Link copied to clipboard!", 'success');
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  if (isLoading) {
     return (
        <div className="min-h-screen bg-slate-50 font-['Poppins'] overflow-hidden">

          {/* SKELETON: Hero Image */}
          <div className="h-[45vh] md:h-[65vh] bg-slate-200 animate-pulse w-full"></div>
          
          {/* SKELETON: Main Content Area */}
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:-mt-32 relative z-10 flex flex-col lg:flex-row gap-8">
            
            {/* Left Col */}
            <div className="flex-1 space-y-6">
              {/* Header Box */}
              <div className="bg-white rounded-3xl p-6 md:p-10 shadow-lg border border-slate-100 space-y-4">
                <div className="h-4 w-24 bg-slate-200 rounded-full animate-pulse"></div>
                <div className="h-10 w-3/4 bg-slate-200 rounded-xl animate-pulse"></div>
                <div className="h-5 w-1/2 bg-slate-200 rounded-xl animate-pulse"></div>
                
                <div className="flex gap-4 pt-4 border-t border-slate-100 mt-6">
                  <div className="h-12 w-24 bg-slate-200 rounded-xl animate-pulse"></div>
                  <div className="h-12 w-24 bg-slate-200 rounded-xl animate-pulse"></div>
                  <div className="h-12 w-24 bg-slate-200 rounded-xl animate-pulse"></div>
                </div>
              </div>

              {/* About Box */}
              <div className="bg-white rounded-3xl p-6 md:p-10 shadow-lg border border-slate-100 space-y-4 mt-8">
                <div className="h-8 w-40 bg-slate-200 rounded-xl animate-pulse mb-6"></div>
                <div className="h-4 w-full bg-slate-200 rounded-full animate-pulse"></div>
                <div className="h-4 w-full bg-slate-200 rounded-full animate-pulse"></div>
                <div className="h-4 w-3/4 bg-slate-200 rounded-full animate-pulse"></div>
              </div>
            </div>

            {/* Right Col / Sidebar */}
            <div className="w-full lg:w-[400px]">
              <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-slate-100 sticky top-24 space-y-6">
                <div className="h-8 w-48 bg-slate-200 rounded-xl animate-pulse"></div>
                <div className="space-y-4">
                  <div className="h-12 w-full bg-slate-200 rounded-xl animate-pulse"></div>
                  <div className="h-12 w-full bg-slate-200 rounded-xl animate-pulse"></div>
                  <div className="h-12 w-full bg-slate-200 rounded-xl animate-pulse"></div>
                  <div className="h-12 w-full bg-slate-200 rounded-xl animate-pulse"></div>
                </div>
                <div className="h-14 w-full bg-pd-red/20 rounded-xl animate-pulse mt-4"></div>
              </div>
            </div>
          </div>
        </div>
     );
  }

  if (!venue) {
     return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">

            <div className="text-center mt-20">
                <h1 className="text-2xl font-pd font-semibold text-slate-900 mb-4">Venue Not Found</h1>
                <Link href="/venues" className="text-pd-red font-pd font-normal hover:underline">Back to Listings</Link>
            </div>
        </div>
     );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-['Poppins']">

      
      {/* 1. UNIFIED SHOWCASE HERO (GALLERY + SUMMARY) */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-5 relative z-20">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Top Edge-to-Edge Photo Gallery */}
          <div className="relative bg-slate-100">
            {venue.images.length >= 3 ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-1.5 h-[260px] sm:h-[340px] md:h-[400px]">
                <button
                  type="button"
                  onClick={() => openPhotoGallery(activeImage)}
                  className="md:col-span-7 relative w-full h-full min-h-0 overflow-hidden group block cursor-pointer"
                >
                  <img
                    src={venue.images[activeImage] || venue.images[0]}
                    alt={`${venue.name} ${venue.type} in ${venue.city}`}
                    className="block w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-slate-950/15 pointer-events-none" />
                </button>
                <div className="hidden md:grid md:col-span-5 grid-rows-2 gap-1.5 h-full min-h-0">
                  {venue.images.slice(1, 3).map((img: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => openPhotoGallery(idx + 1)}
                      className="relative w-full h-full min-h-0 overflow-hidden group block cursor-pointer"
                    >
                      <img
                        src={img}
                        alt={`${venue.name} view ${idx + 2}`}
                        className="block w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : venue.images.length === 2 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 h-[260px] sm:h-[330px] md:h-[380px]">
                {venue.images.map((img: string, idx: number) => (
                  <button key={idx} type="button" onClick={() => openPhotoGallery(idx)} className="relative w-full h-full min-h-0 overflow-hidden group block cursor-pointer">
                    <img
                      src={img}
                      alt={`${venue.name} view ${idx + 1}`}
                      className="block w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  </button>
                ))}
              </div>
            ) : venue.images.length === 1 ? (
              <button type="button" onClick={() => openPhotoGallery(0)} className="relative block w-full h-[260px] sm:h-[330px] md:h-[380px] overflow-hidden cursor-pointer group">
                <img
                  src={venue.images[0]}
                  alt={`${venue.name} ${venue.type} in ${venue.city}`}
                  className="block w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-slate-950/15 pointer-events-none" />
              </button>
            ) : (
              <div className="h-[200px] sm:h-[240px] flex flex-col items-center justify-center gap-3 bg-slate-100">
                <img src="/logo.jpg" alt="PartyDial" className="w-24 md:w-32 grayscale opacity-20" />
                <p className="text-slate-900/40 font-pd font-normal uppercase tracking-[0.25em] text-[10px] md:text-xs">No Photos Available</p>
              </div>
            )}

            {/* Top Floating Actions */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
              <Link
                href="/venues"
                prefetch={false}
                className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 bg-white/95 backdrop-blur-md rounded-full border border-slate-200/80 text-slate-800 text-xs font-medium hover:bg-white transition-all shadow-sm"
              >
                <ChevronLeft size={15} /> <span>Back</span>
              </Link>
              <div className="flex items-center gap-2 pointer-events-auto">
                {venue.images.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openPhotoGallery(0)}
                    className="px-3.5 py-2 bg-white/95 backdrop-blur-md rounded-full border border-slate-200/80 text-slate-800 text-xs font-medium hover:bg-white transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <ImageIcon size={14} /> <span>All Photos ({venue.images.length})</span>
                  </button>
                )}
                <button
                  onClick={handleShare}
                  className="p-2.5 bg-white/95 backdrop-blur-md rounded-full border border-slate-200/80 text-slate-700 hover:bg-white transition-all shadow-sm"
                  title="Share Venue"
                >
                  <Share2 size={16} />
                </button>
              </div>
            </div>

            {/* Mobile Carousel Arrows */}
            {venue.images.length > 1 && (
              <div className="md:hidden absolute inset-x-3 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-none z-20">
                <button onClick={prevImage} className="pointer-events-auto w-9 h-9 bg-white/95 rounded-full shadow border border-slate-200 flex items-center justify-center text-slate-700">
                  <ChevronLeft size={18} />
                </button>
                <button onClick={nextImage} className="pointer-events-auto w-9 h-9 bg-white/95 rounded-full shadow border border-slate-200 flex items-center justify-center text-slate-700">
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>

          {/* Flush Bottom Venue Details & Metrics Row */}
          <div className="p-5 sm:p-6 md:p-7 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* LEFT SIDE: Pills, Title & Location */}
            <div className="flex flex-col justify-center text-center sm:text-left min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 uppercase text-[10px] font-semibold tracking-wider border border-emerald-200/70">
                  <CheckCircle2 size={11} /> Verified
                </span>
                {venue.popular && (
                  <span className="bg-rose-50 text-rose-600 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 uppercase text-[10px] font-semibold tracking-wider border border-rose-200/70">
                    <Star size={11} className="fill-rose-500" /> Popular
                  </span>
                )}
                {venue.claimStatus?.toUpperCase() === 'CLAIMED' && (
                  <span className="bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-[10px] font-semibold border border-indigo-200/70">
                    Partner Managed
                  </span>
                )}
                {ratingStats.total > 0 ? (
                  <Link
                    href={`/venues/${paramId}/reviews`}
                    prefetch={false}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-[10px] font-semibold transition-colors"
                  >
                    <Star size={10} className="text-yellow-400 fill-yellow-400" /> {ratingStats.avg} ({ratingStats.total})
                  </Link>
                ) : (
                  <Link
                    href={`/venues/${paramId}/reviews`}
                    prefetch={false}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-[10px] font-semibold transition-colors"
                  >
                    <Star size={10} className="text-slate-500" /> Reviews
                  </Link>
                )}
                {String(venue.type || '')
                  .split(',')
                  .map((t: string) => t.trim())
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((cat: string) => (
                    <span
                      key={cat}
                      className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-[10px] font-medium"
                    >
                      {cat}
                    </span>
                  ))}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-[32px] font-pd font-bold text-slate-900 tracking-tight leading-snug mb-1.5">
                {venue.name}
              </h1>

              <div className="flex items-start justify-center sm:justify-start gap-1.5 text-slate-500 font-pd font-normal text-xs md:text-sm">
                <MapPin className="text-rose-500 shrink-0 mt-0.5" size={14} />
                <span className="leading-relaxed">{venue.location}</span>
              </div>
            </div>

            {/* RIGHT SIDE: Key Metrics + CTA Buttons */}
            {(() => {
              const vegVal = venue.price_per_plate_veg || (venue.pricePerPlate && venue.pricePerPlate !== 'N/A' ? venue.pricePerPlate : '');
              const vegNum = parseFloat(String(vegVal || '0')) || 0;
              const nonVegVal = venue.price_per_plate_nonveg || (venue.pricePerPlateNonVeg && venue.pricePerPlateNonVeg !== 'N/A' ? venue.pricePerPlateNonVeg : '');
              const nonVegNum = parseFloat(String(nonVegVal || '0')) || 0;

              return (
                <div className="flex flex-col items-stretch lg:items-end justify-center gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-100 pt-5 lg:pt-0 lg:pl-8">
                  <div className="flex items-center justify-around sm:justify-start gap-6 sm:gap-8">
                    <div className="flex flex-col gap-0.5 items-center sm:items-start">
                      <div className="flex items-center gap-1.5">
                        <Users size={13} className="text-indigo-500" />
                        <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">Guest Capacity</span>
                      </div>
                      <span className="text-sm md:text-base font-semibold text-slate-900">
                        {venue.capacity_min ? `Up to ${venue.capacity_max}` : venue.capacity}
                      </span>
                    </div>

                    <div className="h-8 w-px bg-slate-100" />

                    <div className="flex flex-col gap-0.5 items-center sm:items-start">
                      <div className="flex items-center gap-1.5">
                        <Utensils size={13} className="text-emerald-500" />
                        <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">Veg Plate</span>
                      </div>
                      <span className="text-sm md:text-base font-semibold text-slate-900">
                        {vegNum > 0 ? `₹${vegNum}` : 'On Request'}
                      </span>
                    </div>

                    {nonVegNum > 0 && (
                      <>
                        <div className="h-8 w-px bg-slate-100" />
                        <div className="flex flex-col gap-0.5 items-center sm:items-start">
                          <div className="flex items-center gap-1.5">
                            <Utensils size={13} className="text-rose-500" />
                            <span className="text-[10px] font-semibold uppercase text-slate-400 tracking-wider">Non-Veg Plate</span>
                          </div>
                          <span className="text-sm md:text-base font-semibold text-slate-900">
                            ₹{nonVegNum}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {venue.isPaid && (
                    <div className="flex flex-row items-center gap-2.5 w-full lg:w-auto">
                      <button
                        onClick={() => window.dispatchEvent(new CustomEvent('open-inquiry-popup', { detail: { venueId: id } }))}
                        className="flex-1 lg:w-[135px] px-3.5 py-2.5 bg-[#f43f5e] text-white text-xs font-semibold rounded-xl hover:bg-rose-600 transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                      >
                        <MessageSquare size={14} fill="white" /> <span>Get Quote</span>
                      </button>
                      <a
                        href={`tel:${venue.contactNumber}`}
                        className="flex-1 lg:w-[100px] px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                      >
                        <Phone size={14} className="shrink-0" /> <span>Call</span>
                      </a>
                      <a
                        href={`https://wa.me/${venue.contactNumber}?text=Hi, I am interested in ${venue.name} from PartyDial.`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 lg:w-[130px] px-3.5 py-2.5 bg-[#25D366] text-white text-xs font-semibold rounded-xl hover:bg-[#20b858] transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                      >
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Subtle Unclaimed Strip Below Card */}
        {venue?.claimStatus?.toUpperCase() === 'UNCLAIMED' && (
          <div className="mt-4 bg-white border border-slate-200/80 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-600">
              <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Info size={15} />
              </span>
              <span>
                <strong className="text-slate-900">Own this venue?</strong> Claim your listing to update pricing, add photos &amp; receive direct customer leads.
              </span>
            </div>
            <button
              onClick={() => {
                setClaimSuccessMessage('');
                setClaimFormData({
                  claimantName: '',
                  claimantRole: 'Owner',
                  phone: '',
                  email: '',
                  notes: ''
                });
                setIsClaimModalOpen(true);
              }}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              <span>Claim Venue</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </section>

      {/* QUICK SECTION JUMP BAR */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 px-3 py-2.5 shadow-sm flex items-center gap-2 overflow-x-auto hidden-scrollbar">
          <a href="#overview" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
            Overview
          </a>
          {validVideos.length > 0 && (
            <a href="#videos" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
              Videos ({validVideos.length})
            </a>
          )}
          <a href="#spaces" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
            Spaces ({venue.halls?.length || 1})
          </a>
          {venue.amenities && venue.amenities.length > 0 && (
            <a href="#amenities" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
              Amenities
            </a>
          )}
          {venue.packages && venue.packages.length > 0 && (
            <a href="#packages" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
              Packages
            </a>
          )}
          {venue.publicIntake && (
            <a href="#policies" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
              Pricing &amp; Policies
            </a>
          )}
          <a href="#location" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
            Location
          </a>
          <a href="#reviews" className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap transition-colors">
            Reviews ({ratingStats.total})
          </a>
          <Link href={`/venues/${paramId}/reviews`} prefetch={false} className="ml-auto px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-[#f43f5e] hover:bg-[#f43f5e] hover:text-white whitespace-nowrap transition-colors shrink-0">
            All Reviews Page
          </Link>
        </div>
      </section>

      {/* 2. MAIN CONTENT AREA */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-6 pb-16">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* LEFT CONTENT */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            
            {/* About Section */}
            <div id="overview" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
              <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 mb-4">About {venue.name}</h2>
              <p className="text-slate-700 font-pd font-normal leading-relaxed text-sm sm:text-base line-clamp-5 whitespace-pre-line">
                {venue.about}
              </p>
              {venue.about && venue.about.length > 250 && (
                <button 
                  type="button"
                  onClick={() => setIsAboutModalOpen(true)}
                  className="mt-4 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs sm:text-sm font-pd font-semibold text-slate-900 transition-colors cursor-pointer"
                >
                  Read full description
                </button>
              )}
            </div>

            {/* Venue Videos Section — rendered only when at least 1 valid YouTube link is available */}
            {validVideos.length > 0 && (
              <div id="videos" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
                <div className="flex items-center justify-between gap-4 mb-6">
                  <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900">Venue Videos</h2>
                  <Link href={`/venues/${paramId}/videos`} prefetch={false} className="group inline-flex items-center gap-1.5 text-xs font-pd font-semibold text-pd-purple hover:text-pd-red transition-colors whitespace-nowrap shrink-0">
                    All Videos ({validVideos.length}) <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
                <div className={`grid gap-5 ${validVideos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {validVideos.slice(0, 2).map((item: { url: string; videoId: string }, i: number) => (
                    <VenueVideoCard
                      key={`${item.videoId}-${i}`}
                      videoId={item.videoId}
                      url={item.url}
                      venueName={venue.name}
                      index={i}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Hall / Capacity Details */}
            <div id="spaces" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
               <div className="flex items-center justify-between gap-4 mb-6">
                 <div>
                   <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900">Available Spaces</h2>
                   <p className="text-xs text-slate-500 mt-1">Halls, lawns, and indoor/outdoor capacity breakdown</p>
                 </div>
                 {venue.halls?.filter((h: any) => h.image).length > 0 && (
                   <button 
                     type="button"
                     onClick={() => {
                       setActiveSpaceImageIndex(0);
                       setIsSpaceGalleryOpen(true);
                     }} 
                     className="text-xs text-pd-pink font-pd font-semibold hover:underline flex items-center gap-1.5 bg-rose-50 px-3.5 py-2 rounded-full shrink-0 cursor-pointer"
                   >
                     <ImageIcon size={14} /> View Space Photos
                   </button>
                 )}
               </div>
               <div className="space-y-3">
                 {venue.halls.map((hall: any, i: number) => (
                   <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between py-4 px-5 bg-slate-50/70 rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-all">
                      <div className="flex flex-1 items-start gap-4 mb-3 sm:mb-0">
                        {hall.image ? (
                          <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200 shadow-sm">
                             <img src={hall.image} alt={hall.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-xl shrink-0 bg-white border border-slate-200 flex items-center justify-center shadow-sm">
                             <ImageIcon size={24} className="text-slate-300" />
                          </div>
                        )}
                        <div className="flex-1 pr-4">
                          <h4 className="text-base font-pd font-semibold text-slate-900 mb-0.5 leading-tight">{hall.name}</h4>
                          <p className="text-slate-500 text-[11px] font-pd font-medium uppercase tracking-wider mb-1">{hall.area}</p>
                          {hall.description && (
                            <p className="text-slate-500 text-xs leading-relaxed max-w-md line-clamp-2">
                               {hall.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[#f43f5e] font-pd font-semibold text-sm border-t sm:border-t-0 border-slate-200/70 pt-3 sm:pt-0 mt-2 sm:mt-0 shrink-0">
                        <Users size={16} /> <span>{hall.capacity}</span>
                      </div>
                   </div>
                 ))}
               </div>
            </div>

            {/* Amenities Section */}
            {venue.amenities && venue.amenities.length > 0 && (
              <div id="amenities" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
                <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 mb-6">What This Place Offers</h2>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3.5 gap-x-8">
                   {venue.amenities.slice(0, 8).map((amenity: any, i: number) => (
                     <div key={i} className="flex items-center gap-3.5 py-1.5 text-slate-800">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 shrink-0 [&>svg]:w-[20px] [&>svg]:h-[20px]">
                          {amenity.icon}
                        </div>
                        <span className="text-sm sm:text-base font-pd font-normal">{amenity.name}</span>
                     </div>
                   ))}
                </div>
                {venue.amenities.length > 8 && (
                   <button 
                     type="button"
                     onClick={() => setIsAmenitiesModalOpen(true)}
                     className="mt-6 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl text-xs sm:text-sm font-pd font-semibold text-slate-900 transition-colors cursor-pointer"
                   >
                     Show all {venue.amenities.length} amenities
                   </button>
                )}
              </div>
            )}
 
            {/* Custom Packages Section */}
            {venue.packages && venue.packages.length > 0 && (
               <div id="packages" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
                  <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 mb-6">Special Packages</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                     {venue.packages.map((pkg: any, i: number) => (
                        <div 
                           key={i}
                           className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200/80 hover:border-rose-200 transition-all"
                        >
                           <div className="flex justify-between items-start gap-3 mb-3">
                              <h4 className="text-base font-pd font-semibold text-slate-900 leading-snug">{pkg.name}</h4>
                              <div className="text-[#f43f5e] font-pd font-bold text-lg whitespace-nowrap">
                                 ₹{pkg.price}
                              </div>
                           </div>
                           <p className="text-xs font-pd font-normal text-slate-600 leading-relaxed">
                              {pkg.desc}
                           </p>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {/* Verified Venue Booking Rules, Pricing Guide & Policies (from Admin Paid Venue Intake) */}
            {venue.publicIntake && (
               <div id="policies" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6 scroll-mt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                     <div>
                        <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900">
                           Booking Guide, Minimums &amp; Policies
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                           Verified booking terms, capacity rules, and pricing policies curated for guests
                        </p>
                     </div>
                     {venue.publicIntake.facilities?.rateCardUrl && (
                        <a
                           href={venue.publicIntake.facilities.rateCardUrl}
                           target="_blank"
                           rel="noreferrer"
                           className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-pd-pink transition-colors"
                        >
                           View Official Menu / Rate Card <ArrowRight size={14} />
                        </a>
                     )}
                  </div>

                  {/* Plain Minimum Guarantee Notices */}
                  {Array.isArray(venue.publicIntake.guaranteeNotices) && venue.publicIntake.guaranteeNotices.length > 0 && (
                     <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-5 space-y-2">
                        <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
                           <Info size={18} className="text-amber-600 shrink-0" />
                           <span>Important Minimum & Booking Rules</span>
                        </div>
                        <ul className="space-y-1.5 pl-6 list-disc text-sm text-amber-950">
                           {venue.publicIntake.guaranteeNotices.map((notice: string, idx: number) => (
                              <li key={idx}>{notice}</li>
                           ))}
                        </ul>
                     </div>
                  )}

                  {/* Party Categories & Category-Wise Overrides */}
                  {venue.publicIntake.partyCategories && (
                     <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <h3 className="text-base font-semibold text-slate-900">Party Categories Hosted</h3>
                           {venue.publicIntake.partyCategories.mostPopularCategory && (
                              <span className="px-3 py-1 rounded-full bg-pink-50 text-pd-pink text-xs font-medium border border-pink-100">
                                 Most Popular: {venue.publicIntake.partyCategories.mostPopularCategory}
                              </span>
                           )}
                        </div>

                        {Array.isArray(venue.publicIntake.partyCategories.allowedCategories) &&
                           venue.publicIntake.partyCategories.allowedCategories.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                 {venue.publicIntake.partyCategories.allowedCategories.map((cat: string) => (
                                    <span
                                       key={cat}
                                       className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                                    >
                                       {cat}
                                    </span>
                                 ))}
                              </div>
                           )}

                        {venue.publicIntake.partyCategories.dayTimeLimits && (
                           <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
                              <span className="font-semibold text-slate-800">Day / Time Restrictions: </span>
                              {venue.publicIntake.partyCategories.dayTimeLimits}
                           </p>
                        )}

                        {Array.isArray(venue.publicIntake.partyCategories.disallowedCategories) &&
                           venue.publicIntake.partyCategories.disallowedCategories.length > 0 && (
                              <div className="text-xs text-rose-700 bg-rose-50/70 border border-rose-100 rounded-xl p-3">
                                 <span className="font-semibold">Not Permitted: </span>
                                 {venue.publicIntake.partyCategories.disallowedCategories.join(', ')}
                                 {venue.publicIntake.partyCategories.disallowedReason
                                    ? ` — ${venue.publicIntake.partyCategories.disallowedReason}`
                                    : ''}
                              </div>
                           )}

                        {Array.isArray(venue.publicIntake.partyCategories.categoryRules) &&
                           venue.publicIntake.partyCategories.categoryRules.length > 0 && (
                              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                                 <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Category-Specific Rules & Minimums
                                 </h4>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {venue.publicIntake.partyCategories.categoryRules.map((rule: any, idx: number) => (
                                       <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                                          <div className="flex items-center justify-between gap-2">
                                             <span className="text-sm font-semibold text-slate-900">{rule.category}</span>
                                             {rule.exclusiveBookingCompulsory ? (
                                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                                                   Exclusive: ₹{rule.exclusiveFlatCharge || 'Quote'}
                                                </span>
                                             ) : rule.minimumGuests ? (
                                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                                                   Min {rule.minimumGuests} Guests
                                                </span>
                                             ) : null}
                                          </div>
                                          {rule.notice && <p className="text-xs text-amber-800 font-medium">{rule.notice}</p>}
                                          {rule.minimumSpend && (
                                             <p className="text-xs text-slate-600">Minimum Spend: ₹{rule.minimumSpend}</p>
                                          )}
                                          {rule.customRuleSummary && (
                                             <p className="text-xs text-slate-600">{rule.customRuleSummary}</p>
                                          )}
                                       </div>
                                    ))}
                                 </div>
                              </div>
                           )}
                     </div>
                  )}

                  {/* Minimum Requirements & Full Resort / Small Group Rules */}
                  {venue.publicIntake.minimumRequirements && (
                     <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
                        <h3 className="text-base font-semibold text-slate-900">Minimum Booking Requirements</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
                           {venue.publicIntake.minimumRequirements.minimumGuests && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-400">Min Guests</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    {venue.publicIntake.minimumRequirements.minimumGuests} Pax
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.minimumSpend && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-400">Min Spend</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    ₹{venue.publicIntake.minimumRequirements.minimumSpend}
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.minimumBookingHours && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-400">Min Duration</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    {venue.publicIntake.minimumRequirements.minimumBookingHours} Hours
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.minimumLeadTimeDays && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-400">Advance Booking</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    {venue.publicIntake.minimumRequirements.minimumLeadTimeDays} Days Prior
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.minimumNights && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-400">Min Nights</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    {venue.publicIntake.minimumRequirements.minimumNights} Nights
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.fullResortBooking && (
                              <div className="p-3 rounded-xl bg-purple-50 border border-purple-100 col-span-2">
                                 <p className="text-purple-700 font-medium">Full Resort Buyout</p>
                                 <p className="font-semibold text-purple-950 text-sm mt-0.5">
                                    Min {venue.publicIntake.minimumRequirements.minimumRooms || 'All'} Rooms
                                    {venue.publicIntake.minimumRequirements.fullResortInclusivePrice
                                       ? ` • ₹${venue.publicIntake.minimumRequirements.fullResortInclusivePrice}`
                                       : ''}
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.minimumRequirements.acceptsSmallGroups && (
                              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 col-span-2">
                                 <p className="text-emerald-700 font-medium">Small Group Bookings Welcome</p>
                                 <p className="font-semibold text-emerald-950 text-sm mt-0.5">
                                    {venue.publicIntake.minimumRequirements.smallGroupPrice
                                       ? `From ₹${venue.publicIntake.minimumRequirements.smallGroupPrice} (${venue.publicIntake.minimumRequirements.smallGroupPricingMode || 'Package'})`
                                       : venue.publicIntake.minimumRequirements.smallGroupPricingMode || 'Available on request'}
                                 </p>
                              </div>
                           )}
                        </div>
                     </div>
                  )}

                  {/* Pricing Display — Hide Guest Slabs when Exclusive Booking is Compulsory */}
                  {venue.publicIntake.pricingDisplay && (
                     <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <h3 className="text-base font-semibold text-slate-900">Transparent Pricing Breakdown</h3>
                           {venue.publicIntake.pricingDisplay.taxMode && (
                              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                                 Taxes: {venue.publicIntake.pricingDisplay.taxMode}
                              </span>
                           )}
                        </div>

                        {venue.publicIntake.pricingDisplay.hideGuestSlabs ? (
                           <div className="p-5 rounded-xl bg-purple-50/80 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div>
                                 <p className="text-xs font-semibold uppercase tracking-wider text-purple-700">
                                    Exclusive Full-Venue Pricing
                                 </p>
                                 <p className="text-sm text-purple-950 mt-1">
                                    This venue is booked exclusively as a flat buyout rather than per-slab guest tiers.
                                 </p>
                              </div>
                              <div className="text-2xl font-bold text-purple-950 shrink-0">
                                 {venue.publicIntake.pricingDisplay.exclusiveFlatPrice
                                    ? `₹${venue.publicIntake.pricingDisplay.exclusiveFlatPrice}`
                                    : 'Custom Flat Quote'}
                              </div>
                           </div>
                        ) : (
                           Array.isArray(venue.publicIntake.pricingDisplay.rateTable) &&
                           venue.publicIntake.pricingDisplay.rateTable.length > 0 && (
                              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                                 <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider">
                                       <tr>
                                          <th className="px-4 py-3 font-semibold">Guest Slab</th>
                                          <th className="px-4 py-3 font-semibold">Weekday</th>
                                          <th className="px-4 py-3 font-semibold">Weekend</th>
                                          <th className="px-4 py-3 font-semibold">Peak Season</th>
                                          <th className="px-4 py-3 font-semibold">Off-Season</th>
                                       </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                       {venue.publicIntake.pricingDisplay.rateTable.map((row: any, idx: number) => (
                                          <tr key={idx} className="hover:bg-slate-50/60">
                                             <td className="px-4 py-3 font-medium text-slate-900">{row.slab}</td>
                                             <td className="px-4 py-3 text-slate-700">{row.weekday || '—'}</td>
                                             <td className="px-4 py-3 text-slate-700">{row.weekend || '—'}</td>
                                             <td className="px-4 py-3 text-slate-700">{row.peak || '—'}</td>
                                             <td className="px-4 py-3 text-slate-700">{row.offSeason || '—'}</td>
                                          </tr>
                                       ))}
                                    </tbody>
                                 </table>
                              </div>
                           )
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                           {venue.publicIntake.pricingDisplay.vegRate && (
                              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                                 <p className="text-emerald-700">Veg Menu</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    ₹{venue.publicIntake.pricingDisplay.vegRate} / plate
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.pricingDisplay.nonVegRate && (
                              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                                 <p className="text-rose-700">Non-Veg Menu</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    ₹{venue.publicIntake.pricingDisplay.nonVegRate} / plate
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.pricingDisplay.jainRate && (
                              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                                 <p className="text-amber-700">Jain Menu</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    ₹{venue.publicIntake.pricingDisplay.jainRate} / plate
                                 </p>
                              </div>
                           )}
                           {venue.publicIntake.pricingDisplay.extraGuestCharge && (
                              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                 <p className="text-slate-500">Extra Guest Charge</p>
                                 <p className="font-semibold text-slate-900 text-sm mt-0.5">
                                    ₹{venue.publicIntake.pricingDisplay.extraGuestCharge} / head
                                 </p>
                              </div>
                           )}
                        </div>

                        {(venue.publicIntake.pricingDisplay.rentalAndCateringMode ||
                           venue.publicIntake.pricingDisplay.discountsOffer) && (
                           <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
                              {venue.publicIntake.pricingDisplay.rentalAndCateringMode && (
                                 <span>
                                    <strong className="text-slate-800">Billing Model:</strong>{' '}
                                    {venue.publicIntake.pricingDisplay.rentalAndCateringMode}
                                 </span>
                              )}
                              {venue.publicIntake.pricingDisplay.discountsOffer && (
                                 <span className="text-emerald-700 font-medium">
                                    Offer: {venue.publicIntake.pricingDisplay.discountsOffer}
                                 </span>
                              )}
                           </div>
                        )}
                     </div>
                  )}

                  {/* Detailed Spaces & Slot Timings */}
                  {Array.isArray(venue.publicIntake.spaces) && venue.publicIntake.spaces.length > 0 && (
                     <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
                        <h3 className="text-base font-semibold text-slate-900">Space Layouts & Event Timings</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           {venue.publicIntake.spaces.map((sp: any, idx: number) => (
                              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                                 <div className="flex items-start justify-between gap-2">
                                    <div>
                                       <h4 className="font-semibold text-slate-900 text-sm">{sp.name || `Space ${idx + 1}`}</h4>
                                       <p className="text-xs text-slate-500">
                                          {[sp.setting, sp.ac ? 'AC' : 'Non-AC', sp.coverType].filter(Boolean).join(' • ')}
                                       </p>
                                    </div>
                                    {sp.closingTime && (
                                       <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                          Closes {sp.closingTime}
                                       </span>
                                    )}
                                 </div>
                                 <div className="grid grid-cols-3 gap-2 text-[11px] text-center">
                                    <div className="bg-white rounded-lg p-2 border border-slate-100">
                                       <p className="text-slate-400">Floating</p>
                                       <p className="font-semibold text-slate-800">{sp.floatingMin || 0}–{sp.floatingMax || '—'}</p>
                                    </div>
                                    <div className="bg-white rounded-lg p-2 border border-slate-100">
                                       <p className="text-slate-400">Banquet</p>
                                       <p className="font-semibold text-slate-800">{sp.banquetMin || 0}–{sp.banquetMax || '—'}</p>
                                    </div>
                                    <div className="bg-white rounded-lg p-2 border border-slate-100">
                                       <p className="text-slate-400">Theatre</p>
                                       <p className="font-semibold text-slate-800">{sp.theatreMin || 0}–{sp.theatreMax || '—'}</p>
                                    </div>
                                 </div>
                                 {Array.isArray(sp.slots) && sp.slots.length > 0 && (
                                    <div className="text-xs text-slate-600 space-y-1 pt-1">
                                       {sp.slots.map((sl: any, sIdx: number) => (
                                          <div key={sIdx} className="flex justify-between">
                                             <span className="font-medium text-slate-700">{sl.slot}</span>
                                             <span>{sl.start || '—'} to {sl.end || '—'}</span>
                                          </div>
                                       ))}
                                    </div>
                                 )}
                                 <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 pt-1">
                                    {sp.musicCutoff && <span>Music Cutoff: {sp.musicCutoff}</span>}
                                    {sp.extraHourCharge && <span>Extra Hour: ₹{sp.extraHourCharge}</span>}
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}

                  {/* Food, Alcohol & Vendor Policies + Payment & Cancellation */}
                  {(venue.publicIntake.foodAlcoholVendors || venue.publicIntake.paymentTerms || venue.publicIntake.facilities) && (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {venue.publicIntake.foodAlcoholVendors && (
                           <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3 text-xs text-slate-700">
                              <h3 className="text-base font-semibold text-slate-900">Food, Alcohol & Vendor Policies</h3>
                              <div className="space-y-2">
                                 {venue.publicIntake.foodAlcoholVendors.cateringPolicy && (
                                    <p>
                                       <strong className="text-slate-900">Catering:</strong>{' '}
                                       {venue.publicIntake.foodAlcoholVendors.cateringPolicy}
                                       {venue.publicIntake.foodAlcoholVendors.outsideCateringFeePerPlate
                                          ? ` (Outside fee: ₹${venue.publicIntake.foodAlcoholVendors.outsideCateringFeePerPlate}/plate)`
                                          : ''}
                                    </p>
                                 )}
                                 {venue.publicIntake.foodAlcoholVendors.alcoholPolicy && (
                                    <p>
                                       <strong className="text-slate-900">Alcohol:</strong>{' '}
                                       {venue.publicIntake.foodAlcoholVendors.alcoholPolicy}
                                       {venue.publicIntake.foodAlcoholVendors.byobCorkageFee
                                          ? ` (Corkage: ₹${venue.publicIntake.foodAlcoholVendors.byobCorkageFee})`
                                          : ''}
                                    </p>
                                 )}
                                 {venue.publicIntake.foodAlcoholVendors.decorPolicy && (
                                    <p>
                                       <strong className="text-slate-900">Decor:</strong>{' '}
                                       {venue.publicIntake.foodAlcoholVendors.decorPolicy}
                                       {venue.publicIntake.foodAlcoholVendors.outsideDecorFee
                                          ? ` (Outside fee: ₹${venue.publicIntake.foodAlcoholVendors.outsideDecorFee})`
                                          : ''}
                                    </p>
                                 )}
                                 <p>
                                    <strong className="text-slate-900">DJ & Sound:</strong>{' '}
                                    {venue.publicIntake.foodAlcoholVendors.djAllowed ? 'Allowed' : 'Not Allowed'}
                                    {venue.publicIntake.foodAlcoholVendors.musicTimeLimit
                                       ? ` (Until ${venue.publicIntake.foodAlcoholVendors.musicTimeLimit})`
                                       : ''}
                                 </p>
                                 <div className="flex flex-wrap gap-2 pt-2">
                                    <span className={`px-2.5 py-1 rounded-full border ${venue.publicIntake.foodAlcoholVendors.fireworksAllowed ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                                       Fireworks: {venue.publicIntake.foodAlcoholVendors.fireworksAllowed ? 'Yes' : 'No'}
                                    </span>
                                    <span className={`px-2.5 py-1 rounded-full border ${venue.publicIntake.foodAlcoholVendors.coldPyroAllowed ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                                       Cold Pyro: {venue.publicIntake.foodAlcoholVendors.coldPyroAllowed ? 'Yes' : 'No'}
                                    </span>
                                    <span className={`px-2.5 py-1 rounded-full border ${venue.publicIntake.foodAlcoholVendors.baraatAllowed ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                                       Baraat: {venue.publicIntake.foodAlcoholVendors.baraatAllowed ? 'Yes' : 'No'}
                                    </span>
                                 </div>
                              </div>
                           </div>
                        )}

                        {(venue.publicIntake.paymentTerms || venue.publicIntake.facilities) && (
                           <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3 text-xs text-slate-700">
                              <h3 className="text-base font-semibold text-slate-900">Payment, Cancellation & House Rules</h3>
                              {venue.publicIntake.paymentTerms && (
                                 <div className="space-y-1.5">
                                    {venue.publicIntake.paymentTerms.tokenAmount && (
                                       <p>
                                          <strong className="text-slate-900">Booking Advance:</strong>{' '}
                                          {venue.publicIntake.paymentTerms.tokenAmount}
                                          {venue.publicIntake.paymentTerms.tokenType === 'percent' ? '%' : ' ₹'}
                                       </p>
                                    )}
                                    {venue.publicIntake.paymentTerms.securityDepositAmount && (
                                       <p>
                                          <strong className="text-slate-900">Security Deposit:</strong>{' '}
                                          ₹{venue.publicIntake.paymentTerms.securityDepositAmount}
                                          {venue.publicIntake.paymentTerms.securityDepositRefundDays
                                             ? ` (Refunded in ${venue.publicIntake.paymentTerms.securityDepositRefundDays} days)`
                                             : ''}
                                       </p>
                                    )}
                                    {venue.publicIntake.paymentTerms.reschedulingRules && (
                                       <p>
                                          <strong className="text-slate-900">Rescheduling:</strong>{' '}
                                          {venue.publicIntake.paymentTerms.reschedulingRules}
                                       </p>
                                    )}
                                    {Array.isArray(venue.publicIntake.paymentTerms.cancellationSlabs) &&
                                       venue.publicIntake.paymentTerms.cancellationSlabs.length > 0 && (
                                          <div className="pt-1">
                                             <strong className="text-slate-900 block mb-1">Cancellation Refunds:</strong>
                                             <div className="grid grid-cols-2 gap-1.5">
                                                {venue.publicIntake.paymentTerms.cancellationSlabs.map((cs: any, idx: number) => (
                                                   <div key={idx} className="bg-slate-50 px-2.5 py-1.5 rounded border border-slate-100 flex justify-between">
                                                      <span>{cs.window}</span>
                                                      <span className="font-semibold text-slate-900">{cs.refundPercent || '0'}%</span>
                                                   </div>
                                                ))}
                                             </div>
                                          </div>
                                       )}
                                 </div>
                              )}
                              {venue.publicIntake.facilities && (
                                 <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                                    {venue.publicIntake.facilities.parkingCars && (
                                       <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                          Car Parking: {venue.publicIntake.facilities.parkingCars}
                                       </span>
                                    )}
                                    {venue.publicIntake.facilities.roomsCount && (
                                       <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                          Rooms: {venue.publicIntake.facilities.roomsCount}
                                       </span>
                                    )}
                                    {venue.publicIntake.facilities.siteVisitTimings && (
                                       <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                          Site Visits: {venue.publicIntake.facilities.siteVisitTimings}
                                       </span>
                                    )}
                                    <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                       Outside Cake: {venue.publicIntake.facilities.outsideCakeAllowed ? 'Allowed' : 'No'}
                                    </span>
                                    <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                       Smoking: {venue.publicIntake.facilities.smokingAllowed ? 'Allowed' : 'No'}
                                    </span>
                                    <span className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200">
                                       Pets: {venue.publicIntake.facilities.petsAllowed ? 'Allowed' : 'No'}
                                    </span>
                                 </div>
                              )}
                           </div>
                        )}
                     </div>
                  )}
               </div>
            )}



             {/* Location & Map */}
            <div id="location" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900">Location &amp; Map</h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPin size={14} className="text-rose-500 shrink-0" />
                    <span>{venue.location}</span>
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.name + ' ' + (venue.landmark || venue.location || venue.city))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors shrink-0 self-start sm:self-auto"
                >
                  Open in Google Maps <ArrowRight size={13} />
                </a>
              </div>
               <div className="w-full h-72 sm:h-80 bg-slate-100 rounded-2xl overflow-hidden relative border border-slate-200/80">
                 <iframe 
                   src={`https://maps.google.com/maps?q=${encodeURIComponent(venue.name + ' ' + (venue.landmark || venue.location || venue.city))}&output=embed`}
                   title={`${venue.name} location map`}
                   className="w-full h-full border-0"
                   allowFullScreen
                   loading="lazy"
                   referrerPolicy="no-referrer-when-downgrade"
                 ></iframe>
              </div>
            </div>

            {/* Reviews Section */}
            <div id="reviews" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm scroll-mt-6">
               <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                 <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 flex items-center gap-2">
                   <Star className="fill-yellow-400 text-yellow-400" size={20} />
                   Guest Reviews &amp; Ratings
                 </h2>
                 <Link
                   href={`/venues/${paramId}/reviews`}
                   prefetch={false}
                   className="group inline-flex items-center gap-1.5 text-xs font-pd font-semibold text-pd-purple hover:text-pd-red transition-colors whitespace-nowrap"
                 >
                   All Reviews Page <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                 </Link>
               </div>

               <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200/70 mb-8">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    {/* Left: Overall Rating */}
                    <div className="text-center md:border-r border-slate-200 md:pr-8 min-w-[160px]">
                       <p className="text-[10px] font-pd font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1.5">Overall Rating</p>
                       <h3 className="text-4xl sm:text-5xl font-pd font-bold text-slate-900 mb-1.5 tracking-tight">{ratingStats.avg}</h3>
                       <div className="flex justify-center gap-1 mb-1.5">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} className={i < Math.round(Number(ratingStats.avg)) ? "text-yellow-400 fill-yellow-400" : "text-slate-200 fill-slate-100"} />
                          ))}
                       </div>
                       <p className="text-xs font-pd text-slate-500">Based on {ratingStats.total} Reviews</p>
                    </div>
                    
                    {/* Middle: Rating Breakdown */}
                    <div className="flex-1 w-full space-y-2">
                       {ratingStats.breakdown.map((count, i) => {
                         const pct = ratingStats.total > 0 ? (count / ratingStats.total) * 100 : 0;
                         return (
                           <div key={i} className="flex items-center gap-3">
                             <span className="text-xs font-pd text-slate-600 w-11 whitespace-nowrap">{5 - i} Star</span>
                             <div className="flex-1 h-2 bg-slate-200/70 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.8, ease: "easeOut" }}
                                  className="h-full bg-yellow-400 rounded-full"
                                ></motion.div>
                             </div>
                             <span className="text-xs font-pd text-slate-600 w-5 text-right">{count}</span>
                           </div>
                         );
                       })}
                    </div>

                    {/* Right: Write Review Button */}
                    <div className="flex items-center justify-center md:pl-2">
                       <button 
                         type="button"
                         onClick={(e) => {
                            e.preventDefault();
                            if (!isLoggedIn) {
                               router.push('?login=true', { scroll: false });
                            } else {
                               const existingReview = reviews.find((r: any) => r.userEmail === currentUserEmail);
                               if (existingReview) {
                                  setNewReview({
                                    name: existingReview.userName,
                                    email: existingReview.userEmail,
                                    rating: existingReview.rating,
                                    comment: existingReview.comment
                                  });
                               }
                               setIsReviewModalOpen(true);
                            }
                         }}
                         className="px-6 py-3 bg-[#f43f5e] text-white text-xs font-pd font-semibold rounded-xl shadow-md shadow-[#f43f5e]/20 hover:bg-rose-600 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                       >
                         {reviews.some((r: any) => r.userEmail === currentUserEmail) ? 'Edit Review' : 'Write a Review'}
                       </button>
                    </div>
                  </div>
               </div>

                {sortedReviews.length > 0 && (
                  <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                     {sortedReviews.slice(0, 4).map((review, i) => (
                        <div key={i} className="flex flex-col border border-slate-200/80 rounded-2xl p-5 bg-white">
                           <div className="flex items-center justify-between gap-3 mb-3">
                              <div className="flex items-center gap-3 min-w-0">
                                 <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-white text-sm font-pd font-semibold uppercase shrink-0">
                                    {(review.userName || 'A').charAt(0)}
                                 </div>
                                 <div className="min-w-0">
                                    <span className="text-sm font-pd font-semibold text-slate-900 leading-tight block truncate">{review.userName}</span>
                                    <span className="text-xs font-pd text-slate-500">{new Date(review.$createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                                 </div>
                              </div>
                              <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60 shrink-0">
                                <Star size={11} className="text-amber-500 fill-amber-500" />
                                <span className="text-xs font-bold text-slate-900">{review.rating}</span>
                              </div>
                           </div>
                           
                           <p className="text-sm font-pd text-slate-700 leading-relaxed line-clamp-3">
                             &quot;{review.comment}&quot;
                           </p>

                           {review.comment && review.comment.length > 120 && (
                             <Link 
                               href={`/venues/${paramId}/reviews`}
                               prefetch={false}
                               className="text-slate-900 font-pd font-semibold text-xs underline mt-2 self-start hover:text-pd-pink transition-colors"
                             >
                               Read more
                             </Link>
                           )}
                           
                           {review.vendorReply && (
                             <div className="mt-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                               <span className="text-[10px] font-pd font-semibold text-slate-900 uppercase tracking-wider block mb-1">Host&apos;s reply</span>
                               <p className="text-xs font-pd text-slate-600 leading-relaxed italic">
                                 &quot;{review.vendorReply}&quot;
                               </p>
                             </div>
                           )}
                        </div>
                     ))}
                  </div>
                )}
                
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/venues/${paramId}/reviews`}
                    prefetch={false}
                    className="px-5 py-2.5 bg-white border border-slate-900 hover:bg-slate-50 rounded-xl text-xs sm:text-sm font-pd font-semibold text-slate-900 transition-colors inline-flex items-center gap-2"
                  >
                    {sortedReviews.length > 0
                      ? `Read all ${sortedReviews.length} reviews`
                      : 'View venue reviews page'}
                    <ArrowRight size={15} />
                  </Link>
                </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR (Sticky Form) */}
          <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0">
            <div className="sticky top-6 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-[0_16px_40px_rgba(15,23,42,0.06)] overflow-hidden relative">
               {/* Subtle Brand Top Accent */}
               <div className="absolute top-0 left-0 w-full h-1.5 bg-[#f43f5e] bg-gradient-to-r from-[#ff4b5c] via-[#e34ba9] to-[#8b4dcc]"></div>
               
               <div className="text-center mb-5 pb-4 border-b border-slate-100">
                  <div className="inline-flex items-center gap-1.5 bg-pink-50 text-pd-pink border border-pink-100 px-3 py-1 rounded-full text-[11px] font-medium mb-2.5">
                    <CheckCircle2 size={13} /> Direct Lead Contact
                  </div>
                  <h3 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 tracking-tight leading-snug">
                    Get Free Customized Quotes
                  </h3>
                  <p className="text-slate-500 text-xs mt-1">Zero brokerage &bull; Direct venue rates</p>
               </div>

               <form className="space-y-3.5" onSubmit={handleLeadSubmit}>
                  <div className="space-y-1">
                     <label className="text-xs font-medium text-slate-600 block">Full Name</label>
                     <div className="relative group">
                       <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-pd-purple transition-colors pointer-events-none" />
                       <input 
                           required
                           type="text" 
                           placeholder="Enter your name" 
                           value={formData.name}
                           readOnly={isLoggedIn && !!formData.name}
                           onChange={(e) => setFormData({...formData, name: e.target.value})}
                           className={`w-full h-11 pl-10 pr-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all placeholder:text-slate-400 ${isLoggedIn && formData.name ? 'opacity-65 cursor-not-allowed' : ''}`} 
                       />
                     </div>
                  </div>

                  <div className="space-y-1">
                     <label className="text-xs font-medium text-slate-600 block">Email Address</label>
                     <div className="relative group">
                       <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-pd-purple transition-colors pointer-events-none" />
                       <input 
                           required
                           type="email" 
                           placeholder="your@email.com" 
                           value={formData.email}
                           readOnly={isLoggedIn && !!formData.email}
                           onChange={(e) => setFormData({...formData, email: e.target.value})}
                           className={`w-full h-11 pl-10 pr-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all placeholder:text-slate-400 ${isLoggedIn && formData.email ? 'opacity-65 cursor-not-allowed' : ''}`} 
                       />
                     </div>
                  </div>

                  <div className="space-y-1">
                     <label className="text-xs font-medium text-slate-600 block">Phone Number</label>
                     <div className="relative group">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none z-10">
                           <span className="text-sm font-medium text-slate-700 shrink-0">+91</span>
                           <div className="w-px h-4 bg-slate-300 mx-2.5"></div>
                        </div>
                        <input 
                          required 
                          type="tel" 
                          name="phone"
                          value={formData.phone}
                          readOnly={isLoggedIn && !!formData.phone}
                          maxLength={11}
                          onChange={(e) => {
                            if (isLoggedIn && formData.phone) return;
                            let val = e.target.value.replace(/\D/g, '');
                            if (val.length > 10) val = val.slice(0, 10);
                            let formatted = val;
                            if (val.length > 5) {
                               formatted = val.slice(0, 5) + ' ' + val.slice(5);
                            }
                            setFormData({...formData, phone: formatted});
                          }}
                          placeholder="10-digit mobile number" 
                          className={`w-full h-11 pl-[4.25rem] pr-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all placeholder:text-slate-400 ${isLoggedIn && formData.phone ? 'opacity-65 cursor-not-allowed' : ''}`} 
                        />
                     </div>
                  </div>

                  <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600 block">Event Type</label>
                      <div className="relative group">
                         <PartyPopper size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-pd-purple transition-colors pointer-events-none" />
                         <select 
                             required
                             value={formData.eventType}
                             onChange={(e) => setFormData({...formData, eventType: e.target.value})}
                             className="w-full h-11 pl-10 pr-9 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all appearance-none cursor-pointer"
                         >
                             <option value="" disabled>Select Event Type</option>
                             <option value="Birthday Party">Birthday Party</option>
                             <option value="Wedding Events">Wedding Events</option>
                             <option value="Pre-Wedding Events">Pre-Wedding Events</option>
                             <option value="Anniversary Party">Anniversary Party</option>
                             <option value="Corporate Events">Corporate Events</option>
                             <option value="Kitty Party">Kitty Party</option>
                             <option value="Family Functions">Family Functions</option>
                             <option value="Festival Parties">Festival Parties</option>
                             <option value="Social Gatherings">Social Gatherings</option>
                             <option value="Kids Parties">Kids Parties</option>
                             <option value="Bachelor / Bachelorette Party">Bachelor / Bachelorette Party</option>
                             <option value="Housewarming Party">Housewarming Party</option>
                             <option value="Baby Shower">Baby Shower</option>
                             <option value="Engagement Ceremony">Engagement Ceremony</option>
                             <option value="Entertainment / Theme Parties">Entertainment / Theme Parties</option>
                         </select>
                         <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
                      </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                     <div className="space-y-1">
                         <label className="text-xs font-medium text-slate-600 block">Guests</label>
                         <div className="relative group">
                            <select 
                                required
                                value={formData.guests}
                                onChange={(e) => setFormData({...formData, guests: e.target.value})}
                                className="w-full h-11 pl-3.5 pr-8 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all appearance-none cursor-pointer" 
                            >
                                <option value="" disabled>Select Size</option>
                                <option value="0-50">0–50</option>
                                <option value="50-100">50–100</option>
                                <option value="100-200">100–200</option>
                                <option value="200-500">200–500</option>
                                <option value="500-1000">500–1000</option>
                                <option value="1000-2000">1000–2000</option>
                                <option value="2000-5000">2000–5000</option>
                                <option value="5000+">5000+</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={15} />
                         </div>
                     </div>

                     <div className="space-y-1">
                         <label className="text-xs font-medium text-slate-600 block">Event Date</label>
                         <input 
                             required
                             type="date" 
                             value={formData.eventDate}
                             onChange={(e) => setFormData({...formData, eventDate: e.target.value})}
                             min={new Date().toISOString().split('T')[0]}
                             className="w-full h-11 px-3 bg-slate-50/80 border border-slate-200/80 rounded-xl text-xs sm:text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all cursor-pointer" 
                         />
                     </div>
                  </div>

                  {formData.eventDate && Array.isArray(venue?.blockedDates) && venue.blockedDates.includes(formData.eventDate) && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                      <strong>Note:</strong> This venue has marked <strong>{formData.eventDate}</strong> as booked/unavailable on its calendar. You can choose another date or submit with flexible dates in notes.
                    </div>
                  )}

                  <div className="space-y-1">
                     <label className="text-xs font-medium text-slate-600 block">Requirement Notes</label>
                     <textarea 
                         placeholder="e.g. Need rooms, catering required..." 
                         rows={2} 
                         value={formData.requirements}
                         onChange={(e) => setFormData({...formData, requirements: e.target.value})}
                         className="w-full p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl text-sm font-pd text-slate-900 outline-none focus:bg-white focus:ring-2 focus:ring-purple-500/15 focus:border-pd-purple transition-all resize-none placeholder:text-slate-400"
                     ></textarea>
                  </div>

                 <button 
                    type="submit"
                    disabled={isSubmittingLead}
                    className="w-full bg-[#f43f5e] bg-gradient-to-r from-[#ff4b5c] via-[#e34ba9] to-[#8b4dcc] text-white py-3.5 text-sm font-pd font-semibold rounded-xl shadow-md hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                 >
                    {isSubmittingLead ? 'Sending Request...' : 'Get Best Rates'} <Send size={16} />
                 </button>

                 <p className="text-center text-[11px] font-pd text-slate-400 px-2 leading-relaxed">
                   By submitting, you agree to receive quotes directly from the venue.
                 </p>
               </form>
            </div>
          </aside>

        </div>
      </section>

      {/* VENUE FAQs SECTION (SSR SEO & Visitor Clarity) */}
      <section className="bg-slate-50 py-12 px-4 md:px-6 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900 mb-6">
            Frequently Asked Questions about {venue.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {buildVenueFaqs({
              $id: venue.id,
              venueName: venue.name,
              venueType: venue.type,
              landmark: venue.location,
              city: venue.city,
              pincode: venue.pincode,
              perPlateVeg: venue.pricePerPlate,
              perPlateNonVeg: venue.pricePerPlateNonVeg,
              capacity: parseInt(String(venue.capacity).replace(/\D+/g, ''), 10) || 0,
            }).map((faq, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SIMILAR VENUES */}
      {venue.similarVenues && venue.similarVenues.length > 0 && (
        <section className="bg-white py-14 px-4 md:px-6 border-t border-slate-200/80">
           <div className="max-w-7xl mx-auto">
              <div className="flex items-center justify-between gap-4 mb-8">
                 <h2 className="text-xl sm:text-2xl font-pd font-semibold text-slate-900">
                   Explore Similar Venues
                 </h2>
                 <Link href="/venues" prefetch={false} className="text-[#f43f5e] text-xs font-pd font-semibold flex items-center gap-1.5 hover:translate-x-1 transition-transform whitespace-nowrap">
                   View All <ArrowRight size={14} />
                 </Link>
              </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {venue.similarVenues.map((v: any, i: number) => (
                   <Link 
                     key={i} 
                     href={getVenueCanonicalPath({ $id: v.id, name: v.name, city: v.city || venue.city, venueType: v.type || venue.type })}
                     prefetch={false}
                     className="group bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden block hover:shadow-md transition-all"
                   >
                      <div className="relative h-52 overflow-hidden bg-white flex items-center justify-center">
                         {v.img ? (
                           <img src={v.img} alt={v.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                         ) : (
                           <div className="flex flex-col items-center gap-2 opacity-20 group-hover:opacity-30 transition-opacity">
                              <img src="/logo.jpg" alt="PartyDial" className="w-20 grayscale" />
                              <span className="text-[8px] font-pd font-normal uppercase tracking-widest text-slate-900">No Photos Uploaded</span>
                           </div>
                         )}
                      </div>
                      <div className="p-5">
                         <h4 className="text-lg font-pd font-semibold text-slate-900 mb-1 line-clamp-1">{v.name}</h4>
                         <p className="text-xs font-pd font-normal text-slate-500 mb-3 line-clamp-1">{v.location}</p>
                         <div className="flex items-center justify-between">
                            <span className="text-[#f43f5e] font-pd font-semibold text-base">₹{v.price} <span className="text-[11px] font-normal text-slate-400">/plate</span></span>
                            <div className="flex items-center gap-1 font-pd font-medium text-xs text-slate-800">
                              <Star size={14} className="text-yellow-400 fill-yellow-400" /> {v.rating}
                            </div>
                         </div>
                      </div>
                   </Link>
                 ))}
              </div>
           </div>
        </section>
      )}

      {/* About Modal */}
      <AnimatePresence>
        {isAboutModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAboutModalOpen(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 md:p-8 shrink-0">
                 <button onClick={() => setIsAboutModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors -ml-2">
                    <X size={20} className="text-slate-900" />
                 </button>
              </div>
              <div className="px-6 md:px-8 pb-10 overflow-y-auto">
                 <h2 className="text-[28px] font-pd font-semibold text-slate-900 mb-8">About this space</h2>
                 <p className="text-slate-800 font-pd font-normal leading-relaxed text-base whitespace-pre-line">
                   {venue.about}
                 </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Amenities Modal */}
      <AnimatePresence>
        {isAmenitiesModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAmenitiesModalOpen(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 md:p-8 shrink-0">
                 <button onClick={() => setIsAmenitiesModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors -ml-2">
                    <X size={20} className="text-slate-900" />
                 </button>
              </div>
              <div className="px-6 md:px-8 pb-10 overflow-y-auto">
                 <h2 className="text-[28px] font-pd font-semibold text-slate-900 mb-8">What this place offers</h2>
                 <div className="flex flex-col gap-6">
                   {venue.amenities.map((amenity: any, i: number) => (
                     <div key={i} className="flex items-center gap-4 text-slate-800 border-b border-slate-100 pb-6 last:border-0">
                        <div className="text-slate-700 shrink-0 [&>svg]:w-[26px] [&>svg]:h-[26px] [&>svg]:stroke-[1.5]">
                          {amenity.icon}
                        </div>
                        <span className="text-base font-pd font-normal">{amenity.name}</span>
                     </div>
                   ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* All Reviews Modal */}
      <AnimatePresence>
        {isAllReviewsModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAllReviewsModalOpen(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 md:p-8 shrink-0">
                 <h2 className="text-2xl font-pd font-semibold text-slate-900">All reviews</h2>
                 <button onClick={() => setIsAllReviewsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors -mr-2">
                    <X size={20} className="text-slate-900" />
                 </button>
              </div>
              <div className="px-6 md:px-8 pb-10 overflow-y-auto">
                 <div className="flex flex-col gap-10">
                   {sortedReviews.map((review, i) => (
                     <div key={i} className="flex flex-col bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
                        <div className="flex items-center gap-4 mb-5">
                           <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-white text-lg font-pd font-semibold uppercase shrink-0 shadow-sm">
                              {(review.userName || 'A').charAt(0)}
                           </div>
                           <div className="flex flex-col">
                              <span className="text-base font-pd font-semibold text-slate-900 leading-tight">{review.userName}</span>
                              <span className="text-sm font-pd font-normal text-slate-500">{new Date(review.$createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                           </div>
                        </div>
                        
                        <div className="flex items-center gap-1 mb-4">
                           {[...Array(5)].map((_, j) => (
                             <Star key={j} size={14} className={j < review.rating ? "text-slate-900 fill-slate-900" : "text-slate-200"} />
                           ))}
                        </div>
                        
                        <p className="text-[15px] font-pd font-normal text-slate-700 leading-relaxed">
                          &quot;{review.comment}&quot;
                        </p>

                        {review.vendorReply && (
                          <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col gap-1.5 relative overflow-hidden">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[11px] font-pd font-semibold text-slate-900 uppercase tracking-widest">Host&apos;s reply</span>
                            </div>
                            <p className="text-[13px] font-pd font-medium text-slate-600 leading-relaxed italic relative z-10">
                              &quot;{review.vendorReply}&quot;
                            </p>
                          </div>
                        )}
                     </div>
                   ))}
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. REVIEW MODAL */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsReviewModalOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[8px]"
              style={{ willChange: 'opacity, backdrop-filter', transform: 'translateZ(0)' }}
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "tween", duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
              style={{ willChange: "transform, opacity", transform: 'translateZ(0)' }}
              className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 md:p-10">
                 <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl md:text-3xl font-pd font-bold text-slate-900 tracking-tight">Rate Your <span className="pd-gradient-text">Experience</span></h3>
                    <button onClick={() => setIsReviewModalOpen(false)} className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-full transition-all shadow-sm"><X size={20} /></button>
                 </div>

                 <form onSubmit={handleReviewSubmit} className="space-y-6">
                    {/* Rating Section - Light & Airy */}
                    <div className="text-center bg-gradient-to-b from-pd-pink/5 to-transparent p-6 rounded-3xl border border-pd-pink/10 relative overflow-hidden">
                       <p className="text-xs font-pd font-semibold uppercase text-slate-500 tracking-[0.2em] mb-4">How was the venue?</p>
                       <div className="flex justify-center gap-3">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(0)}
                              onClick={() => setNewReview({ ...newReview, rating: star })}
                              className="transition-transform active:scale-90 hover:scale-110"
                            >
                              <Star 
                                size={40} 
                                className={`transition-all duration-300 ${(hoverRating || newReview.rating) >= star ? "text-yellow-400 fill-yellow-400" : "text-slate-200 fill-slate-100"}`}
                              />
                            </button>
                          ))}
                       </div>
                       <p className="text-[10px] font-pd font-medium uppercase text-slate-400 tracking-widest mt-4">Select a star rating</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                       <div className="space-y-2">
                          <label className="text-[11px] font-pd font-semibold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                          <input 
                             required
                             type="text" 
                             placeholder="Enter your name" 
                              value={newReview.name}
                              readOnly={isLoggedIn && !!newReview.name}
                              onChange={(e) => setNewReview({...newReview, name: e.target.value})}
                              className={`w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-pd outline-none focus:bg-white focus:ring-4 focus:ring-pd-pink/10 focus:border-pd-pink transition-all placeholder:text-slate-300 ${isLoggedIn && newReview.name ? 'opacity-60 cursor-not-allowed' : ''}`}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[11px] font-pd font-semibold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                          <input 
                             type="email" 
                             placeholder="your@email.com (Optional)" 
                             value={newReview.email}
                             readOnly={isLoggedIn && !!newReview.email}
                             onChange={(e) => setNewReview({...newReview, email: e.target.value})}
                             className={`w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-pd outline-none focus:bg-white focus:ring-4 focus:ring-pd-pink/10 focus:border-pd-pink transition-all placeholder:text-slate-300 ${isLoggedIn && newReview.email ? 'opacity-60 cursor-not-allowed' : ''}`}
                          />
                       </div>
                    </div>

                    <div className="space-y-2">
                       <label className="text-[11px] font-pd font-semibold text-slate-500 uppercase tracking-widest ml-1">Detailed Feedback</label>
                       <textarea 
                          required
                          placeholder="Tell us about the food, staff, and overall ambiance..." 
                          rows={4} 
                          value={newReview.comment}
                          onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                          className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-pd outline-none focus:bg-white focus:ring-4 focus:ring-pd-pink/10 focus:border-pd-pink transition-all resize-none placeholder:text-slate-300"
                       ></textarea>
                    </div>

                    <div className="flex gap-4 pt-4">
                       <button 
                         type="button"
                         onClick={() => setIsReviewModalOpen(false)}
                         className="flex-1 py-4 text-xs font-pd font-semibold uppercase tracking-widest text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-2xl transition-all"
                       >
                         Cancel
                       </button>
                       <button 
                          type="submit"
                          disabled={isSubmittingReview}
                          className="flex-1 pd-btn-primary py-4 rounded-2xl uppercase text-xs font-pd font-semibold tracking-widest shadow-xl shadow-pd-pink/20 flex items-center justify-center gap-2 hover:-translate-y-1 active:scale-95 transition-all disabled:opacity-50"
                       >
                          {isSubmittingReview ? 'Syncing...' : 'Post Review'} <Send size={16} />
                       </button>
                    </div>
                 </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    <AnimatePresence>
      {toast && (
        <motion.div 
          initial={{ opacity: 0, y: 100, x: '-50%', scale: 0.9 }}
          animate={{ opacity: 1, y: 0, x: '-50%', scale: 1 }}
          exit={{ opacity: 0, y: 20, x: '-50%', scale: 0.9 }}
          style={{ willChange: 'transform, opacity', transform: 'translateZ(0)' }}
          className={`fixed bottom-12 left-1/2 -translate-x-1/2 z-[300] px-8 py-5 rounded-[28px] shadow-2xl flex items-center gap-4 border border-white/5 backdrop-blur-xl ${
            toast.type === 'success' ? 'bg-slate-900/90 text-white' : 'bg-red-950/90 text-white'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 className="text-emerald-500" size={24} /> : <XCircle className="text-pd-red" size={24} />}
          <div className="flex flex-col">
             <span className="text-[10px] font-pd font-normal uppercase tracking-[0.2em] text-white/30 leading-none mb-1">Notification</span>
             <p className="text-sm font-pd font-normal uppercase tracking-tight ">{toast.message}</p>
          </div>
          <button onClick={() => setToast(null)} className="ml-4 p-2 hover:bg-white/10 rounded-full transition-all">
             <X size={16} className="text-white/40" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>

      {/* VENUE PHOTOS GALLERY MODAL */}
      <AnimatePresence>
        {isPhotoGalleryOpen && venue?.images?.length > 0 && (
          <div
            onClick={() => setIsPhotoGalleryOpen(false)}
            className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-6 bg-slate-950/95 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-black w-full max-w-5xl h-[85vh] sm:h-[90vh] rounded-3xl overflow-hidden shadow-2xl relative flex flex-col border border-white/10"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 bg-black/60 absolute top-0 inset-x-0 z-20 backdrop-blur-md border-b border-white/10">
                <div className="min-w-0 pr-4">
                  <h3 className="text-white font-pd font-semibold text-base sm:text-lg truncate">
                    {venue.name}
                  </h3>
                  <p className="text-white/60 text-xs font-medium">
                    Photo {photoGalleryIndex + 1} of {venue.images.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPhotoGalleryOpen(false)}
                  className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer"
                  aria-label="Close gallery"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Main Image View */}
              <div className="flex-1 relative flex items-center justify-center p-4 pt-20 pb-28 bg-black">
                <img
                  src={venue.images[photoGalleryIndex] || venue.images[0]}
                  alt={`${venue.name} photo ${photoGalleryIndex + 1}`}
                  className="max-w-full max-h-full object-contain rounded-xl select-none"
                />

                {venue.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoGalleryIndex((prev) =>
                          prev === 0 ? venue.images.length - 1 : prev - 1
                        )
                      }
                      className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10 cursor-pointer"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft size={24} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoGalleryIndex((prev) =>
                          prev === venue.images.length - 1 ? 0 : prev + 1
                        )
                      }
                      className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/25 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10 cursor-pointer"
                      aria-label="Next photo"
                    >
                      <ChevronRight size={24} />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails Strip */}
              <div className="absolute bottom-0 inset-x-0 bg-black/70 backdrop-blur-md border-t border-white/10 p-3 sm:p-4 overflow-x-auto whitespace-nowrap hidden-scrollbar">
                <div className="flex gap-2.5 justify-center min-w-max mx-auto">
                  {venue.images.map((img: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPhotoGalleryIndex(idx)}
                      className={`relative w-16 h-16 sm:w-20 sm:h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        photoGalleryIndex === idx
                          ? 'border-pd-pink scale-105 opacity-100'
                          : 'border-transparent opacity-50 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${venue.name} thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SPACE IMAGES GALLERY MODAL */}
      <AnimatePresence>
        {isSpaceGalleryOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-slate-900/95 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-black w-full max-w-5xl h-[80vh] sm:h-[90vh] rounded-3xl overflow-hidden shadow-2xl relative flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 bg-black/50 absolute top-0 inset-x-0 z-20 backdrop-blur-md border-b border-white/10">
                <h3 className="text-white font-pd font-semibold text-lg md:text-xl">
                  {venue.halls.filter((h: any) => h.image)[activeSpaceImageIndex]?.name} Space
                </h3>
                <button 
                  onClick={() => setIsSpaceGalleryOpen(false)}
                  className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Main Image View */}
              <div className="flex-1 relative flex items-center justify-center p-4 pt-20 pb-24 bg-black">
                 {venue.halls.filter((h: any) => h.image).length > 0 ? (
                    <img 
                      src={venue.halls.filter((h: any) => h.image)[activeSpaceImageIndex].image} 
                      alt="Space" 
                      className="max-w-full max-h-full object-contain rounded-xl"
                    />
                 ) : null}
                 
                 {/* Arrows */}
                 {venue.halls.filter((h: any) => h.image).length > 1 && (
                   <>
                     <button 
                       onClick={() => setActiveSpaceImageIndex((prev) => prev === 0 ? venue.halls.filter((h: any) => h.image).length - 1 : prev - 1)}
                       className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10"
                     >
                       <ChevronLeft size={24} />
                     </button>
                     <button 
                       onClick={() => setActiveSpaceImageIndex((prev) => prev === venue.halls.filter((h: any) => h.image).length - 1 ? 0 : prev + 1)}
                       className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-all shadow-lg border border-white/10"
                     >
                       <ChevronRight size={24} />
                     </button>
                   </>
                 )}
              </div>

              {/* Thumbnails Row */}
              <div className="absolute bottom-0 inset-x-0 bg-black/50 backdrop-blur-md border-t border-white/10 p-4 overflow-x-auto whitespace-nowrap hidden-scrollbar">
                 <div className="flex gap-3 justify-center min-w-max mx-auto">
                    {venue.halls.filter((h: any) => h.image).map((hall: any, idx: number) => (
                      <button 
                        key={idx}
                        onClick={() => setActiveSpaceImageIndex(idx)}
                        className={`relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${activeSpaceImageIndex === idx ? 'border-pd-pink scale-105' : 'border-transparent opacity-50 hover:opacity-100'}`}
                      >
                         <img src={hall.image} alt={hall.name} className="w-full h-full object-cover" />
                         <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1">
                            <p className="text-white text-[8px] font-pd font-semibold text-center truncate">{hall.name}</p>
                         </div>
                      </button>
                    ))}
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CLAIM VENUE MODAL */}
      <AnimatePresence>
        {isClaimModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden font-pd"
            >
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">Claim This Business</h3>
                    <p className="text-xs text-slate-500 truncate max-w-[280px]">{venue?.name}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsClaimModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {claimSuccessMessage ? (
                <div className="p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                    <CheckCircle2 size={32} />
                  </div>
                  <h4 className="font-bold text-xl text-slate-900">Claim Request Sent!</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {claimSuccessMessage}
                  </p>
                  <p className="text-xs text-slate-400">
                    Our team will reach out to you via phone/email to verify your business documents and grant direct access to your vendor portal.
                  </p>
                  <button
                    onClick={() => setIsClaimModalOpen(false)}
                    className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleClaimSubmit} className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Your Full Name <span className="text-rose-500">*</span></label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Ramesh Chandra" 
                      value={claimFormData.claimantName}
                      onChange={(e) => setClaimFormData({...claimFormData, claimantName: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Your Role <span className="text-rose-500">*</span></label>
                      <select 
                        value={claimFormData.claimantRole}
                        onChange={(e) => setClaimFormData({...claimFormData, claimantRole: e.target.value})}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
                      >
                        <option value="Owner">Owner</option>
                        <option value="General Manager">General Manager</option>
                        <option value="Event Director">Event Director</option>
                        <option value="Authorized Representative">Authorized Representative</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Mobile Number <span className="text-rose-500">*</span></label>
                      <input 
                        type="tel" 
                        required
                        placeholder="e.g. 9876543210" 
                        value={claimFormData.phone}
                        onChange={(e) => setClaimFormData({...claimFormData, phone: e.target.value})}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Business Email Address <span className="text-rose-500">*</span></label>
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. contact@yourvenue.com" 
                      value={claimFormData.email}
                      onChange={(e) => setClaimFormData({...claimFormData, email: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">Additional Proof / Details (Optional)</label>
                    <textarea 
                      rows={2}
                      placeholder="e.g. GST number, website or electricity bill reference..." 
                      value={claimFormData.notes}
                      onChange={(e) => setClaimFormData({...claimFormData, notes: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={() => setIsClaimModalOpen(false)}
                      className="px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmittingClaim}
                      className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                    >
                      {isSubmittingClaim ? 'Submitting...' : 'Submit Claim Request'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
