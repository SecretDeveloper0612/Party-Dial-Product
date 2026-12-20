'use client';

import React, { useEffect, useRef } from 'react';
import { X, Lock } from 'lucide-react';
import MobileOtpAuthForm from '@/shared/components/auth/MobileOtpAuthForm';

interface AuthGateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
  title?: string;
  subtitle?: string;
}

export default function AuthGateDialog({
  isOpen,
  onClose,
  onAuthenticated,
  title = 'Sign in to book your passes',
  subtitle = 'Verify your mobile number or continue with Google to lock tickets and receive your QR pass & receipt.',
}: AuthGateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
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
  }, [onClose]);

  const handleGoogleLogin = async () => {
    try {
      const { account } = await import('@/lib/appwrite');
      const { OAuthProvider } = await import('appwrite');
      const currentHref = window.location.href;
      await account.createOAuth2Session(OAuthProvider.Google, currentHref, currentHref);
    } catch (error) {
      console.error('Google login failed:', error);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="auth-gate-title"
      className="m-auto w-[calc(100%-16px)] sm:w-[calc(100%-32px)] max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs"
    >
      <div className="relative p-6 sm:p-8">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close sign in modal"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-[#e11d48] flex items-center justify-center mx-auto mb-3">
            <Lock size={22} aria-hidden="true" />
          </div>
          <h1 id="auth-gate-title" className="text-xl font-extrabold text-slate-900">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{subtitle}</p>
        </div>

        <MobileOtpAuthForm
          onSuccess={() => {
            dialogRef.current?.close();
            onAuthenticated();
          }}
          onGoogleLogin={handleGoogleLogin}
        />
      </div>
    </dialog>
  );
}
