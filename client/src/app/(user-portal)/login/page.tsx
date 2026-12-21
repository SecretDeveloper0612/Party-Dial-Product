'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Loader2,
} from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

function GoogleBadgeIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const isApp = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== 'undefined' && navigator.userAgent.includes('PartyDialMobileApp'),
    () => false
  );

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setLoginError('');
    setIsLoading(true);
    try {
      const { account } = await import('@/lib/appwrite');
      try {
        await account.deleteSession('current');
      } catch {
        // Ignore if no active session
      }
      await account.createEmailPasswordSession(email.trim(), password);
      const user = await account.get();
      const isMasterAdmin =
        user?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');
      if (isMasterAdmin) {
        await account.deleteSession('current').catch(() => {});
        setLoginError('Admin accounts cannot sign in to the user portal here.');
        return;
      }
      window.dispatchEvent(new Event('auth-change'));
      router.push('/');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : 'Invalid email or password. Please try again.';
      setLoginError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isGoogleLoading) return;
    setLoginError('');
    setIsGoogleLoading(true);
    try {
      const { startGoogleOAuth } = await import('@/lib/googleOAuth');
      await startGoogleOAuth('/');
    } catch (error) {
      console.error('Google login failed:', error);
      setLoginError('Could not start Google sign-in. Please try again.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col lg:flex-row">
      {/* LEFT SIDE: VISUAL SHOWCASE (Desktop) */}
      {!isApp && (
        <div className="hidden lg:flex lg:w-[50%] xl:w-[52%] relative bg-slate-950 overflow-hidden">
          <Image
            src={STOCK_PHOTOS.royalBallroom}
            alt="Luxury banquet venue"
            fill
            sizes="52vw"
            className="object-cover opacity-55"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-900/65 to-[#4c1d95]/55" />

          <div className="relative z-10 w-full p-10 xl:p-14 flex flex-col justify-between text-white">
            <Link
              href="/"
              className="inline-flex items-center gap-2 self-start px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 text-xs font-semibold tracking-wide transition-colors"
            >
              <ChevronLeft size={15} />
              <span>Back to PartyDial</span>
            </Link>

            <div className="max-w-xl">
              <h1 className="text-4xl xl:text-5xl font-bold leading-[1.15] tracking-tight mb-8">
                Welcome Back —{' '}
                <span className="text-rose-400">Find the Perfect Venue</span>{' '}
                for Your Event.
              </h1>

              <div className="grid grid-cols-3 gap-3.5">
                {[
                  { label: 'Verified Venues', sub: 'Inspected listings' },
                  { label: 'Direct Rates', sub: 'Venue quotes' },
                  { label: 'Zero Brokerage', sub: 'No hidden fees' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="bg-slate-900/65 backdrop-blur-sm p-4 rounded-2xl border border-white/15"
                  >
                    <CheckCircle2 size={18} className="text-rose-400 mb-2.5" />
                    <p className="text-xs font-semibold text-white">{item.label}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-300/80">
              © 2026 PartyDial. All rights reserved.
            </p>
          </div>
        </div>
      )}

      {/* RIGHT SIDE: CLEAN SIGN-IN FORM */}
      <div className="flex-1 flex flex-col justify-center px-5 sm:px-10 lg:px-14 xl:px-20 py-8 sm:py-12 bg-slate-50 lg:bg-white">
        {!isApp && (
          <div className="lg:hidden flex items-center justify-between mb-6 max-w-md w-full mx-auto">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <ChevronLeft size={16} />
              <span>Back</span>
            </Link>
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/logo-nav-crisp.png"
                alt="PartyDial"
                width={126}
                height={38}
                className="h-8 w-auto object-contain"
                priority
              />
            </Link>
          </div>
        )}

        <div className="max-w-md w-full mx-auto bg-white lg:bg-transparent rounded-3xl lg:rounded-none p-6 sm:p-8 lg:p-0 border border-slate-200/80 lg:border-0 shadow-sm lg:shadow-none">
          <div className="mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Sign In
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Access your dashboard to manage bookings, parties, and enquiries.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
            className="w-full h-12 bg-white border border-slate-200 rounded-xl flex items-center justify-center gap-3 hover:bg-slate-50 hover:border-slate-300 transition-all font-semibold text-slate-700 text-sm active:scale-[0.99] disabled:opacity-60 cursor-pointer shadow-xs"
          >
            {isGoogleLoading ? (
              <Loader2 size={18} className="animate-spin text-slate-500" />
            ) : (
              <GoogleBadgeIcon />
            )}
            <span>Continue with Google</span>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase font-semibold text-slate-400 tracking-wider">
              <span className="bg-white px-3">Or use email instead</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-12 pl-11 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:bg-white focus:border-[#9d50bb] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-slate-600"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#9d50bb] hover:text-rose-600 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-11 pr-11 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none focus:bg-white focus:border-[#9d50bb] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 mt-2 bg-gradient-to-r from-[#9d50bb] to-[#e11d48] hover:opacity-95 text-white rounded-xl font-semibold text-sm shadow-md shadow-rose-500/15 flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link
              href="/signup"
              className="text-[#e11d48] font-semibold hover:underline ml-1"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
