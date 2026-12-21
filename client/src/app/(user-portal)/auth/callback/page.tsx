'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { account } from '@/lib/appwrite';
import { clearSafeReturnPath, getSafeReturnPath } from '@/lib/googleOAuth';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [returnPath, setReturnPath] = useState('/');

  useEffect(() => {
    let active = true;

    const completeOAuth = async () => {
      const target = getSafeReturnPath('/');
      if (active) setReturnPath(target);

      const oauthError = searchParams.get('oauth_error') || searchParams.get('error');
      const errorDesc =
        searchParams.get('error_description') ||
        searchParams.get('message') ||
        '';
      const userId = searchParams.get('userId');
      const secret = searchParams.get('secret');

      if (oauthError && (!userId || !secret)) {
        if (active) {
          setStatus('error');
          setErrorMessage(
            errorDesc ||
              'Google sign-in was cancelled or could not be completed. Please try again.'
          );
        }
        return;
      }

      if (!userId || !secret) {
        // Fallback: check if a session is already active (e.g. direct navigation)
        try {
          const existing = await account.get();
          const isMasterAdmin =
            existing?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

          if (existing && !isMasterAdmin) {
            clearSafeReturnPath();
            window.dispatchEvent(new Event('auth-change'));
            if (active) {
              setStatus('success');
              router.replace(target);
            }
            return;
          }
        } catch {
          // No session
        }

        if (active) {
          setStatus('error');
          setErrorMessage(
            'Missing Google sign-in token from Appwrite. Please verify that your current hostname (e.g. localhost) is added under Platforms in Appwrite Console and try again.'
          );
        }
        return;
      }

      try {
        try {
          await account.deleteSession('current');
        } catch {
          // Ignore if no previous session existed
        }

        await account.createSession({ userId, secret });
        const user = await account.get();
        const isMasterAdmin =
          user?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

        if (isMasterAdmin) {
          await account.deleteSession('current').catch(() => {});
          if (active) {
            setStatus('error');
            setErrorMessage(
              'Admin accounts cannot sign in to the Guest/Host portal.'
            );
          }
          return;
        }

        clearSafeReturnPath();
        window.dispatchEvent(new Event('auth-change'));
        if (active) {
          setStatus('success');
          router.replace(target);
        }
      } catch (err: unknown) {
        const msg =
          err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
            ? err.message
            : 'Could not establish your Google login session. Please try again.';
        if (active) {
          setStatus('error');
          setErrorMessage(msg);
        }
      }
    };

    completeOAuth();
    return () => {
      active = false;
    };
  }, [router, searchParams]);

  return (
    <main className="min-h-[75vh] bg-[#F8F9FA] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-[#EAEAEA] p-7 sm:p-9 shadow-sm text-center space-y-5">
        {status === 'loading' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-[#e11d48] flex items-center justify-center mx-auto">
              <Loader2 size={26} className="animate-spin" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Signing you in with Google</h1>
              <p className="text-sm text-slate-500 mt-1.5">
                Finalizing your PartyDial session...
              </p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={26} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Signed in successfully</h1>
              <p className="text-sm text-slate-500 mt-1.5">Redirecting you back...</p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-[#e11d48] flex items-center justify-center mx-auto">
              <AlertCircle size={26} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Google Sign-In Failed</h1>
              <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl p-3.5 mt-3 text-left">
                {errorMessage}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                href={returnPath}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft size={15} /> Back
              </Link>
              <Link
                href="/login"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#e11d48] text-white text-sm font-bold hover:bg-[#be123c] inline-flex items-center justify-center"
              >
                Sign In Page
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[75vh] bg-[#F8F9FA] flex items-center justify-center px-4">
          <Loader2 size={28} className="animate-spin text-[#e11d48]" />
        </main>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}
