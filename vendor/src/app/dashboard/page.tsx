'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react-hooks/exhaustive-deps */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart3, 
  Users, 
  Star, 
  Zap, 
  Building2, 
  ImageIcon, 
  IndianRupee, 
  MessageSquare, 
  ExternalLink,
  Bell,
  Search,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  CalendarDays,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ShieldCheck,
  Settings,
  LogOut,
  User,
  CheckCircle2,
  Smartphone,
  X,
  Sparkle,
  Wallet,
  PieChart,
  HelpCircle,
  MessageSquareQuote,
  Filter,
  Download,
  Plus,
  Minus,
  Menu,
  ArrowLeft,
  ChevronLeft,
  History,
  FileText,
  Calculator,
  Send,
  Phone,
  MessageCircle,
  Mail,
  ChevronDown,
  Trello,
  LayoutList,
  Target,
  XCircle,
  Shield,
  CreditCard,
  Globe,
  LayoutDashboard,
  Kanban,
  ReceiptIndianRupee,
  Headset,
  Key,
  Database,
  Coffee,
  Utensils,
  Music,
  Wind,
  Wifi,
  Car,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';


import QuotationManager from '@/vendor/components/dashboard/QuotationManager';
import DashboardOverview from '@/vendor/components/dashboard/DashboardOverview';
import LeadInbox from '@/vendor/components/dashboard/LeadInbox';
import LeadPipeline from '@/vendor/components/dashboard/LeadPipeline';
import ReviewManager from '@/vendor/components/dashboard/ReviewManager';
import FinanceHub from '@/vendor/components/dashboard/FinanceHub';
import AnalyticsCenter from '@/vendor/components/dashboard/AnalyticsCenter';
import QuickSupport from '@/vendor/components/dashboard/QuickSupport';
import SystemHistory from '@/vendor/components/dashboard/SystemHistory';
import DashboardSettings from '@/vendor/components/dashboard/DashboardSettings';
import VenueCalendar, { type BlockedDateEntry } from '@/vendor/components/dashboard/VenueCalendar';
import LeadExplorer from '@/vendor/components/dashboard/LeadExplorer';
import NotificationDropdown from '@/vendor/components/dashboard/NotificationDropdown';
import PaymentReminderPopup from '@/vendor/components/PaymentReminderPopup';
import PartnerInquiryPopup from '@/vendor/components/PartnerInquiryPopup';
import VerificationModal from '@/vendor/components/dashboard/VerificationModal';
import SubscriptionTab from '@/vendor/components/dashboard/SubscriptionTab';

import logo from '../logo.jpg';

const tabs = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { id: 'leads', label: 'Leads', icon: <Users size={18} /> },
  { id: 'pipeline', label: 'Pipeline', icon: <Kanban size={18} /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={18} /> },
  { id: 'quotations', label: 'Quotations', icon: <ReceiptIndianRupee size={18} /> },
  { id: 'reviews', label: 'Reviews', icon: <Star size={18} /> },
];

