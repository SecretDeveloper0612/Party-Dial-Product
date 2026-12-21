/* eslint-disable @typescript-eslint/no-unused-vars, @next/next/no-img-element, @typescript-eslint/no-explicit-any */
'use client';
import { account, ID } from '@/lib/appwrite';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  MapPin, 
  User, 
  UserPlus,
  LogOut,
  Menu,
  X,
  Download,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Phone,
  Building2,
  Ticket,
  Home,
  LayoutGrid,
  Plus,
  Compass
} from 'lucide-react';
import { useEffect, useState, useMemo, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import VenueSearch from './navbar/VenueSearch';
import { looksLikeSeoFilterSlug } from '@/shared/utils/seo-utils';
import CitySelector from './navbar/CitySelector';
import UserActions from './navbar/UserActions';
import CategoryNavigation from './navbar/CategoryNavigation';
import MobileOtpAuthForm from './auth/MobileOtpAuthForm';

const tickerTexts = [
  "Discover Verified Event Venues Across Uttarakhand",
  "Direct Venue Enquiries • Zero Brokerage",
  "Banquet Halls, Wedding Lawns, Resorts & Party Spaces",
  "Host Live Parties & Sell QR Event Passes Online"
];

const Ticker = () => {
  const [tickerIndex, setTickerIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerTexts.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);
  
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={tickerIndex}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        className="text-white absolute w-full text-center font-bold drop-shadow-sm"
      >
        {tickerTexts[tickerIndex]}
      </motion.span>
    </AnimatePresence>
  );
};

