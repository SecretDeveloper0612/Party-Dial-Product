'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { account } from '@/lib/appwrite';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  CheckCircle2,
  LogOut,
  Heart,
  FileText,
  Loader2,
  Save,
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const session = await account.get();
        if (!session || (Array.isArray(session.labels) && session.labels.includes('vendor'))) {
          setUser(null);
          router.push('/');
          return;
        }
        setUser(session);
        setName(session.name || '');
      } catch {
        setUser(null);
        router.push('/');
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
    window.addEventListener('auth-change', fetchUser);
    return () => window.removeEventListener('auth-change', fetchUser);
  }, [router]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim() === (user?.name || '')) return;
    setIsSaving(true);
    setSaveMessage('');
    try {
      const updated = await account.updateName(name.trim());
      setUser(updated);
      window.dispatchEvent(new Event('auth-change'));
      setSaveMessage('Profile updated successfully.');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err: any) {
      setSaveMessage(err?.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await account.deleteSession('current');
    } catch {
      // ignore
    }
    setUser(null);
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F8F9FA]">
        <Loader2 size={28} className="animate-spin text-[#E11D47]" />
      </div>
    );
  }

  if (!user) return null;

  const isChanged = name.trim() !== '' && name.trim() !== (user.name || '');

  return (
    <main className="min-h-screen bg-[#F8F9FA] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#777777] hover:text-[#202124] transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>
          <span
            className="text-sm font-semibold text-[#202124]"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            My Profile
          </span>
        </div>

        {/* Profile Header Card */}
        <div className="bg-white rounded-3xl border border-[#EAEAEA] shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="h-20 bg-gradient-to-r from-rose-50 via-pink-50 to-rose-50 border-b border-[#EAEAEA]" />
          <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center text-2xl font-bold text-[#E11D47] bg-rose-50 shrink-0">
              {user.name ? user.name.charAt(0).toUpperCase() : <User size={28} />}
            </div>
            <div className="flex-1 min-w-0 pt-1">
              <h1
                className="text-xl font-bold text-[#202124] truncate"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                {user.name || 'PartyDial Guest'}
              </h1>
              <p className="text-sm text-[#777777] truncate">
                {user.phone || user.email || 'Verified Account'}
              </p>
            </div>
          </div>
        </div>

        {/* Account Details Form */}
        <form
          onSubmit={handleUpdateProfile}
          className="bg-white rounded-3xl border border-[#EAEAEA] shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-6 space-y-5"
        >
          <h2
            className="text-base font-bold text-[#202124]"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            Account Details
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#777777] uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777]"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-11 pl-10 pr-4 bg-white border border-[#EAEAEA] rounded-xl text-sm font-medium text-[#202124] focus:outline-none focus:border-[#E11D47] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#777777] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777777]"
                />
                <input
                  type="email"
                  readOnly
                  value={user.email || 'Not provided'}
                  className="w-full h-11 pl-10 pr-4 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm text-[#777777] cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#777777] uppercase tracking-wider mb-1.5">
                Mobile Number
              </label>
              <div className="relative flex items-center">
                <Phone
                  size={16}
                  className="absolute left-3.5 text-[#777777]"
                />
                <input
                  type="text"
                  readOnly
                  value={user.phone || 'Not provided'}
                  className="w-full h-11 pl-10 pr-24 bg-[#F8F9FA] border border-[#EAEAEA] rounded-xl text-sm text-[#202124] cursor-not-allowed"
                />
                {user.phoneVerification && (
                  <span className="absolute right-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                    <CheckCircle2 size={12} />
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          {saveMessage && (
            <p className="text-xs font-medium text-emerald-600">{saveMessage}</p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              disabled={!isChanged || isSaving}
              className="flex-1 h-11 bg-[#E11D47] hover:bg-[#be123c] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              <span>Save Changes</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 h-11 bg-white hover:bg-rose-50 text-[#E11D47] border border-rose-200 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        </form>

        {/* Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/profile?tab=leads"
            className="bg-white rounded-2xl border border-[#EAEAEA] p-4 flex items-center gap-3.5 hover:border-[#E11D47]/40 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#E11D47] flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#202124]">My Inquiries</p>
              <p className="text-xs text-[#777777]">Track your venue quotes</p>
            </div>
          </Link>
          <Link
            href="/venues?wishlist=true"
            className="bg-white rounded-2xl border border-[#EAEAEA] p-4 flex items-center gap-3.5 hover:border-[#E11D47]/40 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#E11D47] flex items-center justify-center shrink-0">
              <Heart size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#202124]">Saved Venues</p>
              <p className="text-xs text-[#777777]">View your wishlist</p>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