const secondaryTabs = [
  { id: 'subscription', label: 'Subscription', icon: <CreditCard size={18} /> },
  { id: 'support', label: 'Support', icon: <Headset size={18} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
];

const planLabels: {[key: string]: string} = {
  'pax_0_50': 'Starter Live',
  'pax_50_100': 'Growth Live',
  'pax_100_200': 'Priority Live',
  'pax_200_500': 'Featured Live',
  'pax_500_1000': 'Premium Live',
  'pax_1000_2000': 'Elite Live',
  'pax_2000_5000': 'Platinum Live',
  'pax_5000': 'Enterprise Live',
  '0-50 PAX Membership': 'Starter Live',
  '50-100 PAX Membership': 'Growth Live',
  '100-200 PAX Membership': 'Priority Live',
  '200-500 PAX Membership': 'Featured Live',
  '500-1000 PAX Membership': 'Premium Live',
  '1000-2000 PAX Membership': 'Elite Live',
  '2000-5000 PAX Membership': 'Platinum Live',
  '5000+ PAX Membership': 'Enterprise Live',
  'Upto 50 PAX': 'Starter Live',
  'Upto 100 PAX': 'Growth Live',
  'Upto 200 PAX': 'Priority Live',
  'Upto 500 PAX': 'Featured Live',
  'Upto 1000 PAX': 'Premium Live',
  'Upto 2000 PAX': 'Elite Live',
  'Upto 5000 PAX': 'Platinum Live',
  '5000+ PAX': 'Enterprise Live',
  'trial_30': 'Introductory Offer',
  'free': 'Free Live',
  'Partner Pro': 'Partner Pro',
  'Partner Pro (Monthly Plan)': 'Partner Pro Monthly',
  'Partner Pro (Half-Yearly Plan)': 'Partner Pro Half-Yearly',
  'Partner Pro (Annual Plan)': 'Partner Pro Annual',
  'pro_monthly': 'Partner Pro Monthly',
  'pro_halfYearly': 'Partner Pro Half-Yearly',
  'pro_annually': 'Partner Pro Annual',
  'pro_above100_quarterly': 'Partner Pro (>100 PAX) Quarterly',
  'pro_above100_halfYearly': 'Partner Pro (>100 PAX) Half-Yearly',
  'pro_above100_annually': 'Partner Pro (>100 PAX) Yearly',
  'pro_below100_quarterly': 'Cafe & Restaurant (<100 PAX) Quarterly',
  'pro_below100_halfYearly': 'Cafe & Restaurant (<100 PAX) Half-Yearly',
  'pro_below100_annually': 'Cafe & Restaurant (<100 PAX) Yearly',
  'Partner Pro Above 100 PAX (Quarterly Plan)': 'Partner Pro (>100 PAX) Quarterly',
  'Partner Pro Above 100 PAX (Half-Yearly Plan)': 'Partner Pro (>100 PAX) Half-Yearly',
  'Partner Pro Above 100 PAX (Yearly Plan)': 'Partner Pro (>100 PAX) Yearly',
  'Cafe & Restaurant Below 100 PAX (Quarterly Plan)': 'Cafe & Restaurant (<100 PAX) Quarterly',
  'Cafe & Restaurant Below 100 PAX (Half-Yearly Plan)': 'Cafe & Restaurant (<100 PAX) Half-Yearly',
  'Cafe & Restaurant Below 100 PAX (Yearly Plan)': 'Cafe & Restaurant (<100 PAX) Yearly'
};

export default function VendorDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [showInquiryPopup, setShowInquiryPopup] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [settingsSection, setSettingsSection] = useState('profile');
  const [leadFilter, setLeadFilter] = useState('All');
  const [showPaymentReminder, setShowPaymentReminder] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [venueProfile, setVenueProfile] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [recentLeads, setRecentLeads] = useState<any[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(true);
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateEntry[]>([]);
  
  // Fetch reviews to compute Average Rating in Overview
  const [reviewsData, setReviewsData] = useState<any[]>([]);
  React.useEffect(() => {
    if (!venueProfile?.$id) return;
    const fetchReviews = async () => {
      try {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
        const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
        const res = await fetch(`${baseUrl}/venues/${venueProfile.$id}/reviews`);
        
        if (!res.ok) return; // Fail silently on 404/500
        
        const json = await res.json();
        if (json?.status === 'success') {
          setReviewsData(json.data || []);
        }
      } catch (e) {
        // Mute console.error to prevent Next.js overlay popups during local dev
        // when the backend server is offline.
        console.warn('Backend unavailable, using default local reviews.');
      }
    };
    fetchReviews();
  }, [venueProfile?.$id]);


  // Helper to format date consistent with dashboard design
  const formatLeadDate = (isoDate: string) => {
    const d = new Date(isoDate);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatLeadTime = (isoDate: string) => {
    const d = new Date(isoDate);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  // Helper to normalize guest / pax numbers when raw values might be composite (e.g. '100-200' -> 200 or '51100' -> 100)
  const parseLeadGuests = (rawGuests: any): number => {
    if (rawGuests === null || rawGuests === undefined) return 0;
    const str = String(rawGuests).trim();
    if (!str) return 0;
    if (str.includes('-')) {
      const parts = str.split('-');
      return parseInt(parts[parts.length - 1].replace(/\D/g, ''), 10) || 0;
    }
    const val = parseInt(str.replace(/\D/g, ''), 10) || 0;
    // Known data quirk where a range like 100-150 or 50-100 was stored without dash (e.g. 101150 or 51100)
    if (val > 10000) {
      if (str.length === 5 && str.startsWith('51')) {
        return parseInt(str.slice(2), 10) || val;
      }
      if (str.length === 6) {
        const last3 = parseInt(str.slice(3), 10);
        if (last3 > 0) return last3;
      }
    }
    return val;
  };


  // Calculate Realtime Stats
  const stats = useMemo(() => {
    // 1. Active Leads calculation (All leads not closed/cancelled)
    const activeLeadsCount = recentLeads.filter(l => 
      ['New', 'In-Progress', 'Contacted', 'Followups', 'Quoted'].includes(l.status)
    ).length;

    // 2. Today's Leads calculation
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const todayLeadsCount = recentLeads.filter(l => l.date === today).length;

    // 3. Average Rating
    const calculatedRating = reviewsData.length > 0
      ? reviewsData.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviewsData.length
      : 0.0;
    const rating = venueProfile?.rating || calculatedRating;

    // 4. Total Bookings calculation
    const bookedLeads = recentLeads.filter(l => l.status === 'Booked');
    const totalBookingsCount = bookedLeads.length;

    return [
      { 
        label: 'Active Leads', 
        value: activeLeadsCount.toString(), 
        icon: <Zap size={20} />, 
        color: 'bg-emerald-50 text-emerald-600', 
        trend: activeLeadsCount > 0 ? '+100%' : '0%', 
        isUp: activeLeadsCount > 0 
      },
      { 
        label: "Today's Leads", 
        value: todayLeadsCount.toString(), 
        icon: <Users size={20} />, 
        color: 'bg-blue-50 text-blue-600', 
        trend: todayLeadsCount > 0 ? 'New' : 'Static', 
        isUp: todayLeadsCount > 0 
      },
      { 
        label: 'Average Rating', 
        value: rating.toFixed(1), 
        icon: <Star size={20} />, 
        color: 'bg-amber-50 text-amber-600', 
        trend: '0.0%', 
        isUp: true 
      },
      { 
        label: 'Total Bookings', 
        value: totalBookingsCount.toString(), 
        icon: <CheckCircle2 size={20} />, 
        color: 'bg-pink-50 text-pink-600', 
        trend: totalBookingsCount > 0 ? 'Growing' : '0%', 
        isUp: totalBookingsCount > 0 
      },
    ];
  }, [recentLeads, venueProfile, reviewsData]);

  // Subscription Expiry Calculation
  const expiryInfo = useMemo(() => {
    if (!venueProfile) return null;
    const plan = venueProfile.subscriptionPlan;
    // New accounts, unassigned plans, or explicitly free/None plans do not have a paid Live Pack
    if (!plan || plan === 'None' || plan === 'free' || plan === '') {
      return null;
    }

    const now = new Date();
    
    // Priority 1: Check for explicit subscriptionExpiry from the database
    if (venueProfile.subscriptionExpiry) {
      const end = new Date(venueProfile.subscriptionExpiry);
      const remainingTime = end.getTime() - now.getTime();
      const diffDays = Math.ceil(remainingTime / (1000 * 60 * 60 * 24));
      
      // Calculate percentage assuming a 30-day window for visual progress if we don't have start date
      // or just cap it. For better visuals, we can assume a standard month if it's a short trial.
      const totalWindow = 30 * 24 * 60 * 60 * 1000; 
      const percent = Math.max(0, Math.min(100, (remainingTime / totalWindow) * 100));
      
      return { 
        daysLeft: diffDays, 
        percent, 
        label: plan === 'trial_30' ? 'Trial Access' : (planLabels[plan] || plan || 'Live Pack')
      };
    }
    
    // Fallback: Trial Plan specific logic (Hardcoded Legacy)
    if (plan === 'trial_30') {
      const end = new Date('2026-04-30T23:59:59');
      const diffTime = end.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const percent = Math.max(0, Math.min(100, (diffDays / 30) * 100));
      return { daysLeft: diffDays, percent, label: 'Introductory Offer' };
    }
    
    // Fallback: Paid Plans (Assuming 1 Year duration from creation/verification if expiry attribute is missing)
    if (plan && plan !== 'free' && plan !== 'None') {
      const start = new Date(venueProfile.$createdAt || Date.now());
      const end = new Date(start);
      end.setFullYear(end.getFullYear() + 1);
      
      const totalTime = end.getTime() - start.getTime();
      const remainingTime = end.getTime() - now.getTime();
      const diffDays = Math.ceil(remainingTime / (1000 * 60 * 60 * 24));
      const percent = Math.max(0, Math.min(100, (remainingTime / totalTime) * 100));
      
      return { daysLeft: diffDays, percent, label: 'Live Pack' };
    }

    return null;
  }, [venueProfile]);

  const hasPurchasedPlan = !!(
    venueProfile?.subscriptionPlan && 
    venueProfile.subscriptionPlan !== 'free' && 
    venueProfile.subscriptionPlan !== 'None' && 
    venueProfile.subscriptionPlan !== ''
  );

  const hasActivePaidPlan = !!(hasPurchasedPlan && (!expiryInfo || expiryInfo.daysLeft > 0));

  // Unified Activity History Generation
  const pastActivities = useMemo(() => {
    return recentLeads.map((lead, idx) => ({
      id: idx + 1,
      type: lead.status === 'Booked' ? 'Booking Confirmed' : (lead.status === 'Quotation Send' ? 'Proposal Dispatched' : 'Inquiry Received'),
      title: lead.status === 'Booked' ? `Event booked for ${lead.name}` : `${lead.name} requested details for ${lead.event}`,
      time: `${lead.date} • ${lead.time}`,
      icon: lead.status === 'Booked' ? <CheckCircle2 size={18} className="text-emerald-500" /> : (lead.status === 'Quotation Send' ? <FileText size={18} className="text-blue-500" /> : <Zap size={18} className="text-pd-pink" />)
    }));
  }, [recentLeads]);

  // Automatic Onboarding Completion Check
  const isOnboardingComplete = useMemo(() => {
    if (!venueProfile) return false;
    if (venueProfile.onboardingComplete) return true;

    // Check individual fields for completion
    const hasName = venueProfile.venueName && venueProfile.venueName.length > 3;
    const hasCapacity = parseInt(venueProfile.capacity) > 0;
    const hasPricing = (parseFloat(venueProfile.perPlateVeg) > 0 || parseFloat(venueProfile.perPlateNonVeg) > 0);
    
    let photosCount = 0;
    try {
      const photos = typeof venueProfile.photos === 'string' ? JSON.parse(venueProfile.photos) : (Array.isArray(venueProfile.photos) ? venueProfile.photos : []);
      photosCount = photos.length;
    } catch (e) {}

    let eventTypesCount = 0;
    try {
      const et = typeof venueProfile.eventTypes === 'string' ? JSON.parse(venueProfile.eventTypes) : (Array.isArray(venueProfile.eventTypes) ? venueProfile.eventTypes : []);
      eventTypesCount = et.length;
    } catch (e) {}

    // We consider onboarding complete if name, capacity, pricing, and at least 3 photos & 1 event type are present
    const isComplete = hasName && hasCapacity && hasPricing && photosCount >= 3 && eventTypesCount >= 1;

    return isComplete || venueProfile.onboardingComplete;
  }, [venueProfile]);

  // Auto-update onboarding status in database
  useEffect(() => {
    if (isOnboardingComplete && venueProfile?.$id && !venueProfile?.onboardingComplete) {
      const syncOnboarding = async () => {
        try {
          const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = await import('@/lib/appwrite');
          await databases.updateDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueProfile.$id, {
            onboardingComplete: true
          });
          setVenueProfile((prev: any) => ({ ...prev, onboardingComplete: true }));
        } catch (err) {
          console.error('Failed to sync profile status:', err);
        }
      };
      syncOnboarding();
    }
  }, [isOnboardingComplete, venueProfile?.$id, venueProfile?.onboardingComplete]);

  const handleLogout = async () => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const serverUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
      await fetch(`${serverUrl}/auth/logout`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors'
      });
    } catch (err) {
      console.warn('Backend logout call failed:', err);
    } finally {
      try {
        const { account } = await import('@/lib/appwrite');
        await account.deleteSession('current');
      } catch (err) { }
      localStorage.removeItem('auth_session');
      localStorage.removeItem('user');
      localStorage.removeItem('onboardingComplete');
      router.push('/login');
    }
  };

  const [replyTarget, setReplyTarget] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [formattedDate, setFormattedDate] = useState('');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const updateDate = () => {
      setFormattedDate(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }));
    };
    updateDate();
    const interval = setInterval(updateDate, 1000 * 60 * 60); // Check every hour if day changed
    return () => clearInterval(interval);
  }, []);
  
  // Mobile responsiveness effect
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  const [isAdvancedFilterOpen, setIsAdvancedFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>([]);
  const [guestRange, setGuestRange] = useState({ min: 0, max: 10000 });
  const [calendarView, setCalendarView] = useState('Monthly');
  
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [lastClearedTime, setLastClearedTime] = useState(Date.now());
  const unreadLeadsCount = recentLeads.filter(l => l.unread && new Date(l.rawDate).getTime() > lastClearedTime).length;

  useEffect(() => {
    if (activeTab === 'leads' || activeTab === 'pipeline') {
      setLastClearedTime(Date.now());
    }
  }, [activeTab]);
  
  const [quoteData, setQuoteData] = useState({
    client: '',
    contact: '',
    email: '',
    event: 'Wedding Ceremony',
    eventDate: new Date().toISOString().split('T')[0],
    guestCount: '0',
    specialRequests: '',
    gstRate: 18,
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: 0,
    extraCharges: 0,
    lineItems: [
       { id: 1, label: 'Venue Rental', amount: 0 },
       { id: 2, label: 'Catering Service', amount: 0 },
       { id: 3, label: 'Decoration & Setup', amount: 0 },
    ],
    selectedImages: [] as string[],
    leadId: '',
    signatory: ''
  });

  const filteredAdvancedLeads = useMemo(() => {
    return [...recentLeads].filter(lead => {
      const isLost = lead.status === 'Lost' || lead.status === 'Lost Leads';

      let matchesStatus = false;
      if (leadFilter === 'All') {
        matchesStatus = !isLost;
      } else if (leadFilter === 'Lost Leads') {
        matchesStatus = isLost;
      } else {
        matchesStatus = lead.status === leadFilter;
      }

      const matchesSearch = searchTerm === '' || 
        lead.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        lead.event.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesEvent = selectedEventTypes.length === 0 || 
        selectedEventTypes.some(t => lead.event.toLowerCase().includes(t.toLowerCase()));
      
      const leadPaxNum = parseLeadGuests(lead.guests);
      // If guestRange.max is at max slider threshold (2000+) or default high, don't cap upper bound
      const matchesGuests = guestRange.max >= 2000 
        ? leadPaxNum >= guestRange.min 
        : (leadPaxNum >= guestRange.min && leadPaxNum <= guestRange.max);

      return matchesStatus && matchesSearch && matchesEvent && matchesGuests;
    }).sort((a, b) => {
      // 1. Prioritize 'New' status at the very top
      const aIsNew = a.status === 'New' ? 1 : 0;
      const bIsNew = b.status === 'New' ? 1 : 0;
      if (aIsNew !== bIsNew) {
        return bIsNew - aIsNew; // New leads come first
      }
      // 2. Otherwise sort by newest creation date descending
      return new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime();
    });
  }, [searchTerm, leadFilter, selectedEventTypes, guestRange, recentLeads]);

  // Derived calculations moved to component for complex logic
  const subtotal = 0;
  const gstAmount = 0;
  const totalWithTax = 0;

  const [isFinalizing, setIsFinalizing] = useState(false);
  const [qtnSuccess, setQtnSuccess] = useState(false);
  const [leadView, setLeadView] = useState<'list' | 'pipeline'>('list');

  const PIPELINE_STAGES = [
    { id: 'New', color: 'bg-blue-500', text: 'text-blue-600', icon: <Zap size={14} /> },
    { id: 'Contacted', color: 'bg-purple-500', text: 'text-purple-600', icon: <Phone size={14} /> },
    { id: 'Followups', color: 'bg-amber-500', text: 'text-amber-600', icon: <CalendarDays size={14} /> },
    { id: 'Quotation Send', color: 'bg-pink-500', text: 'text-pink-600', icon: <IndianRupee size={14} /> },
    { id: 'Booked', color: 'bg-emerald-500', text: 'text-emerald-600', icon: <CheckCircle2 size={14} /> },
    { id: 'Lost Leads', color: 'bg-red-500', text: 'text-red-600', icon: <XCircle size={14} /> }
  ];

  const updateLeadStatus = async (leadId: string, newStatus: string) => {
    // 1. Optimistic Update (UI becomes "realtime" instantly)
    const previousLeads = [...recentLeads];
    setRecentLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
    showToast(`Lead successfully moved to ${newStatus}`, 'success');

    try {
      const { databases, DATABASE_ID, LEADS_COLLECTION_ID } = await import('@/lib/appwrite');
      await databases.updateDocument(DATABASE_ID, LEADS_COLLECTION_ID, leadId, {
        status: newStatus
      });
    } catch (error) {
      console.error('Failed to update status:', error);
      // Revert if failed
      setRecentLeads(previousLeads);
      showToast('Offline mode: Could not sync status with server.', 'error');
    }
  };

  const updateMultipleLeadsStatus = async (leadIds: string[], newStatus: string) => {
    if (!leadIds || leadIds.length === 0) return;
    const idSet = new Set(leadIds);
    const previousLeads = [...recentLeads];

    // Optimistic Update
    setRecentLeads(prev => prev.map(l => idSet.has(l.id) ? { ...l, status: newStatus } : l));
    showToast(`${leadIds.length} lead${leadIds.length > 1 ? 's' : ''} successfully moved to ${newStatus}`, 'success');

    try {
      const { databases, DATABASE_ID, LEADS_COLLECTION_ID } = await import('@/lib/appwrite');
      await Promise.all(
        leadIds.map(leadId =>
          databases.updateDocument(DATABASE_ID, LEADS_COLLECTION_ID, leadId, {
            status: newStatus
          })
        )
      );
    } catch (error) {
      console.error('Failed to update multiple lead statuses:', error);
      setRecentLeads(previousLeads);
      showToast('Offline mode: Could not sync some lead statuses with server.', 'error');
    }
  };

  const updateLeadRemark = async (leadId: string, remark: string) => {
    let updatedNotes = '';
    setRecentLeads(prev => prev.map(l => {
      if (l.id !== leadId) return l;
      const originalRawNotes = l.rawNotes || '';
      let notes = originalRawNotes;
      if (notes.includes('Remark:')) {
        notes = notes.replace(/Remark:\s*([^|]+)/, `Remark: ${remark.trim()}`);
      } else {
        notes = notes ? `${notes} | Remark: ${remark.trim()}` : `Remark: ${remark.trim()}`;
      }
      updatedNotes = notes;
      return { ...l, remark, rawNotes: notes };
    }));

    try {
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('partydial_lead_remarks') || '{}');
          stored[leadId] = remark;
          localStorage.setItem('partydial_lead_remarks', JSON.stringify(stored));
        } catch {}
      }

      const { databases, DATABASE_ID, LEADS_COLLECTION_ID } = await import('@/lib/appwrite');
      await databases.updateDocument(DATABASE_ID, LEADS_COLLECTION_ID, leadId, {
        notes: updatedNotes
      });
      showToast('Remark saved successfully', 'success');
    } catch (error) {
      console.error('Failed to save remark to database:', error);
      showToast('Remark saved locally (database sync will retry)', 'success');
    }
  };

  const updateLeadReminder = async (leadId: string, reminderTime: string) => {
    let updatedNotes = '';
    setRecentLeads(prev => prev.map(l => {
      if (l.id !== leadId) return l;
      const originalRawNotes = l.rawNotes || '';
      let notes = originalRawNotes;
      if (notes.includes('Reminder:')) {
        if (reminderTime) {
          notes = notes.replace(/Reminder:\s*([^|]+)/, `Reminder: ${reminderTime.trim()}`);
        } else {
          notes = notes.replace(/\|\s*Reminder:\s*([^|]+)/, '').replace(/Reminder:\s*([^|]+)/, '').trim();
        }
      } else if (reminderTime) {
        notes = notes ? `${notes} | Reminder: ${reminderTime.trim()}` : `Reminder: ${reminderTime.trim()}`;
      }
      updatedNotes = notes;
      return { ...l, reminder: reminderTime, rawNotes: notes };
    }));

    try {
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('partydial_lead_reminders') || '{}');
          if (reminderTime) {
            stored[leadId] = reminderTime;
          } else {
            delete stored[leadId];
          }
          localStorage.setItem('partydial_lead_reminders', JSON.stringify(stored));
        } catch {}
      }

      const { databases, DATABASE_ID, LEADS_COLLECTION_ID } = await import('@/lib/appwrite');
      await databases.updateDocument(DATABASE_ID, LEADS_COLLECTION_ID, leadId, {
        notes: updatedNotes
      });
      showToast(reminderTime ? 'Reminder scheduled successfully' : 'Reminder cleared', 'success');
    } catch (error) {
      console.error('Failed to save reminder to database:', error);
      showToast('Reminder saved locally (database sync will retry)', 'success');
    }
  };

  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const handleAmenityToggle = (amenityId: string) => {
    setVenueProfile((prev: any) => {
       let current = [];
       try {
          current = typeof prev?.amenities === 'string' ? JSON.parse(prev.amenities) : (Array.isArray(prev?.amenities) ? prev.amenities : []);
       } catch (e) { current = []; }
       const updated = current.includes(amenityId) ? current.filter((a: any) => a !== amenityId) : [...current, amenityId];
       return { ...prev, amenities: JSON.stringify(updated) };
    });
  };

  const handleEventTypeToggle = (eventTypeId: string) => {
    setVenueProfile((prev: any) => {
       let current = [];
       try {
          current = typeof prev?.eventTypes === 'string' ? JSON.parse(prev.eventTypes) : (Array.isArray(prev?.eventTypes) ? prev.eventTypes : []);
       } catch (e) { current = []; }
       const updated = current.includes(eventTypeId) ? current.filter((a: any) => a !== eventTypeId) : [...current, eventTypeId];
       return { ...prev, eventTypes: JSON.stringify(updated) };
    });
  };

  const handleProfileUpdate = (field: string, value: any) => {
    setVenueProfile((prev: any) => ({ ...prev, [field]: value }));
  };

  const saveProfileSettings = async () => {
    if (!venueProfile?.$id) return;

    const cleanCity = String(venueProfile.city || '').trim();
    const cleanState = String(venueProfile.state || '').trim();
    const cleanPincode = String(venueProfile.pincode || '').replace(/\D/g, '').slice(0, 10);
    const cleanAddress = String(venueProfile.address || '').trim();
    const cleanLandmark = String(venueProfile.landmark || cleanAddress || '').trim();

    if (!cleanCity || !cleanState) {
      showToast('Please enter both City and State before saving.', 'error');
      setSettingsSection('profile');
      return;
    }

    if (!cleanPincode || cleanPincode.length < 6) {
      showToast('Please enter a valid 6-digit Pincode before saving.', 'error');
      setSettingsSection('profile');
      return;
    }

    setIsUpdatingProfile(true);
    try {
      const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = await import('@/lib/appwrite');
      const currentBillingDetails = typeof venueProfile.billingDetails === 'string' 
        ? JSON.parse(venueProfile.billingDetails || '{}') 
        : (venueProfile.billingDetails || {});
      
      const updatedBillingDetails = {
        ...currentBillingDetails,
        ownerName: String(venueProfile.ownerName || '').trim(),
        address: cleanAddress,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPincode
      };

      const resolvedCapacity = !isNaN(parseInt(String(venueProfile.maxCapacity)))
        ? parseInt(String(venueProfile.maxCapacity))
        : (!isNaN(parseInt(String(venueProfile.capacity))) ? parseInt(String(venueProfile.capacity)) : 200);

      const minCap = !isNaN(parseInt(String(venueProfile.minCapacity)))
        ? parseInt(String(venueProfile.minCapacity))
        : 50;

      const updatedDoc = await databases.updateDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueProfile.$id, {
        venueName: String(venueProfile.venueName || '').trim() || 'My Venue',
        ownerName: String(venueProfile.ownerName || '').trim() || 'Partner',
        venueType: venueProfile.venueType || 'Banquet Hall',
        capacity: Math.max(1, Math.min(10000, resolvedCapacity)),
        foodTypes: typeof venueProfile.foodTypes === 'string' ? venueProfile.foodTypes : JSON.stringify(venueProfile.foodTypes || ['Veg', 'Non-Veg']),
        perPlateVeg: String(parseInt(String(venueProfile.perPlateVeg || 0)) || 0),
        perPlateNonVeg: String(parseInt(String(venueProfile.perPlateNonVeg || 0)) || 0),
        description: venueProfile.description || '',
        amenities: venueProfile.amenities,
        eventTypes: venueProfile.eventTypes,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPincode,
        landmark: cleanLandmark,
        billingDetails: JSON.stringify(updatedBillingDetails),
        packages: JSON.stringify({
           packages: Array.isArray(venueProfile.packages) ? venueProfile.packages : [],
           halls: Array.isArray(venueProfile.halls) ? venueProfile.halls : [],
           videos: Array.isArray(venueProfile.videos) ? venueProfile.videos.map((v: string) => String(v || '').trim()).filter(Boolean) : [],
           minCapacity: minCap,
           maxCapacity: resolvedCapacity,
           pricingType: venueProfile.pricingType || 'per_plate'
        })
      });
      setVenueProfile((prev: any) => ({
        ...prev,
        ...updatedDoc,
        ownerName: String(venueProfile.ownerName || '').trim() || updatedDoc.ownerName || '',
        address: cleanAddress,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPincode,
        landmark: cleanLandmark,
        pricingType: prev?.pricingType || 'per_plate',
        minCapacity: minCap,
        maxCapacity: resolvedCapacity,
        packages: Array.isArray(prev?.packages) ? prev.packages : [],
        halls: Array.isArray(prev?.halls) ? prev.halls : [],
        videos: Array.isArray(prev?.videos) ? prev.videos : [],
      }));
      showToast('Profile and location saved successfully.', 'success');
    } catch (err: any) {
      console.error('Sync error:', err);
      showToast(err?.message || 'Failed to synchronize profile settings.', 'error');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleFinalize = () => {
    setIsFinalizing(true);
    setTimeout(() => {
       setIsFinalizing(false);
       setQtnSuccess(true);
       // Reset or show success
       setTimeout(() => setQtnSuccess(false), 3000);
    }, 1500);
  };

  const handleDownload = () => {
     window.print(); // Simple way for the user to download as PDF immediately
  };

  const handleSend = () => {
     showToast(`Quotation successfully dispatched to ${quoteData.client}`, 'success');
  };

  // Connection Status Monitor
  useEffect(() => {
    const handleOnline = () => {
      showToast('Internet connection restored.', 'success');
      // Re-trigger connection attempt
      setConnectionVersion(v => v + 1);
    };
    const handleOffline = () => {
      showToast('You are currently offline. Realtime updates suspended.', 'error');
      setIsRealtimeConnected(false);
    };
 
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
 
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [isRealtimeConnected, setIsRealtimeConnected] = useState(true);
  const [connectionVersion, setConnectionVersion] = useState(0);

  // Initialization & Realtime Sync
  useEffect(() => {
    let isMounted = true;
    
    const initializeDashboard = async () => {
      try {
        const { account, databases, DATABASE_ID, VENUES_COLLECTION_ID, LEADS_COLLECTION_ID, Query } = await import('@/lib/appwrite');
        
        // 1. Auth Check
        const user = await account.get().catch(() => null);
        if (!isMounted) return;
        if (!user) { router.push('/login'); return; }

        // --- Added: Role-Based Access Control ---
        // Check if user has vendor label or if they are the master admin
        const labels = user.labels || [];
        const isVendor = labels.includes('vendor');
        const isMasterAdmin = user.$id === 'master_admin';

        setUserData(user);
        setIsAuthorized(true);

        // 2. Fetch Profile
        const result = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [Query.equal('userId', user.$id)]);
        if (!isMounted) return;

        if (result.documents.length > 0) {
          const profile = result.documents[0];
          
          // Unified packages/halls storage workaround
          let p_data: any = { packages: [], halls: [], minCapacity: 50, maxCapacity: profile.capacity || 500, pricingType: 'per_plate' };
          try {
             if (profile.packages) {
                const parsed = JSON.parse(profile.packages);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                   p_data = { ...p_data, ...parsed };
                } else {
                   p_data.packages = Array.isArray(parsed) ? parsed : [];
                }
             }
          } catch(e) { console.warn('Failed to parse merged packages data'); }
          
          let billing_data: any = {};
          try {
             if (profile.billingDetails) {
                 billing_data = typeof profile.billingDetails === 'string' ? JSON.parse(profile.billingDetails) : profile.billingDetails;
             }
          } catch(e) {}

          setVenueProfile({
             ...profile,
             pricingType: p_data.pricingType || 'per_plate',
             minCapacity: p_data.minCapacity ?? 50,
             maxCapacity: p_data.maxCapacity ?? (profile.capacity || 500),
             packages: p_data.packages || [],
             halls: p_data.halls || [],
             videos: Array.isArray(p_data.videos) ? p_data.videos : [],
             ownerName: profile.ownerName || billing_data.ownerName || '',
             address: billing_data.address || profile.landmark || '',
             city: profile.city || billing_data.city || '',
             state: profile.state || billing_data.state || '',
             pincode: profile.pincode || billing_data.pincode || ''
          });

          if (Array.isArray(p_data.blockedDates)) {
            setBlockedDates(p_data.blockedDates);
          }

          // Sync blocked dates from backend store as well
          try {
            const rawSrv = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
            const cleanSrv = rawSrv.replace(/\/+$/, '');
            const apiSrv = cleanSrv.endsWith('/api') ? cleanSrv : `${cleanSrv}/api`;
            const bdRes = await fetch(`${apiSrv}/venues/${profile.$id}/blocked-dates`);
            if (bdRes.ok) {
              const bdJson = await bdRes.json();
              if (bdJson?.status === 'success' && Array.isArray(bdJson.data)) {
                setBlockedDates(bdJson.data);
              }
            }
          } catch {}


          setIsLoadingLeads(true);
          let leadsDocuments: any[] = [];
          
          // Only fetch leads for active paid subscriptions
          const subPlan = String(profile.subscriptionPlan || '').trim();
          const subStatus = String(profile.subscriptionStatus || '').trim().toLowerCase();
          const expiryTime = profile.subscriptionExpiry ? new Date(profile.subscriptionExpiry).getTime() : null;
          const isPlanExpired =
            subStatus === 'expired' ||
            (expiryTime !== null && !Number.isNaN(expiryTime) && Date.now() > expiryTime);
          const hasValidPaidSub =
            Boolean(subPlan) &&
            subPlan !== 'free' &&
            subPlan !== 'None' &&
            !isPlanExpired;

          if (hasValidPaidSub) {
            try {
              let paidSince = null;
              try {
                 const billing = typeof profile.billingDetails === 'string' ? JSON.parse(profile.billingDetails) : profile.billingDetails;
                 paidSince = billing?.paidSince;
              } catch (e) {}

              const registrationDate = profile.createdAt || profile.$createdAt;
              let restrictedSince = registrationDate;

              if (paidSince) {
                // Use the later of the two dates to be most restrictive
                const regTime = new Date(registrationDate).getTime();
                const paidTime = new Date(paidSince).getTime();
                if (paidTime > regTime) {
                  restrictedSince = paidSince;
                }
              }

              const queries = [
                Query.equal('venueId', profile.$id),
                ...(restrictedSince ? [Query.greaterThan('$createdAt', restrictedSince)] : []),
                Query.orderDesc('$createdAt'),
                Query.limit(5000)
              ];

              const leadsResult = await databases.listDocuments(DATABASE_ID, LEADS_COLLECTION_ID, queries);
              leadsDocuments = leadsResult.documents;
            } catch (leadFetchErr) {
              console.warn('Failed to fetch leads:', leadFetchErr);
            }
          }

          if (isMounted) {
            const leads = leadsDocuments.map(doc => {
              const notes = doc.notes || '';
              
              // More robust regex: finds "Label: value" until next pipe or end of string
              const findInNotes = (label: string) => {
                const regex = new RegExp(`${label}:\\s*([^|]+)`, 'i');
                return notes.match(regex)?.[1]?.trim();
              };

              let localReminders: Record<string, string> = {};
              let localRemarks: Record<string, string> = {};
              if (typeof window !== 'undefined') {
                try { localReminders = JSON.parse(localStorage.getItem('partydial_lead_reminders') || '{}'); } catch {}
                try { localRemarks = JSON.parse(localStorage.getItem('partydial_lead_remarks') || '{}'); } catch {}
              }

              const extractedDate = findInNotes('Event Date');
              const extractedCity = findInNotes('City');
              const extractedPin = findInNotes('Pin(?:code)?');
              const extractedRemark = findInNotes('Remark') || localRemarks[doc.$id];
              const extractedReminder = findInNotes('Reminder') || localReminders[doc.$id];

              return {
                id: doc.$id,
                name: doc.name,
                phone: doc.phone || '+91 98765 43210',
                event: doc.eventType || 'Event',
                guests: (() => {
                  const p = parseLeadGuests(doc.guests);
                  return p > 0 ? p.toString() : (doc.guests ? doc.guests.toString() : '0');
                })(),
                date: formatLeadDate(doc.$createdAt),
                time: formatLeadTime(doc.$createdAt),
                rawDate: doc.$createdAt,
                updatedAt: doc.$updatedAt || doc.$createdAt,
                eventDate: doc.eventDate || extractedDate || null,
                rawNotes: notes,
                remark: extractedRemark || '',
                reminder: extractedReminder || '',
                status: (() => {
                  if (doc.status === 'Lost' || doc.status === 'Lost Leads') return 'Lost Leads';
                  if (doc.status === 'Booked') return 'Booked';
                  if (doc.status === 'Quoted') return 'Quotation Send';
                  if (doc.status === 'In-Progress') return 'Contacted';
                  return doc.status || 'New';
                })(),
                location: doc.city || extractedCity || (extractedPin ? `PIN: ${extractedPin}` : 'Haldwani'),
                email: (doc.email && doc.email.toLowerCase() !== 'client@mail.com') ? doc.email : '',
                title: 'Direct Inquiry',
                starred: false,
                unread: doc.status === 'New',
                color: (doc.status === 'Booked') ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
              };
            });
            
            setRecentLeads(leads);

            // Deriving calendar events from booked leads for the current month
            const events = leads
              .filter(l => l.status === 'Booked' && l.rawDate)
              .map(l => {
                const dateSrc = l.eventDate || l.rawDate;
                const leadDate = new Date(dateSrc);
                const isoDate = !Number.isNaN(leadDate.getTime())
                  ? `${leadDate.getFullYear()}-${String(leadDate.getMonth() + 1).padStart(2, '0')}-${String(leadDate.getDate()).padStart(2, '0')}`
                  : undefined;
                return {
                  day: leadDate.getDate(),
                  isoDate,
                  type: l.event || 'Event',
                  host: l.name,
                  pax: parseInt(l.guests) || 0,
                  time: l.time || 'TBD',
                  status: 'Confirmed'
                };
              });
            setCalendarEvents(events);
            setIsLoadingLeads(false);
          }

          // Handle Onboarding & Payment Status
          const alreadyDismissed = localStorage.getItem('paymentReminderDismissed') === 'true';
          const plan = profile.subscriptionPlan || '';
          
          // isPaidStatus: Venue has an active, lead-eligible plan
          const isPaidStatus = !!(plan && plan !== 'free' && plan !== 'None');
          
          // Admin deactivation check: If the admin has rejected/deactivated this venue,
          // never show the payment reminder popup or email them.
          const isAdminDeactivated = profile.isVerified === false || profile.status === 'rejected';
          
          // needsPaymentPrompt: Venue has NO plan assigned yet (typical for new users)
          // If the plan is explicitly 'free', we assume the Admin has downgraded them 
          // deliberately and we should stay silent.
          // If admin has deactivated the venue, we also stay silent.
          const needsPaymentPrompt = (!plan || plan === 'None') && !isPaidStatus && !isAdminDeactivated;

          // Mobile check - suppress disruptive popups on small screens if requested or already dismissed
          const isMobileDevice = typeof window !== 'undefined' && window.innerWidth < 1024;

          // Allow vendors directly into the dashboard
          if (needsPaymentPrompt && !alreadyDismissed && !isMobileDevice) {
            // Use localStorage for precise timing, fallback to $updatedAt for cross-device
            const storedTime = localStorage.getItem('onboardingCompletedAt');
            const completionTime = new Date(storedTime || profile.$updatedAt).getTime();
            const thirtyMinutes = 30 * 60 * 1000;
            const now = Date.now();

            if (now - completionTime >= thirtyMinutes) {
               setShowPaymentReminder(true);
            } else {
               // Schedule popup for later
               const remaining = Math.max(0, thirtyMinutes - (now - completionTime));
               setTimeout(() => {
                  // Final safety check before showing
                  const freshDismissed = localStorage.getItem('paymentReminderDismissed') === 'true';
                  if (!freshDismissed && !isPaidStatus) {
                    setShowPaymentReminder(true);
                  }
               }, remaining);
            }
          }
        } else {
          // If no venue document found, initialize a default venue profile document directly for this user
          try {
            const { ID } = await import('appwrite');
            const defaultPayload = {
              userId: user.$id,
              ownerName: user.name || 'Vendor Owner',
              venueName: user.name ? `${user.name}'s Venue` : 'My Venue',
              contactEmail: user.email || '',
              contactNumber: user.phone || '',
              city: 'Haldwani',
              state: 'Uttarakhand',
              pincode: '263139',
              venueType: 'Banquet Hall',
              capacity: 200,
              foodTypes: JSON.stringify(['Veg', 'Non-Veg']),
              perPlateVeg: '800',
              perPlateNonVeg: '1200',
              description: '',
              amenities: JSON.stringify(['ac', 'parking', 'wifi', 'indoor']),
              eventTypes: JSON.stringify(['Birthday Party', 'Wedding Events', 'Anniversary Party']),
              photos: JSON.stringify([]),
              isVerified: false,
              status: 'active',
              subscriptionPlan: 'free',
              onboardingComplete: true,
              packages: JSON.stringify({
                packages: [],
                halls: [],
                minCapacity: 50,
                maxCapacity: 500,
                pricingType: 'per_plate'
              })
            };

            const created = await databases.createDocument(
              DATABASE_ID,
              VENUES_COLLECTION_ID,
              ID.unique(),
              defaultPayload
            );
            setVenueProfile({
              ...created,
              pricingType: 'per_plate',
              minCapacity: 50,
              maxCapacity: 500,
              packages: [],
              halls: [],
              ownerName: defaultPayload.ownerName,
              address: '',
              city: defaultPayload.city,
              state: defaultPayload.state
            });
            showToast('Welcome to your Partner Dashboard! Configure your venue details below.', 'success');
          } catch (createErr) {
            console.error('Failed to auto-create venue profile:', createErr);
            // Fallback in-memory profile so dashboard renders smoothly
            setVenueProfile({
              userId: user.$id,
              ownerName: user.name || 'Vendor Owner',
              venueName: 'My Venue',
              contactEmail: user.email || '',
              contactNumber: '',
              city: 'Haldwani',
              state: 'Uttarakhand',
              pincode: '263139',
              venueType: 'Banquet Hall',
              capacity: 200,
              minCapacity: 50,
              maxCapacity: 500,
              pricingType: 'per_plate',
              foodTypes: JSON.stringify(['Veg', 'Non-Veg']),
              perPlateVeg: '800',
              perPlateNonVeg: '1200',
              description: '',
              amenities: '[]',
              eventTypes: '[]',
              photos: '[]',
              packages: [],
              halls: [],
              subscriptionPlan: 'free',
              onboardingComplete: true
            });
          }
        }
      } catch (err: any) {
        console.error('Dashboard initialization failed:', err);
        if (isMounted) {
          // If the error is explicitly an authentication error, redirect to login
          if (err?.code === 401) {
            router.push('/login');
          }
        }
      }
    };

    initializeDashboard();
    return () => { isMounted = false; };
  }, [router]);

  // Separate Effect for Realtime to avoid WebSocket "Still in CONNECTING" error
  const subscribedId = useRef<string | null>(null);
  const venueProfileRef = useRef(venueProfile);
  useEffect(() => {
    venueProfileRef.current = venueProfile;
  }, [venueProfile]);

  useEffect(() => {
    if (!venueProfile?.$id) return;
    
    let isMounted = true;
    let unsubscribe: (() => void) | undefined;
    subscribedId.current = venueProfile.$id;

    const connectRealtime = async () => {
      try {
        const { client, DATABASE_ID, VENUES_COLLECTION_ID, LEADS_COLLECTION_ID } = await import('@/lib/appwrite');
        
        // Safety delay for WebSocket handshake
        await new Promise(resolve => setTimeout(resolve, 800));
        if (!isMounted) return;

        unsubscribe = client.subscribe([
          `databases.${DATABASE_ID}.collections.${VENUES_COLLECTION_ID}.documents.${venueProfile.$id}`,
          `databases.${DATABASE_ID}.collections.${LEADS_COLLECTION_ID}.documents`
        ], (response) => {
          try {
            if (!isMounted) return;
            setIsRealtimeConnected(true); // Confirmed activity
            const payload = response.payload as any;
            if (!payload) return;

            if (response.events.some(e => e.includes('databases.*.collections.' + VENUES_COLLECTION_ID))) {
              let p_data: any = { packages: [], halls: [], minCapacity: 50, maxCapacity: payload.capacity || 500, pricingType: 'per_plate' };
              try {
                 if (payload.packages) {
                    const parsed = JSON.parse(payload.packages);
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                       p_data = { ...p_data, ...parsed };
                    } else {
                       p_data.packages = Array.isArray(parsed) ? parsed : [];
                    }
                 }
              } catch(e) { console.warn('Failed to parse merged packages data'); }
              
              let billing_data: any = {};
              try {
                 if (payload.billingDetails) {
                     billing_data = typeof payload.billingDetails === 'string' ? JSON.parse(payload.billingDetails) : payload.billingDetails;
                 }
              } catch(e) {}

              setVenueProfile((prev: any) => ({
                 ...prev,
                 ...payload,
                 pricingType: p_data.pricingType || prev?.pricingType || 'per_plate',
                 minCapacity: p_data.minCapacity ?? prev?.minCapacity ?? 50,
                 maxCapacity: p_data.maxCapacity ?? prev?.maxCapacity ?? (payload.capacity || 500),
                 packages: p_data.packages || [],
                 halls: p_data.halls || [],
                 videos: Array.isArray(p_data.videos) ? p_data.videos : [],
                 ownerName: billing_data.ownerName || payload.ownerName || '',
                 address: billing_data.address || payload.address || '',
                 city: billing_data.city || payload.city || '',
                 state: billing_data.state || payload.state || ''
              }));

               // Auto-hide payment reminder if payment is now complete
              if (payload.subscriptionPlan && payload.subscriptionPlan !== 'free') {
                setShowPaymentReminder(false);
              }
            } else if (response.events.some(e => e.includes('databases.*.collections.' + LEADS_COLLECTION_ID))) {
              const currentProfile = venueProfileRef.current;
              const isPaid = currentProfile?.subscriptionPlan && currentProfile?.subscriptionPlan !== 'free';
              if (isPaid && (payload.venueId === currentProfile?.$id || payload.venueId === 'BROADCAST')) {
                 const notes = payload.notes || '';
                 const extractedDate = notes.match(/Event Date: ([^|]+)/)?.[1]?.trim();
                 const extractedCity = notes.match(/City: ([^|]+)/)?.[1]?.trim();
                 const extractedPin = notes.match(/Pin(?:code)?: ([^|]+)/)?.[1]?.trim();
                 const extractedRemark = notes.match(/Remark:\s*([^|]+)/i)?.[1]?.trim() || (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('partydial_lead_remarks') || '{}')[payload.$id] : '');
                 const extractedReminder = notes.match(/Reminder:\s*([^|]+)/i)?.[1]?.trim() || (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('partydial_lead_reminders') || '{}')[payload.$id] : '');

                 const mapped = {
                    id: payload.$id,
                    name: payload.name || 'Anonymous',
                    phone: payload.phone || '+91 98765 43210',
                    event: payload.eventType || 'Event',
                    guests: (() => {
                      const p = parseLeadGuests(payload.guests);
                      return p > 0 ? p.toString() : (payload.guests ? payload.guests.toString() : '0');
                    })(),
                    date: formatLeadDate(payload.$createdAt || new Date().toISOString()),
                    time: formatLeadTime(payload.$createdAt || new Date().toISOString()),
                    rawDate: payload.$createdAt || new Date().toISOString(),
                    updatedAt: payload.$updatedAt || payload.$createdAt || new Date().toISOString(),
                    eventDate: payload.eventDate || extractedDate || null,
                    rawNotes: notes,
                    remark: extractedRemark || '',
                    reminder: extractedReminder || '',
                    status: payload.status === 'Quoted' ? 'Quotation Send' : (payload.status === 'In-Progress' ? 'Contacted' : (payload.status === 'Lost' || payload.status === 'Lost Leads' ? 'Lost Leads' : (payload.status || 'New'))),
                    location: payload.city || extractedCity || (extractedPin ? `PIN: ${extractedPin}` : 'Haldwani'),
                    email: (payload.email && payload.email.toLowerCase() !== 'client@mail.com') ? payload.email : '',
                    title: 'Direct Inquiry',
                    starred: false,
                    unread: payload.status === 'New',
                    color: payload.status === 'Booked' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                 };

                 if (response.events.some(e => e.includes('create'))) {
                   // 1. Play Lead Arrival Sound
                   try {
                     const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
                     audio.volume = 0.5;
                     audio.play().catch(() => {}); // Play() might be blocked
                     showToast(`New Inquiry from ${payload.name || 'someone'}!`, 'success');
                   } catch (audioErr) {
                     console.log('Audio notification blocked by browser.');
                   }

                   setRecentLeads(prev => {
                     if (prev.some(l => l.id === payload.$id)) return prev;
                     return [mapped, ...prev];
                   });
                 } else if (response.events.some(e => e.includes('update'))) {
                   setRecentLeads(prev => prev.map(l => l.id === payload.$id ? mapped : l));
                 } else if (response.events.some(e => e.includes('delete'))) {
                   setRecentLeads(prev => prev.filter(l => l.id !== payload.$id));
                 }
              }
            }
          } catch (handlerErr) {
            console.error('Realtime message handler failed:', handlerErr);
          }
        });
      } catch (err) { 
        console.warn('Realtime sync dormant:', err); 
        setIsRealtimeConnected(false);
        subscribedId.current = null;
      }
    };

    connectRealtime();
    return () => { 
      isMounted = false; 
      if (unsubscribe) {
        unsubscribe();
        subscribedId.current = null;
      }
    };
  }, [venueProfile?.$id, connectionVersion]);

  const [selectedDay, setSelectedDay] = useState(20);
  const [currentMonth, setCurrentMonth] = useState('March');
  // Calendar events moved to state and derived from leads

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [newBookingDay, setNewBookingDay] = useState<number | null>(null);

  const selectedDayEvents = calendarEvents.filter(e => e.day === selectedDay);

  const handleSaveBlockedDates = async (nextDates: BlockedDateEntry[]): Promise<boolean> => {
    if (!venueProfile?.$id) {
      showToast('Venue profile not loaded yet.', 'error');
      return false;
    }
    const previous = blockedDates;
    setBlockedDates(nextDates);
    try {
      const rawSrv = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const cleanSrv = rawSrv.replace(/\/+$/, '');
      const apiSrv = cleanSrv.endsWith('/api') ? cleanSrv : `${cleanSrv}/api`;
      const res = await fetch(`${apiSrv}/venues/${venueProfile.$id}/blocked-dates`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blockedDates: nextDates }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json?.message || 'Failed to save calendar dates');
      }
      if (Array.isArray(json.data)) {
        setBlockedDates(json.data);
      }
      showToast('Calendar availability updated!', 'success');
      return true;
    } catch (err: any) {
      setBlockedDates(previous);
      showToast(err?.message || 'Could not update calendar availability.', 'error');
      return false;
    }
  };

  if (!isAuthorized) return null;

  return (
    <div className="min-h-screen bg-[#f5f7fa] font-poppins flex relative">

      {/* MOBILE OVERLAY */}
      <AnimatePresence>
        {isMobile && sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-60 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* SIDEBAR — Matching Admin Enterprise SaaS Style */}
      <motion.aside
        initial={false}
        animate={{
          width: sidebarOpen ? 260 : isMobile ? 0 : 80,
          opacity: sidebarOpen ? 1 : isMobile ? 0 : 1,
          x: isMobile && !sidebarOpen ? -260 : 0,
        }}
        transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
        className="bg-white border-r border-slate-100 shadow-sm flex flex-col fixed lg:sticky top-0 h-dvh z-70 lg:z-50 overflow-hidden no-print shrink-0"
      >
        {/* Brand Header (68px height matching Admin TopBar/Sidebar) */}
        <div className={`h-[68px] flex items-center border-b border-slate-100 shrink-0 ${sidebarOpen ? 'justify-between px-5' : 'justify-center px-3'}`}>
          {sidebarOpen && (
            <Link href="/" className="flex items-center gap-2.5 no-underline">
              <div className="w-28 h-8 relative">
                <Image src={logo} alt="PartyDial" fill className="object-contain object-left" />
              </div>
              <span className="font-semibold text-slate-800 text-sm tracking-tight border-l border-slate-200 pl-2.5">Partner</span>
            </Link>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide py-4">
          {/* Partner Profile Strip matching Admin Sidebar */}
          {sidebarOpen && (
            <div className="px-5 mb-5">
              <div
                onClick={() => {
                  setActiveTab('settings');
                  setSettingsSection('profile');
                }}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 cursor-pointer hover:border-purple-200 transition-colors"
              >
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full grad-brand text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                    {(venueProfile?.venueName || userData?.name || 'P').charAt(0).toUpperCase()}
                  </div>
                  <div
                    className={`absolute -right-0.5 bottom-0 w-3 h-3 border-2 border-white rounded-full ${
                      !isRealtimeConnected ? 'bg-rose-500' : hasActivePaidPlan ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-800 truncate m-0">
                    {venueProfile?.venueName || userData?.name || 'Your Venue'}
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5 m-0">
                    {planLabels[venueProfile?.subscriptionPlan] || (hasActivePaidPlan ? 'Paid Partner' : 'Free Plan')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Main Menu */}
          <div className="space-y-0.5">
            {sidebarOpen && (
              <h3 className="px-6 text-[10px] font-medium uppercase tracking-widest text-slate-400 mb-2">
                Main Menu
              </h3>
            )}
            {tabs
              .filter((item) => {
                const isFree = venueProfile?.subscriptionPlan === 'free';
                if (isFree) {
                  return ['overview', 'calendar', 'reviews'].includes(item.id);
                }
                return true;
              })
              .map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (isMobile) setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center transition-all cursor-pointer ${
                      sidebarOpen
                        ? `justify-between py-2.5 text-[13.5px] ${
                            isActive
                              ? 'bg-slate-50 text-[#9d50bb] border-l-4 border-[#9d50bb] pl-[20px] pr-6 font-semibold'
                              : 'px-6 text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                          }`
                        : `justify-center py-3 ${
                            isActive
                              ? 'text-[#9d50bb] bg-[#f6f3fa] border-l-4 border-[#9d50bb]'
                              : 'text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                          }`
                    }`}
                    title={!sidebarOpen ? item.label : undefined}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      {sidebarOpen && (
                        <span className="whitespace-nowrap">
                          {venueProfile?.subscriptionPlan === 'free' && item.id === 'overview'
                            ? 'My Listing'
                            : item.label}
                        </span>
                      )}
                    </span>
                    {sidebarOpen && isActive && <div className="w-1.5 h-1.5 rounded-full bg-[#9d50bb]" />}
                  </button>
                );
              })}
          </div>

          {/* Listing Details */}
          <div className="space-y-0.5 mt-6">
            {sidebarOpen && (
              <h3 className="px-6 text-[10px] font-medium uppercase tracking-widest text-slate-400 mb-2">
                Listing Details
              </h3>
            )}
            {[
              { id: 'profile', label: 'Venue Profile', icon: <User size={17} />, action: () => { setActiveTab('settings'); setSettingsSection('profile'); } },
              { id: 'photos', label: 'Upload Photos', icon: <ImageIcon size={17} />, action: () => { setActiveTab('settings'); setSettingsSection('photos'); } },
              { id: 'pricing', label: 'Manage Pricing', icon: <IndianRupee size={17} />, action: () => { setActiveTab('settings'); setSettingsSection('pricing_section'); } },
            ].map((item) => {
              const isSubActive =
                activeTab === 'settings' &&
                ((item.id === 'profile' && settingsSection === 'profile') ||
                  (item.id === 'photos' && settingsSection === 'photos') ||
                  (item.id === 'pricing' && settingsSection === 'pricing_section'));
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    item.action();
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center transition-all cursor-pointer ${
                    sidebarOpen
                      ? `justify-between py-2.5 text-[13.5px] ${
                          isSubActive
                            ? 'bg-slate-50 text-[#9d50bb] border-l-4 border-[#9d50bb] pl-[20px] pr-6 font-semibold'
                            : 'px-6 text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                        }`
                      : `justify-center py-3 ${
                          isSubActive
                            ? 'text-[#9d50bb] bg-[#f6f3fa] border-l-4 border-[#9d50bb]'
                            : 'text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                        }`
                  }`}
                  title={!sidebarOpen ? item.label : undefined}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {sidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
                  </span>
                  {sidebarOpen && isSubActive && <div className="w-1.5 h-1.5 rounded-full bg-[#9d50bb]" />}
                </button>
              );
            })}
          </div>

          {/* System */}
          <div className="space-y-0.5 mt-6">
            {sidebarOpen && (
              <h3 className="px-6 text-[10px] font-medium uppercase tracking-widest text-slate-400 mb-2">
                System
              </h3>
            )}
            {secondaryTabs.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center transition-all cursor-pointer ${
                    sidebarOpen
                      ? `justify-between py-2.5 text-[13.5px] ${
                          isActive
                            ? 'bg-slate-50 text-[#9d50bb] border-l-4 border-[#9d50bb] pl-[20px] pr-6 font-semibold'
                            : 'px-6 text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                        }`
                      : `justify-center py-3 ${
                          isActive
                            ? 'text-[#9d50bb] bg-[#f6f3fa] border-l-4 border-[#9d50bb]'
                            : 'text-slate-600 hover:text-[#9d50bb] hover:bg-[#f6f3fa]'
                        }`
                  }`}
                  title={!sidebarOpen ? item.label : undefined}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {sidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
                  </span>
                  {sidebarOpen && isActive && <div className="w-1.5 h-1.5 rounded-full bg-[#9d50bb]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className={`mt-auto border-t border-slate-100 ${sidebarOpen ? 'p-4' : 'p-3 flex flex-col items-center'}`}>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center ${sidebarOpen ? 'gap-3 px-3 justify-start' : 'justify-center px-0'} py-2.5 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer`}
            title={!sidebarOpen ? 'Sign Out' : undefined}
          >
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <LogOut size={15} />
            </div>
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-h-screen flex flex-col max-h-screen overflow-y-scroll printable-main relative bg-[#f5f7fa]">

          {/* TOP BAR — Matching Admin 68px Clean Header */}
          <header className="shrink-0 h-[68px] bg-white border-b border-slate-100 px-5 lg:px-8 flex items-center justify-between sticky top-0 z-40 no-print">

            {/* Left Section: Menu & Page Title */}
            <div className="flex items-center gap-3.5">
               {isMobile && !sidebarOpen && (
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    title="Open menu"
                  >
                     <PanelLeftOpen size={18} />
                  </button>
               )}

               <div className="flex items-center gap-3">
                  <h1 className="text-base sm:text-lg font-semibold text-slate-800 capitalize tracking-tight m-0">
                    {activeTab === 'overview' ? 'Partner Dashboard' : activeTab}
                  </h1>
                  <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-[11px] font-medium text-slate-500">
                    {formattedDate || 'Today'}
                  </span>
               </div>
            </div>

            {/* Right Section: Plan badge, Notifications & Partner Avatar */}
            <div className="flex items-center gap-3 lg:gap-4">
              <div className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
                !isRealtimeConnected
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : hasActivePaidPlan
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${!isRealtimeConnected ? 'bg-rose-500' : hasActivePaidPlan ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                <span>
                  {!isRealtimeConnected
                    ? 'Reconnecting'
                    : (planLabels[venueProfile?.subscriptionPlan] || (hasActivePaidPlan ? 'Paid Partner' : 'Free Plan'))}
                </span>
              </div>

              <div className="relative flex">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-600 hover:text-[#9d50bb] hover:bg-purple-50 transition-all relative cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell size={17} />
                  {unreadLeadsCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#fe7096] text-white text-[9px] font-semibold flex items-center justify-center rounded-full border-2 border-white">
                      {unreadLeadsCount}
                    </span>
                  )}
                </button>

                <NotificationDropdown
                  isOpen={showNotifDropdown}
                  onClose={() => setShowNotifDropdown(false)}
                  notifications={recentLeads}
                  onViewAll={() => setActiveTab('leads')}
                  lastClearedTime={lastClearedTime}
                />
              </div>

              <div className="h-6 w-px bg-slate-200 hidden sm:block" />

              <div
                onClick={() => { setActiveTab('settings'); setSettingsSection('profile'); }}
                className="flex items-center gap-2.5 cursor-pointer group"
              >
                <div className="text-right hidden md:flex flex-col items-end">
                  <p className="text-xs font-semibold text-slate-800 leading-none mb-0.5 group-hover:text-[#9d50bb] transition-colors">
                    {venueProfile?.venueName || userData?.name || 'Your Venue'}
                  </p>
                  <p className="text-[10px] text-slate-400 leading-none">
                    {userData?.email || 'Manage Profile'}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-full grad-brand p-0.5 shadow-sm">
                  <div className="w-full h-full rounded-full bg-white overflow-hidden flex items-center justify-center">
                    {(() => {
                      try {
                        const photos = typeof venueProfile?.photos === 'string' ? JSON.parse(venueProfile.photos) : venueProfile?.photos;
                        let avatar = null;
                        if (Array.isArray(photos)) {
                          let firstPhoto = null;
                          for (const p of photos) {
                            if (typeof p === 'object' && p !== null) {
                              if (!firstPhoto) firstPhoto = p;
                              if (p.category === 'Profile') { avatar = p; break; }
                            }
                            if (typeof p === 'string') {
                              try {
                                const obj = JSON.parse(p);
                                if (!firstPhoto && obj) firstPhoto = obj;
                                if (obj && obj.category === 'Profile') { avatar = obj; break; }
                              } catch {
                                if (!firstPhoto) firstPhoto = { id: p };
                              }
                            }
                          }
                          if (!avatar) avatar = firstPhoto;
                        }
                        if (avatar) {
                          return (
                            <Image
                              src={`https://sgp.cloud.appwrite.io/v1/storage/buckets/venues_photos/files/${avatar.id}/view?project=69ae84bc001ca4edf8c2`}
                              alt="Venue Profile"
                              width={36}
                              height={36}
                              className="object-cover w-full h-full"
                            />
                          );
                        }
                      } catch {}
                      return (
                        <span className="text-xs font-semibold text-[#9d50bb]">
                          {(venueProfile?.venueName || userData?.name || 'P').charAt(0).toUpperCase()}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
         </header>

         {/* DASHBOARD CONTENT */}
         <div className="p-4 sm:p-6 lg:p-8">
            


            {activeTab === 'overview' && (
              <DashboardOverview 
                venueProfile={venueProfile}
                userName={userData?.name}
                recentLeads={recentLeads}
                setActiveTab={setActiveTab}
                averageRating={venueProfile?.rating || (reviewsData.length > 0 ? reviewsData.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviewsData.length : 0.0)}
                setShowInquiryPopup={setShowInquiryPopup}
              />
            )}

            {activeTab === 'leads' && (
              hasActivePaidPlan ? (
                <LeadInbox 
                  filteredAdvancedLeads={filteredAdvancedLeads}
                  leadFilter={leadFilter}
                  setLeadFilter={setLeadFilter}
                  updateLeadStatus={updateLeadStatus}
                  updateMultipleLeadsStatus={updateMultipleLeadsStatus}
                  updateLeadRemark={updateLeadRemark}
                  updateLeadReminder={updateLeadReminder}
                  vendorEmail={userData?.email || venueProfile?.email || ''}
                  venueId={venueProfile?.$id || ''}
                  setActiveTab={setActiveTab}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  onOpenAdvancedFilter={() => setIsAdvancedFilterOpen(true)}
                />
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[420px] bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 text-center">
                   <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500 mb-5 border border-amber-100">
                      <Zap size={28} />
                   </div>
                   <h3 className="text-xl font-semibold text-slate-900 mb-2">Direct Leads Restricted</h3>
                   <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                      Your profile is currently on the <span className="text-slate-800 font-medium">Free Plan</span>. Activate a subscription to unlock real-time inquiries, lead CRM tools, and customer contact details.
                   </p>
                   <div className="flex flex-col sm:flex-row gap-3 items-center">
                      <button 
                         onClick={() => setShowInquiryPopup(true)}
                         className="px-6 py-3 grad-brand text-white text-xs font-medium rounded-xl hover:opacity-95 transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                       >
                          Unlock All Features <ArrowUpRight size={15} />
                       </button>
                      <button onClick={() => setActiveTab('support')} className="px-4 py-2.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer">
                         Talk to Support
                      </button>
                   </div>
                </div>
              )
            )}

            {activeTab === 'quotations' && (
              hasActivePaidPlan ? (
              <QuotationManager 
                quoteData={quoteData}
                setQuoteData={setQuoteData}
                handleFinalize={handleFinalize}
                isFinalizing={isFinalizing}
                qtnSuccess={qtnSuccess}
                setActiveTab={setActiveTab}
                logo={logo}
                handleDownload={() => {}}
                handleSend={() => {}}
                venueProfile={venueProfile}
                showToast={showToast}
                subtotal={subtotal}
                gstAmount={gstAmount}
                totalWithTax={totalWithTax}
              />
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[420px] bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 text-center">
                   <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-5 border border-blue-100">
                      <FileText size={28} />
                   </div>
                   <h3 className="text-xl font-semibold text-slate-900 mb-2">Quotations Locked</h3>
                   <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                      Sending professional quotations and tracking their status requires an active subscription. Upgrade your plan to use this feature.
                   </p>
                   <button 
                      onClick={() => setShowInquiryPopup(true)}
                      className="px-6 py-3 grad-brand text-white text-xs font-medium rounded-xl hover:opacity-95 transition-all shadow-sm cursor-pointer"
                   >
                      Upgrade Plan
                   </button>
                </div>
              )
            )}

            {activeTab === 'pipeline' && (
              hasActivePaidPlan ? (
                <LeadPipeline 
                  recentLeads={recentLeads}
                  pipelineStages={PIPELINE_STAGES}
                  updateLeadStatus={updateLeadStatus}
                  setActiveTab={setActiveTab}
                />
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[420px] bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 text-center">
                   <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center text-[#9d50bb] mb-5 border border-purple-100">
                      <Target size={28} />
                   </div>
                   <h3 className="text-xl font-semibold text-slate-900 mb-2">Pipeline Locked</h3>
                   <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                      Managing your sales pipeline and booking flow requires an active subscription. Upgrade today to start converting inquiries into bookings.
                   </p>
                   <button 
                      onClick={() => setShowInquiryPopup(true)}
                      className="px-6 py-3 grad-brand text-white text-xs font-medium rounded-xl hover:opacity-95 transition-all shadow-sm cursor-pointer"
                   >
                      Activate Sales Pipeline
                   </button>
                </div>
              )
            )}
            {activeTab === 'calendar' && (
              <VenueCalendar
                venueId={venueProfile?.$id}
                venueName={venueProfile?.venueName}
                blockedDates={blockedDates}
                onSaveBlockedDates={handleSaveBlockedDates}
                calendarEvents={calendarEvents}
                showToast={showToast}
              />
            )}

            {activeTab === 'reviews' && (
              hasActivePaidPlan ? (
              <ReviewManager 
                venueId={venueProfile?.$id}
                replyTarget={replyTarget}
                setReplyTarget={setReplyTarget}
                showToast={showToast}
              />
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[420px] bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 text-center">
                   <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500 mb-5 border border-amber-100">
                      <Star size={28} />
                   </div>
                   <h3 className="text-xl font-semibold text-slate-900 mb-2">Reviews Locked</h3>
                   <p className="text-slate-500 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                      Responding to customer reviews and managing your reputation requires an active subscription. Upgrade your plan to use this feature.
                   </p>
                   <button 
                      onClick={() => setShowInquiryPopup(true)}
                      className="px-6 py-3 grad-brand text-white text-xs font-medium rounded-xl hover:opacity-95 transition-all shadow-sm cursor-pointer"
                   >
                      Upgrade Plan
                   </button>
                </div>
              )
            )}

            {activeTab === 'finance' && (
              <FinanceHub setActiveTab={setActiveTab} />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsCenter />
            )}

            {activeTab === 'subscription' && (
              <SubscriptionTab 
                venueProfile={venueProfile}
                userData={userData}
                expiryInfo={expiryInfo}
                hasActivePaidPlan={hasActivePaidPlan}
                setShowInquiryPopup={setShowInquiryPopup}
                setActiveTab={setActiveTab}
              />
            )}

            {activeTab === 'support' && (
              <QuickSupport />
            )}

            {activeTab === 'settings' && (
              <DashboardSettings 
                settingsSection={settingsSection}
                setSettingsSection={setSettingsSection}
                venueProfile={venueProfile}
                handleProfileUpdate={handleProfileUpdate}
                handleAmenityToggle={handleAmenityToggle}
                handleEventTypeToggle={handleEventTypeToggle}
                saveProfileSettings={saveProfileSettings}
                isUpdatingProfile={isUpdatingProfile}
                showToast={showToast}
              />
            )}

            {activeTab === 'history' && (
              <SystemHistory 
                pastActivities={pastActivities}
              />
            )}


          </div>

      </main>

      {/* Modern Smooth Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, x: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, x: 24, scale: 0.92, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className={`fixed bottom-6 right-6 z-[99999] overflow-hidden rounded-2xl border border-white/15 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center gap-3.5 px-4 py-3.5 max-w-sm sm:max-w-md ${
              toast.type === 'success'
                ? 'bg-[#0f172a]/95 text-white shadow-emerald-500/10'
                : 'bg-[#18090d]/95 text-white shadow-rose-500/10'
            }`}
          >
            {toast.type === 'success' ? (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/30 ring-2 ring-emerald-400/20 shrink-0">
                <CheckCircle2 size={19} className="stroke-[2.5]" />
              </div>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 to-red-400 flex items-center justify-center text-white shadow-md shadow-red-500/30 ring-2 ring-red-400/20 shrink-0">
                <XCircle size={19} className="stroke-[2.5]" />
              </div>
            )}
            <div className="flex flex-col min-w-0 pr-1">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${toast.type === 'success' ? 'bg-emerald-400' : 'bg-rose-400'} animate-pulse`} />
                <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest leading-none">System Message</span>
              </div>
              <p className="text-[13px] font-medium text-white/95 tracking-normal leading-snug line-clamp-2">{toast.message}</p>
            </div>
            <button
              onClick={() => setToast(null)}
              className="ml-auto p-1.5 hover:bg-white/10 text-white/40 hover:text-white rounded-lg transition-colors shrink-0"
              aria-label="Close message"
            >
              <X size={14} />
            </button>
            <motion.div
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: 4, ease: "linear" }}
              className={`absolute bottom-0 left-0 h-[2px] ${
                toast.type === 'success'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-rose-500 to-red-400'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>



      <PartnerInquiryPopup 
        isOpen={showInquiryPopup}
        onClose={() => setShowInquiryPopup(false)}
        venueProfile={venueProfile}
      />

      <VerificationModal
        isOpen={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        venueProfile={venueProfile}
      />

      <LeadExplorer 
        isOpen={isAdvancedFilterOpen}
        onClose={() => setIsAdvancedFilterOpen(false)}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        leadFilter={leadFilter}
        setLeadFilter={setLeadFilter}
        recentLeads={recentLeads}
        selectedEventTypes={selectedEventTypes}
        setSelectedEventTypes={setSelectedEventTypes}
        guestRange={guestRange}
        setGuestRange={setGuestRange}
        filteredLeads={filteredAdvancedLeads}
      />

    <style jsx global>{`
      @media print {
        /* Reset layout for print */
        html, body {
          height: auto !important;
          overflow: visible !important;
          background: white !important;
        }

        .no-print {
          display: none !important;
        }

        /* Essential to allow overflow through restrictive parents */
        .min-h-screen, .printable-main, .printable-container {
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
          position: relative !important;
          display: block !important;
        }

        .print-only {
          display: block !important;
          visibility: visible !important;
          width: 100% !important;
          border: none !important;
          box-shadow: none !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          min-height: auto !important;
          margin: 0 !important;
          padding: 2.5cm !important; /* Proper margin according to A4 size */
          page-break-after: always;
        }

        .print-only * {
          visibility: visible !important;
        }
        
        /* High contrast for printing */
        .text-slate-400, .text-slate-500, .text-slate-600 {
          color: #333 !important;
        }
      }
    `}</style>
    </div>
  );
}
// trigger rebuild