export default function Header() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [navSearchQuery, setNavSearchQuery] = useState(
    () => searchParams?.get('q') || ''
  );
  const [navSelectedCity, setNavSelectedCity] = useState(
    () => searchParams?.get('city') || searchParams?.get('location') || ''
  );

  useEffect(() => {
    const urlCity = searchParams?.get('city') || searchParams?.get('location') || '';
    const urlQuery = searchParams?.get('q') || '';
    const syncTimer = window.setTimeout(() => {
      if (urlCity) setNavSelectedCity(urlCity);
      if (urlQuery) setNavSearchQuery(urlQuery);
    }, 0);
    return () => window.clearTimeout(syncTimer);
  }, [searchParams]);

  const buildVenueSearchUrl = (query: string, cityValue: string) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    const resolvedCity =
      cityValue ||
      (typeof window !== 'undefined' ? localStorage.getItem('partydial_recent_city') || '' : '');
    if (resolvedCity) params.set('city', resolvedCity);
    const qs = params.toString();
    return qs ? `/venues?${qs}` : '/venues';
  };

  const handleNavbarSearch = (query: string) => {
    router.push(buildVenueSearchUrl(query, navSelectedCity));
  };

  const handleNavbarCitySelect = (city: string) => {
    setNavSelectedCity(city);
    if (pathname === '/venues') {
      router.push(buildVenueSearchUrl(navSearchQuery, city));
    }
  };
  
  // Auth Modal State
  const [authModal, setAuthModal] = useState<{ isOpen: boolean, type: 'signin' | 'signup' | 'otp' | 'forgot_password' }>({ isOpen: false, type: 'signin' });
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).isAuthModalOpen = authModal.isOpen;
      window.dispatchEvent(new CustomEvent('auth-modal-change', { detail: authModal.isOpen }));
    }
  }, [authModal.isOpen]);

  const [showPassword, setShowPassword] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(45);
  const [authUserId, setAuthUserId] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const otpRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  
  // Inline Phone Verification State
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [showPhoneOtp, setShowPhoneOtp] = useState(false);
  const [inlineOtp, setInlineOtp] = useState('');

  // Sign Up Data
  const [signupData, setSignupData] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '', agreeTerms: false
  });

  // Auth State
  const [user, setUser] = useState<any>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [signinData, setSigninData] = useState({ email: '', password: '' });

  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const isMountedRef = useRef(false);

  const checkSession = async () => {
    try {
      const session = await account.get();
      if (!isMountedRef.current) return;
      const isMasterAdmin = session.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@partydial.com");
      
      if (isMasterAdmin) {
        await account.deleteSession('current').catch(() => {});
        if (!isMountedRef.current) return;
        setUser(null);
        setAuthError('Admins cannot login to the user portal.');
        if (!authModal.isOpen) {
          setAuthModal({ isOpen: true, type: 'signin' });
        }
      } else {
        setUser(session);
      }
    } catch (error) {
      if (isMountedRef.current) setUser(null);
    } finally {
      if (isMountedRef.current) setIsCheckingSession(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('login') === 'true') {
      setAuthModal({ isOpen: true, type: 'signin' });
      router.replace(pathname);
    }
  }, [searchParams, pathname, router]);
  useEffect(() => {
    isMountedRef.current = true;
    checkSession();
    const handleOpenAuthModal = (e: Event) => {
      const customEvent = e as CustomEvent<'signin' | 'signup' | 'otp' | 'forgot_password'>;
      setAuthModal({ isOpen: true, type: customEvent.detail || 'signin' });
    };
    window.addEventListener('auth-change', checkSession);
    window.addEventListener('open-auth-modal', handleOpenAuthModal);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('auth-change', checkSession);
      window.removeEventListener('open-auth-modal', handleOpenAuthModal);
    };
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      console.log('✅ PWA Install Prompt Captured');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);


  const handleGoogleLogin = async () => {
    try {
      const { startGoogleOAuth } = await import('@/lib/googleOAuth');
      await startGoogleOAuth(`${window.location.pathname}${window.location.search}`);
    } catch (error) {
      console.error('Google login failed:', error);
      alert('Google login failed. Please try again.');
    }
  };

  const handleDownloadApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      // Logic for iOS or desktop where beforeinstallprompt isn't triggered
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      if (isIOS) {
        alert('To install PartyDial on iPhone:\n\n1. Tap the Share button (square with arrow) at the bottom\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" at the top right');
      } else {
        alert('To install the PartyDial web app:\n\n1. Click the "Install" icon in your browser address bar\nOR\n2. Open browser menu (...) and select "Install App"');
      }
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (authModal.type === 'otp' && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [authModal.type, resendTimer]);

  const pwStrength = useMemo(() => {
    const pass = signupData.password;
    if (!pass) return { label: 'None', color: 'bg-slate-100' };
    let score = pass.length > 8 ? 1 : 0;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    if (score < 2) return { label: 'Weak', color: 'bg-red-400' };
    if (score < 4) return { label: 'Medium', color: 'bg-yellow-400' };
    return { label: 'Strong', color: 'bg-green-400' };
  }, [signupData.password]);

  
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [locationInput, setLocationInput] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const locationRef = useRef<HTMLDivElement>(null);

  // Fetch Location from Indian Post API
  useEffect(() => {
    const fetchLocations = async () => {
      if (locationInput.length < 3) {
        setSuggestions([]);
        return;
      }

      // Special Case for Haldwani (263139) and nearby areas
      if (locationInput === '263139') {
        const customSuggestions = [
          { display: 'Haldwani-263139', name: 'Haldwani', pincode: '263139' },
          { display: 'Kathgodam-263126', name: 'Kathgodam', pincode: '263126' },
          { display: 'Lalkuan-263131', name: 'Lalkuan', pincode: '263131' },
          { display: 'Mukhani-263139', name: 'Mukhani', pincode: '263139' },
          { display: 'Kaladhungi-263140', name: 'Kaladhungi', pincode: '263140' },
          { display: 'Bhowali-263132', name: 'Bhowali', pincode: '263132' },
          { display: 'Nainital-263001', name: 'Nainital', pincode: '263001' },
          { display: 'Damuadhunga-263126', name: 'Damuadhunga', pincode: '263126' },
          { display: 'Dahariya-263139', name: 'Dahariya', pincode: '263139' },
          { display: 'Lamachaur-263139', name: 'Lamachaur', pincode: '263139' },
          { display: 'Kamaluaganja-263139', name: 'Kamaluaganja', pincode: '263139' }
        ];
        setSuggestions(customSuggestions);
        setIsLoadingLocations(false);
        return;
      }

      setIsLoadingLocations(true);
      try {
        const isPincode = /^\d+$/.test(locationInput);
        const url = isPincode 
          ? `/api/pincode/${locationInput}`
          : `/api/postoffice/${locationInput}`;
        
        const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        if (Array.isArray(data) && data[0]?.Status === 'Success') {
          const offices = data[0].PostOffice || [];
          const filteredOffices = offices.filter((office: any) => 
            office.State && office.State.toLowerCase() === 'uttarakhand'
          );
          
          const formattedSuggestions = filteredOffices.map((office: any) => ({
            display: `${office.Name}-${office.Pincode}`,
            name: office.Name,
            pincode: office.Pincode
          }));
          const uniqueSuggestions = Array.from(new Set(formattedSuggestions.map((s: any) => s.display)))
            .map(display => formattedSuggestions.find((s: any) => s.display === display));
          
          setSuggestions(uniqueSuggestions);
        } else {
          setSuggestions([]);
        }
      } catch (error) {
        console.error('Error fetching locations:', error);
        setSuggestions([]);
      } finally {
        setIsLoadingLocations(false);
      }
    };

    const debounceTimer = setTimeout(fetchLocations, 500);
    return () => clearTimeout(debounceTimer);
  }, [locationInput]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  if (
    pathname === '/event-inquiry' ||
    pathname?.startsWith('/event-inquiry') ||
    pathname?.startsWith('/host-party') ||
    pathname?.startsWith('/parties/') ||
    pathname?.startsWith('/terms') ||
    pathname === '/login' ||
    pathname?.startsWith('/login') ||
    pathname === '/signup' ||
    pathname?.startsWith('/signup') ||
    pathname?.startsWith('/forgot-password') ||
    pathname?.startsWith('/reset-password') ||
    pathname?.startsWith('/auth')
  ) {
    return null;
  }

  const isPartyRoute =
    pathname?.startsWith('/parties') ||
    pathname?.startsWith('/host-party') ||
    pathname?.startsWith('/my-tickets');

  const pathSegments = (pathname || '').split('/').filter(Boolean);
  const isVenueListingSeoSubroute =
    pathSegments[0] === 'venues' &&
    ((pathSegments.length === 2 && looksLikeSeoFilterSlug(pathSegments[1])) ||
      (pathSegments.length === 3 &&
        pathSegments[2] !== 'reviews' &&
        pathSegments[2] !== 'videos'));

  const isIndividualVenuePage =
    (pathSegments[0] === 'venues' && pathSegments.length >= 2 && !isVenueListingSeoSubroute) ||
    (pathSegments.length === 3 && !['terms', 'parties', 'venues'].includes(pathSegments[0]));

  return (
    <>
      {isPartyRoute ? (
        /* DISTINCT PARTY & HOSTING HEADER (No Venue Search Bar or Venue Ticker) */
        <header className="relative z-50 w-full bg-white text-[#202124] border-b border-[#EAEAEA] shadow-[0_2px_16px_rgba(0,0,0,0.04)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Party Hosting Navigation"
              className="relative h-16 sm:h-[72px] flex items-center justify-between gap-4"
            >
              {/* Left: Brand */}
              <div className="flex items-center shrink-0">
                <Link href="/parties" prefetch={false} className="flex items-center shrink-0">
                  <img
                    src="/logo-nav-crisp.png"
                    alt="PartyDial"
                    width={132}
                    height={42}
                    className="h-9 sm:h-10 w-auto object-contain"
                  />
                </Link>
              </div>

              {/* Center: Party-Only Navigation Links (dead-center horizontally & vertically) */}
              <div className="hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 items-center gap-1.5 bg-[#F8F9FA] p-1.5 rounded-full border border-[#EAEAEA]">
                <Link
                  href="/parties"
                  prefetch={false}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                    pathname === '/parties' || (pathname?.startsWith('/parties/') ?? false)
                      ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  <Compass size={14} />
                  <span>Browse Parties</span>
                </Link>
                <Link
                  href="/host-party"
                  prefetch={false}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                    pathname?.startsWith('/host-party')
                      ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  <Plus size={14} />
                  <span>Host a Party</span>
                </Link>
                <Link
                  href="/my-tickets"
                  prefetch={false}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                    pathname?.startsWith('/my-tickets')
                      ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  <Ticket size={14} />
                  <span>My Tickets</span>
                </Link>
              </div>

              {/* Right: Switch to Venues + Account */}
              <div className="flex items-center justify-self-end gap-2.5 shrink-0">
                <Link
                  href="/venues"
                  prefetch={false}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-slate-700 hover:text-[#e11d48] bg-[#F8F9FA] hover:bg-white border border-[#EAEAEA] hover:border-[#e11d48]/40 transition-colors"
                >
                  <Building2 size={13} />
                  <span>Find Venues</span>
                </Link>
                <UserActions
                  user={user}
                  isCheckingSession={isCheckingSession}
                  onOpenAuthModal={(type) => setAuthModal({ isOpen: true, type })}
                  hideWishlist
                  onSignOut={async () => {
                    try {
                      const { account } = await import('@/lib/appwrite');
                      await account.deleteSession('current');
                    } catch {
                      // ignore
                    }
                    setUser(null);
                    window.dispatchEvent(new Event('auth-change'));
                  }}
                />
              </div>
            </nav>

            {/* Mobile Party Quick Nav */}
            <div className="md:hidden pb-3 flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/parties"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                  pathname?.startsWith('/parties')
                    ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 border border-[#EAEAEA]'
                }`}
              >
                Explore Parties
              </Link>
              <Link
                href="/host-party"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                  pathname?.startsWith('/host-party')
                    ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 border border-[#EAEAEA]'
                }`}
              >
                + Host Party
              </Link>
              <Link
                href="/my-tickets"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                  pathname?.startsWith('/my-tickets')
                    ? 'bg-gradient-to-r from-pd-pink to-pd-purple text-white shadow-sm'
                    : 'bg-[#F8F9FA] text-slate-700 border border-[#EAEAEA]'
                }`}
              >
                My Tickets
              </Link>
            </div>
          </div>
        </header>
      ) : (
        <>
          {/* 1. TOP BAR */}
          {pathname !== '/ai-search' && (
            <div className="bg-gradient-to-r from-pd-pink to-pd-purple text-white py-2 px-4 md:px-6 relative z-[60]">
              <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] md:text-xs font-semibold tracking-wider">
                <Link href="tel:+918679933302" className="flex items-center gap-2 hover:text-white/80 transition-colors shrink-0 group">
                  <div className="p-1 rounded-full bg-white/10 group-hover:bg-white/20 transition-colors"><Phone size={12} className="text-white" /></div>
                  <span className="tabular-nums">+91 86799 33302</span>
                </Link>
                <div className="hidden md:flex flex-1 justify-center overflow-hidden h-5 relative mx-10">
                  <Ticker />
                </div>
                <div className="flex items-center shrink-0">
                  <Link href="https://partner.partydial.com/login">
                    <button className="text-white/90 hover:text-white transition-colors flex items-center gap-1.5 text-[10px] md:text-xs font-semibold">
                      <Building2 size={14} className="text-white" />
                      <span>Register Your Venue</span>
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* 2. MAIN HEADER */}
          <header className="relative z-50 w-full bg-white border-b border-[#EAEAEA] shadow-[0_2px_16px_rgba(0,0,0,0.04)] transition-all duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              <nav
                aria-label="Main Navigation"
                className="h-16 sm:h-[72px] flex items-center justify-between gap-3 md:gap-5"
              >
                {/* Left: Brand Logo */}
                <Link href="/" prefetch={false} className="flex items-center shrink-0">
                  <div className="relative cursor-pointer hover:opacity-90 transition-opacity flex items-center">
                    <img
                      src="/logo-nav-crisp.png"
                      alt="PartyDial"
                      width={132}
                      height={42}
                      className="h-9 sm:h-10 w-auto object-contain"
                    />
                  </div>
                </Link>

                {/* Center: Search Bar + City Selector (Desktop & Tablet) */}
                <div className="hidden md:flex items-center flex-1 max-w-2xl gap-2.5">
                  <VenueSearch
                    value={navSearchQuery}
                    onChange={setNavSearchQuery}
                    onSearch={handleNavbarSearch}
                  />
                  <CitySelector
                    selectedCity={navSelectedCity}
                    onSelectCity={handleNavbarCitySelect}
                  />
                </div>

                {/* Right: Wishlist & User Account */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <UserActions
                    user={user}
                    isCheckingSession={isCheckingSession}
                    onOpenAuthModal={(type) => setAuthModal({ isOpen: true, type })}
                    onSignOut={async () => {
                      try {
                        const { account } = await import('@/lib/appwrite');
                        await account.deleteSession('current');
                      } catch {
                        // ignore
                      }
                      setUser(null);
                      window.dispatchEvent(new Event('auth-change'));
                    }}
                  />
                </div>
              </nav>

              {/* Mobile Search Bar */}
              <div className="md:hidden pb-3 flex items-center gap-2">
                <VenueSearch
                  value={navSearchQuery}
                  onChange={setNavSearchQuery}
                  onSearch={handleNavbarSearch}
                />
                <CitySelector
                  selectedCity={navSelectedCity}
                  onSelectCity={handleNavbarCitySelect}
                />
              </div>
            </div>

            {/* Second Navbar Row: Category Navigation (hidden on individual property landing pages) */}
            {!isIndividualVenuePage && (
              <CategoryNavigation
                activeCategory={searchParams?.get('category') || ''}
                selectedCity={navSelectedCity}
              />
            )}
          </header>
        </>
      )}

      {/* Mobile Menu Sidebar & Backdrop */}
      <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
              />
              
              {/* Sidebar */}
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: "tween", ease: "easeInOut", duration: 0.3 }}
                className="fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-white shadow-2xl z-[110] flex flex-col overflow-y-auto"
              >
                <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0">
                  <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center">
                    <img src="/logo-nav-crisp.png" alt="PartyDial" width={120} height={38} className="h-9 w-auto object-contain" />
                  </Link>
                  <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all">
                    <X size={24} />
                  </button>
                </div>

                <div className="p-5 space-y-6 flex-1">
                  {/* Mobile Navigation Links */}
                  <div className="flex flex-col gap-2">
                    <Link href="/" prefetch={false} onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3 p-4 bg-slate-50 rounded-xl text-sm font-bold text-slate-700 hover:text-pd-red transition-all">
                       <Home size={18} className="text-slate-400 group-hover:text-pd-red transition-colors" /> Home
                    </Link>
                    <Link href="/venues" prefetch={false} onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3 p-4 bg-slate-50 rounded-xl text-sm font-bold text-slate-700 hover:text-pd-red transition-all">
                       <Building2 size={18} className="text-slate-400 group-hover:text-pd-red transition-colors" /> Venues
                    </Link>
                    <Link href="/parties" prefetch={false} onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3 p-4 bg-rose-50 rounded-xl text-sm font-bold text-[#e11d48] transition-all">
                       <Ticket size={18} className="text-[#e11d48]" /> Live Parties &amp; Passes
                    </Link>
                    <Link href="/host-party" prefetch={false} onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3 p-4 bg-slate-50 rounded-xl text-sm font-bold text-slate-700 hover:text-pd-red transition-all">
                       <LayoutGrid size={18} className="text-violet-600" /> Host Your Party
                    </Link>
                    <Link href="/my-tickets" prefetch={false} onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3 p-4 bg-slate-50 rounded-xl text-sm font-bold text-slate-700 hover:text-pd-red transition-all">
                       <Ticket size={18} className="text-slate-400 group-hover:text-pd-red transition-colors" /> My QR Tickets
                    </Link>

                  </div>
                  
                  {user ? (
                      <div className="col-span-2 p-5 bg-slate-50 rounded-2xl flex items-center justify-between mt-2 shadow-sm">
                         <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
                            <div className="w-12 h-12 rounded-full bg-[#f43f5e]/10 text-[#f43f5e] flex items-center justify-center shrink-0">
                               <User size={24} strokeWidth={2.5} />
                            </div>
                            <div className="flex flex-col">
                               <p className="text-[11px] font-bold uppercase tracking-widest text-[#f43f5e] mb-0.5">Profile</p>
                               <p className="text-base font-extrabold text-slate-900 line-clamp-1">{user.name}</p>
                            </div>
                         </Link>
                         <button 
                          onClick={async () => {
                            await account.deleteSession('current');
                            setUser(null);
                            setIsMobileMenuOpen(false);
                            window.dispatchEvent(new Event('auth-change'));
                          }}
                          className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                         >
                           <LogOut size={22} strokeWidth={2.5} />
                         </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 w-full mt-2">
                        <button 
                          onClick={() => { setIsMobileMenuOpen(false); setAuthModal({ isOpen: true, type: 'signup' }); }}
                          className="w-full flex items-center justify-center gap-2 p-4 border border-slate-200 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-600 active:bg-slate-50"
                        >
                          <User size={16} /> <span>Signup</span>
                        </button>
                        <button 
                          onClick={() => { setIsMobileMenuOpen(false); setAuthModal({ isOpen: true, type: 'signup' }); }}
                          className="w-full flex items-center justify-center gap-2 p-4 bg-[#f43f5e] border border-[#f43f5e] rounded-xl text-xs font-bold uppercase tracking-widest text-white active:scale-95 transition-all"
                        >
                          <UserPlus size={16} /> <span>Join Now</span>
                        </button>
                      </div>
                    )}
                  
                  <div className="pt-6 border-t border-slate-100 mt-auto">
                    <button 
                      onClick={handleDownloadApp}
                      className="w-full bg-gradient-to-r from-[#f43f5e] to-purple-500 text-white rounded-2xl font-bold text-[15px] py-4 flex items-center justify-center gap-3 shadow-md hover:opacity-90 active:scale-[0.98] transition-all"
                    >
                      <Download size={22} strokeWidth={2.5} />
                      <span>Download App</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      {/* 3. AUTH MODAL SYSTEM */}
      <AnimatePresence>
        {authModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 overflow-y-auto no-scrollbar">
            <motion.div 
              onClick={() => setAuthModal({ ...authModal, isOpen: false })}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[4px] cursor-pointer"
              style={{ willChange: 'opacity, backdrop-filter', transform: 'translateZ(0)' }}
            ></motion.div>
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "tween", duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              style={{ willChange: "transform, opacity", transform: 'translateZ(0)' }}
              className="relative w-full max-w-[440px] bg-white rounded-3xl border border-[#EAEAEA] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col z-[110] transform-gpu"
              onClick={e => e.stopPropagation()}
            >
              {/* Top Subtle Rose Glow */}
              <div className="pointer-events-none absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-rose-50/90 to-transparent" />

              {/* Form Container */}
              <div className="flex-1 p-6 sm:p-8 overflow-y-auto no-scrollbar max-h-[88vh] relative">
                 <button 
                  onClick={() => setAuthModal({...authModal, isOpen: false})} 
                  aria-label="Close modal"
                  className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-[#F8F9FA] hover:bg-[#EAEAEA] rounded-full transition-colors z-20 text-[#777777] hover:text-[#202124]"
                 >
                   <X size={16} />
                 </button>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={authModal.type}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="max-w-md mx-auto"
                    >
                    <div className="text-center mb-6">
                       <img
                         src="/pd-auth-logo.jpg"
                         alt="PartyDial"
                         className="w-12 h-12 rounded-2xl mx-auto mb-4 object-cover shadow-[0_8px_20px_rgba(0,0,0,0.12)]"
                       />
                       <h3
                         className="text-2xl font-bold text-[#202124] tracking-tight mb-1"
                         style={{ fontFamily: 'Poppins, sans-serif' }}
                       >
                         Welcome to PartyDial
                       </h3>
                       <p className="text-sm font-normal text-[#777777]">
                         Sign in or create an account with your mobile number.
                       </p>
                    </div>

                    <MobileOtpAuthForm
                      onSuccess={() => setAuthModal({ ...authModal, isOpen: false })}
                      onGoogleLogin={handleGoogleLogin}
                    />
                    </motion.div>
                  </AnimatePresence>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
