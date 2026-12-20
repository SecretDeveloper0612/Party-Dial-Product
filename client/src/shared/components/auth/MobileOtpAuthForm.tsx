'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Pencil,
  RotateCcw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { account, ID } from '@/lib/appwrite';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+61', label: 'AU +61' },
  { code: '+65', label: 'SG +65' },
];

const MAX_OTP_ATTEMPTS = 4;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_SEC = 30;
const RATE_LIMIT_STORAGE_KEY = 'partydial_otp_rate_limit';

interface MobileOtpAuthFormProps {
  onSuccess: () => void;
  onGoogleLogin: () => void;
}

function getApiBaseUrl() {
  const base =
    process.env.NEXT_PUBLIC_SERVER_URL ||
    'https://party-dial-product-server.onrender.com/api';
  return base.endsWith('/api') ? base : `${base}/api`;
}

export default function MobileOtpAuthForm({
  onSuccess,
  onGoogleLogin,
}: MobileOtpAuthFormProps) {
  const [step, setStep] = useState<'phone' | 'otp' | 'email'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [authUserId, setAuthUserId] = useState('');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [emailName, setEmailName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const cleanDigits = phoneInput.replace(/\D/g, '');
  const isPhoneValid =
    countryCode === '+91'
      ? cleanDigits.length === 10
      : cleanDigits.length >= 7 && cleanDigits.length <= 15;
  const fullPhone = `${countryCode}${cleanDigits}`;

  const formattedDisplayPhone =
    countryCode === '+91' && cleanDigits.length === 10
      ? `${countryCode} ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
      : `${countryCode} ${cleanDigits}`;

  // Hydrate client-side rate-limit countdown on mount / phone change
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
      if (!raw) return;
      const store = JSON.parse(raw) as Record<string, { count: number; windowStart: number }>;
      const rec = store[fullPhone];
      if (!rec) {
        setRateLimitSeconds(0);
        return;
      }
      const elapsed = Date.now() - rec.windowStart;
      if (elapsed >= RATE_LIMIT_WINDOW_MS) {
        delete store[fullPhone];
        localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(store));
        setRateLimitSeconds(0);
      } else if (rec.count >= MAX_OTP_ATTEMPTS) {
        setRateLimitSeconds(Math.ceil((RATE_LIMIT_WINDOW_MS - elapsed) / 1000));
      } else {
        setRateLimitSeconds(0);
      }
    } catch {
      // ignore storage errors
    }
  }, [fullPhone]);

  // Countdown timers
  useEffect(() => {
    if (resendTimer <= 0 && rateLimitSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
      setRateLimitSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer, rateLimitSeconds]);

  const recordLocalAttempt = () => {
    try {
      const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
      const store: Record<string, { count: number; windowStart: number }> = raw
        ? JSON.parse(raw)
        : {};
      const now = Date.now();
      const rec = store[fullPhone];
      if (!rec || now - rec.windowStart >= RATE_LIMIT_WINDOW_MS) {
        store[fullPhone] = { count: 1, windowStart: now };
      } else {
        store[fullPhone] = { count: rec.count + 1, windowStart: rec.windowStart };
      }
      localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(store));
      if (store[fullPhone].count >= MAX_OTP_ATTEMPTS) {
        setRateLimitSeconds(
          Math.ceil((RATE_LIMIT_WINDOW_MS - (now - store[fullPhone].windowStart)) / 1000)
        );
      }
    } catch {
      // ignore
    }
  };

  const handleSendOtp = async () => {
    if (!isPhoneValid || isLoading) return;
    setError('');

    if (rateLimitSeconds > 0) {
      setError("You've reached the maximum OTP request limit. Please try again after some time.");
      return;
    }

    setIsLoading(true);
    try {
      // Enforce backend rate limit (max 4 OTP sends per window)
      const guardRes = await fetch(`${getApiBaseUrl()}/auth/otp-guard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone, action: 'send' }),
      });

      if (guardRes.status === 429) {
        const guardData = await guardRes.json().catch(() => ({}));
        setRateLimitSeconds(guardData.retryAfterSeconds || 900);
        setError(
          guardData.message ||
            "You've reached the maximum OTP request limit. Please try again after some time."
        );
        return;
      }

      const token = await account.createPhoneToken(ID.unique(), fullPhone);
      setAuthUserId(token.userId);
      recordLocalAttempt();
      setOtp(['', '', '', '', '', '']);
      setResendTimer(RESEND_COOLDOWN_SEC);
      setStep('otp');
      setTimeout(() => otpRefs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP. Please check your mobile number.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6 || isLoading) return;
    setError('');
    setIsLoading(true);
    try {
      await account.createSession(authUserId, code);
      window.dispatchEvent(new Event('auth-change'));
      onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    const trimmedEmail = emailInput.trim();
    if (!trimmedEmail || !passwordInput) {
      setError('Please enter your email and password.');
      return;
    }
    if (emailMode === 'signup') {
      if (!emailName.trim() || emailName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (passwordInput.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
    }

    setError('');
    setIsLoading(true);
    try {
      // Clear any stale session before creating an email/password session
      try {
        await account.deleteSession('current');
      } catch {
        // Ignore if no active session
      }

      if (emailMode === 'signup') {
        await account.create(ID.unique(), trimmedEmail, passwordInput, emailName.trim());
      }

      await account.createEmailPasswordSession(trimmedEmail, passwordInput);
      const loggedUser = await account.get();
      const labels = Array.isArray(loggedUser?.labels) ? loggedUser.labels : [];
      const isVendor = labels.includes('vendor');
      const isMasterAdmin =
        loggedUser?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

      if (isVendor || isMasterAdmin) {
        await account.deleteSession('current').catch(() => {});
        setError('Venue Partners and Admins cannot sign in to the user portal here.');
        return;
      }

      window.dispatchEvent(new Event('auth-change'));
      onSuccess();
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : 'Unable to sign in. Please check your email and password.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtp(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <AnimatePresence mode="wait">
      {step === 'phone' ? (
        <motion.div
          key="phone-step"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendOtp();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#202124] uppercase tracking-wider mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  aria-label="Country Code"
                  className="h-11 px-2.5 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm font-medium text-[#202124] focus:outline-none focus:border-[#E11D47] cursor-pointer shrink-0"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <Phone
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777] pointer-events-none"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phoneInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      const maxLen = countryCode === '+91' ? 10 : 15;
                      setPhoneInput(digits.slice(0, maxLen));
                      setError('');
                    }}
                    placeholder="Enter 10-digit mobile number"
                    aria-label="Mobile Number"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-[#EAEAEA] rounded-xl text-sm font-medium text-[#202124] placeholder:text-[#777777] focus:outline-none focus:border-[#E11D47] focus:ring-2 focus:ring-[#E11D47]/15 transition-all"
                    autoFocus
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-[#E11D47] font-medium">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>
                  {error}
                  {rateLimitSeconds > 0 && ` (${formatCountdown(rateLimitSeconds)})`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={!isPhoneValid || isLoading || rateLimitSeconds > 0}
              className="w-full h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 border-t border-[#EAEAEA]" />
            <span className="text-xs font-medium text-[#777777] uppercase">OR</span>
            <div className="flex-1 border-t border-[#EAEAEA]" />
          </div>

          <button
            type="button"
            onClick={onGoogleLogin}
            className="w-full h-11 bg-white border border-[#EAEAEA] hover:bg-[#F8F9FA] text-[#202124] rounded-xl font-medium text-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-center justify-center gap-2.5 transition-all active:scale-[0.99]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.67 15.63 16.89 16.79 15.73 17.57V20.34H19.29C21.37 18.42 22.56 15.6 22.56 12.25Z" fill="#4285F4"/>
              <path d="M12 23C14.97 23 17.46 22.02 19.29 20.34L15.73 17.57C14.74 18.23 13.48 18.63 12 18.63C9.13 18.63 6.7 16.7 5.82 14.1H2.15V16.94C3.96 20.54 7.69 23 12 23Z" fill="#34A853"/>
              <path d="M5.82 14.1C5.59 13.44 5.46 12.73 5.46 12C5.46 11.27 5.59 10.56 5.82 9.9V7.06H2.15C1.4 8.56 1 10.24 1 12C1 13.76 1.4 15.44 2.15 16.94L5.82 14.1Z" fill="#FBBC05"/>
              <path d="M12 5.38C13.62 5.38 15.06 5.93 16.2 7.02L19.38 3.84C17.45 2.04 14.96 1 12 1C7.69 1 3.96 3.46 2.15 7.06L5.82 9.9C6.7 7.3 9.13 5.38 12 5.38Z" fill="#EA4335"/>
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="mt-4 pt-3 border-t border-[#EAEAEA] text-center">
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('email');
              }}
              className="text-xs font-semibold text-slate-600 hover:text-[#E11D47] underline underline-offset-2 transition-colors"
            >
              Or sign in with Email &amp; Password
            </button>
          </div>
        </motion.div>
      ) : step === 'email' ? (
        <motion.div
          key="email-step"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('phone');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#E11D47]"
            >
              <ArrowLeft size={13} />
              <span>Mobile OTP</span>
            </button>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setEmailMode('signin');
                }}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  emailMode === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setEmailMode('signup');
                }}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  emailMode === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3.5">
            {emailMode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#202124] uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={emailName}
                    onChange={(e) => {
                      setEmailName(e.target.value);
                      setError('');
                    }}
                    placeholder="Your full name"
                    required
                    className="w-full h-11 pl-10 pr-4 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm text-[#202124] focus:bg-white focus:border-[#E11D47] focus:ring-2 focus:ring-[#E11D47]/15 outline-none transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#202124] uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777] pointer-events-none"
                />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setError('');
                  }}
                  placeholder="you@example.com"
                  required
                  className="w-full h-11 pl-10 pr-4 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm text-[#202124] focus:bg-white focus:border-[#E11D47] focus:ring-2 focus:ring-[#E11D47]/15 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#202124] uppercase tracking-wider">
                  Password
                </label>
                {emailMode === 'signin' && (
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[#E11D47] hover:underline"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777] pointer-events-none"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setError('');
                  }}
                  placeholder={emailMode === 'signup' ? 'Min 8 characters' : 'Enter your password'}
                  required
                  className="w-full h-11 pl-10 pr-10 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm text-[#202124] focus:bg-white focus:border-[#E11D47] focus:ring-2 focus:ring-[#E11D47]/15 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#202124]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-[#E11D47] font-medium">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !emailInput.trim() || !passwordInput}
              className="w-full h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>{emailMode === 'signup' ? 'Create Account & Continue' : 'Sign In'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </motion.div>
      ) : (
        <motion.div
          key="otp-step"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <div className="mb-5 text-center">
            <p className="text-xs sm:text-sm text-[#777777]">
              We&apos;ve sent a 6-digit verification code to{' '}
              <span className="font-semibold text-[#202124]">{formattedDisplayPhone}</span>.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setError('');
              }}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#E11D47] hover:underline"
            >
              <Pencil size={12} />
              <span>Edit mobile number</span>
            </button>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex justify-between gap-2">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  onPaste={idx === 0 ? handleOtpPaste : undefined}
                  aria-label={`OTP digit ${idx + 1}`}
                  className="w-full h-12 text-center text-lg font-bold bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-[#202124] focus:bg-white focus:border-[#E11D47] focus:ring-2 focus:ring-[#E11D47]/15 outline-none transition-all"
                />
              ))}
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-[#E11D47] font-medium">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>
                  {error}
                  {rateLimitSeconds > 0 && ` (${formatCountdown(rateLimitSeconds)})`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={otp.join('').length !== 6 || isLoading}
              className="w-full h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <span>Verify &amp; Continue</span>
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            {rateLimitSeconds > 0 ? (
              <p className="text-xs text-[#E11D47] font-medium">
                Maximum OTP attempts reached. Try again in {formatCountdown(rateLimitSeconds)}.
              </p>
            ) : resendTimer > 0 ? (
              <p className="text-xs text-[#777777]">
                Resend OTP in <span className="font-semibold text-[#202124]">{resendTimer}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E11D47] hover:underline disabled:opacity-50"
              >
                <RotateCcw size={13} />
                <span>Resend OTP</span>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
