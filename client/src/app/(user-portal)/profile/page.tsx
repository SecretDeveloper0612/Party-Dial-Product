'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  Calendar,
  Users,
} from 'lucide-react';

interface UserLead {
  $id: string;
  eventType?: string;
  guests?: number;
  status?: string;
  notes?: string;
  createdAt?: string;
  $createdAt?: string;
}

interface AppwriteGuestUser {
  $id: string;
  name?: string;
  email?: string;
  phone?: string;
  phoneVerification?: boolean;
  labels?: string[];
}

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') === 'leads' ? 'leads' : 'profile';

  const [user, setUser] = useState<AppwriteGuestUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [leads, setLeads] = useState<UserLead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const session = await account.get();
        const isMasterAdmin =
          session?.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');
        if (!session || isMasterAdmin) {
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

  useEffect(() => {
    if (!user?.$id || activeTab !== 'leads') return;
    const fetchInquiries = async () => {
      setIsLoadingLeads(true);
      try {
        const raw =
          process.env.NEXT_PUBLIC_SERVER_URL ||
          'https://party-dial-product-server.onrender.com/api';
        const clean = raw.replace(/\/+$/, '');
        const baseUrl = clean.endsWith('/api') ? clean : `${clean}/api`;
        const res = await fetch(`${baseUrl}/leads/user/${encodeURIComponent(user.$id)}`, {
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.status === 'success' && Array.isArray(data.data)) {
          setLeads(data.data);
        } else {
          setLeads([]);
        }
      } catch {
        setLeads([]);
      } finally {
        setIsLoadingLeads(false);
      }
    };
    fetchInquiries();
  }, [user?.$id, activeTab]);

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
    } catch (err: unknown) {
      setSaveMessage(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await account.deleteSession('current');
      window.dispatchEvent(new Event('auth-change'));
      router.push('/');
    } catch {
      router.push('/');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <Loader2 size={28} className="animate-spin text-[#E11D47]" />
      </div>
    );
  }

  if (!user) return null;

  const initial = (user.name || user.email || 'U').charAt(0).toUpperCase();
  const isChanged = name.trim() !== '' && name.trim() !== (user.name || '');

  return (
    <main className="min-h-screen bg-[#F8F9FA] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#777777] hover:text-[#202124] transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <div className="inline-flex rounded-xl bg-white border border-[#EAEAEA] p-1">
            <Link
              href="/profile"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'profile'
                  ? 'bg-[#E11D47] text-white'
                  : 'text-[#777777] hover:text-[#202124]'
              }`}
            >
              Account
            </Link>
            <Link
              href="/profile?tab=leads"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'leads'
                  ? 'bg-[#E11D47] text-white'
                  : 'text-[#777777] hover:text-[#202124]'
              }`}
            >
              My Inquiries
            </Link>
          </div>
        </div>

        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-[#EAEAEA] p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#FF6BF8] to-[#5851F1] flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {initial}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
              {user.name || 'PartyDial Guest'}
            </h1>
            <p className="text-sm text-[#777777] mt-1">{user.email}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 size={14} />
              <span>Verified Guest Account</span>
            </div>
          </div>
        </div>

        {activeTab === 'leads' ? (
          <div className="bg-white rounded-2xl border border-[#EAEAEA] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#EAEAEA] pb-4">
              <div>
                <h2 className="text-base font-bold text-[#202124]">My Venue Inquiries</h2>
                <p className="text-xs text-[#777777] mt-0.5">Track quotes and inquiries you submitted</p>
              </div>
              <Link
                href="/event-inquiry"
                className="px-4 py-2 rounded-xl bg-[#E11D47] text-white text-xs font-semibold hover:bg-[#be123c] transition-colors"
              >
                New Inquiry
              </Link>
            </div>

            {isLoadingLeads ? (
              <div className="py-10 flex justify-center">
                <Loader2 size={24} className="animate-spin text-[#E11D47]" />
              </div>
            ) : leads.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <FileText size={32} className="mx-auto text-slate-300" />
                <p className="text-sm font-semibold text-[#202124]">No inquiries found yet</p>
                <p className="text-xs text-[#777777]">
                  Submit an event inquiry or request quotes from any venue page to track them here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {leads.map((lead) => (
                  <div
                    key={lead.$id}
                    className="p-4 rounded-xl border border-[#EAEAEA] bg-[#F8F9FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#202124]">
                          {lead.eventType || 'Event Inquiry'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-[#EAEAEA] text-[#555]">
                          {lead.status || 'New'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#777777]">
                        {lead.guests ? (
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} /> {lead.guests} Guests
                          </span>
                        ) : null}
                        {(lead.createdAt || lead.$createdAt) && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} />{' '}
                            {new Date(lead.createdAt || lead.$createdAt || '').toLocaleDateString('en-IN')}
                          </span>
                        )}
                      </div>
                      {lead.notes && (
                        <p className="text-xs text-[#555] line-clamp-2 pt-1">{lead.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleUpdateProfile}
            className="bg-white rounded-2xl border border-[#EAEAEA] p-6 sm:p-8 space-y-5"
          >
            <h2 className="text-base font-bold text-[#202124] border-b border-[#EAEAEA] pb-3">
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
                    placeholder="Your name"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-[#EAEAEA] rounded-xl text-sm text-[#202124] focus:outline-none focus:border-[#E11D47] transition-colors"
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
                    value={user.email || ''}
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
        )}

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

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
          <Loader2 size={28} className="animate-spin text-[#E11D47]" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
