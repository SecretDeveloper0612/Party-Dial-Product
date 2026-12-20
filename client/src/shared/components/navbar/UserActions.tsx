'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Heart, User, LogIn, UserPlus, LogOut, Ticket, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface UserActionsProps {
  user: any;
  isCheckingSession: boolean;
  onOpenAuthModal: (type: 'signin' | 'signup') => void;
  onSignOut: () => void;
  hideWishlist?: boolean;
  dark?: boolean;
}

export default function UserActions({
  user,
  isCheckingSession,
  onOpenAuthModal,
  onSignOut,
  hideWishlist = false,
  dark = false,
}: UserActionsProps) {
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [wishlistActive, setWishlistActive] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('partydial_wishlist');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWishlistActive(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setIsAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      {/* Wishlist Button */}
      {!hideWishlist && (
        <Link
          href="/venues?wishlist=true"
          prefetch={false}
          aria-label="Saved Venues Wishlist"
          onClick={() => setWishlistActive((prev) => prev)}
          className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-200 ${
            wishlistActive
              ? 'bg-[#e11d48]/10 border-[#e11d48]/30 text-[#e11d48]'
              : 'bg-[#F8F9FA] hover:bg-white border-[#EAEAEA] text-[#202124] hover:border-[#e11d48]/40 hover:text-[#e11d48]'
          }`}
        >
          <Heart
            size={18}
            className={wishlistActive ? 'fill-[#e11d48] text-[#e11d48]' : ''}
          />
          {wishlistActive && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#e11d48]" />
          )}
        </Link>
      )}

      {/* User Account Dropdown */}
      <div ref={accountRef} className="relative">
        {isCheckingSession ? (
          <div className={`w-10 h-10 rounded-full animate-pulse border ${dark ? 'bg-white/10 border-white/15' : 'bg-[#F8F9FA] border-[#EAEAEA]'}`} />
        ) : (
          <button
            type="button"
            onClick={() => setIsAccountOpen((prev) => !prev)}
            aria-expanded={isAccountOpen}
            aria-label="User Account Menu"
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-200 overflow-hidden ${
              dark
                ? 'border-white/40 bg-white/95 hover:bg-white text-[#e11d48] shadow-sm'
                : 'border-[#EAEAEA] bg-[#F8F9FA] hover:bg-white hover:border-[#e11d48]/40 text-[#202124]'
            }`}
          >
            {user?.prefs?.avatar ? (
              <img
                src={user.prefs.avatar}
                alt={user.name || 'User'}
                className="w-full h-full object-cover"
              />
            ) : user?.name ? (
              <span className="text-sm font-bold text-[#e11d48]">
                {user.name.charAt(0).toUpperCase()}
              </span>
            ) : (
              <User size={18} />
            )}
          </button>
        )}

        <AnimatePresence>
          {isAccountOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="absolute right-0 top-[calc(100%+8px)] w-56 bg-white border border-[#EAEAEA] rounded-2xl shadow-[0_12px_36px_-8px_rgba(0,0,0,0.12)] z-50 py-2"
            >
              {user ? (
                <>
                  <div className="px-4 py-2.5 border-b border-[#EAEAEA]">
                    <p className="text-xs font-medium text-[#777777]">Signed in as</p>
                    <p className="text-sm font-semibold text-[#202124] truncate">
                      {user.name || 'Guest User'}
                    </p>
                  </div>
                  <Link
                    href="/profile"
                    prefetch={false}
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                  >
                    <User size={16} className="text-[#777777]" />
                    My Profile
                  </Link>
                  <Link
                    href="/my-tickets"
                    prefetch={false}
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                  >
                    <Ticket size={16} className="text-[#e11d48]" />
                    My Party Tickets
                  </Link>
                  <Link
                    href="/host-party"
                    prefetch={false}
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                  >
                    <Plus size={16} className="text-[#7c3aed]" />
                    Host Your Party
                  </Link>
                  <div className="my-1 border-t border-[#EAEAEA]" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#e11d48] hover:bg-[#F8F9FA] transition-colors text-left"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/my-tickets"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                  >
                    <Ticket size={16} className="text-[#e11d48]" />
                    My Party Tickets
                  </Link>
                  <Link
                    href="/host-party"
                    onClick={() => setIsAccountOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors"
                  >
                    <Plus size={16} className="text-[#7c3aed]" />
                    Host Your Party
                  </Link>
                  <div className="my-1 border-t border-[#EAEAEA]" />
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      onOpenAuthModal('signin');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors text-left"
                  >
                    <LogIn size={16} className="text-[#e11d48]" />
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen(false);
                      onOpenAuthModal('signup');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#202124] hover:bg-[#F8F9FA] transition-colors text-left"
                  >
                    <UserPlus size={16} className="text-[#777777]" />
                    Sign Up
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
