'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Filter,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { account } from '@/lib/appwrite';
import type { RatingStats, ReviewDoc, VenueDoc } from '../venueSeoHelper';

interface VenueReviewsClientProps {
  venueId: string;
  paramId: string;
  venue: VenueDoc;
  initialReviews: ReviewDoc[];
  initialStats: RatingStats;
  venueImage: string | null;
}

export default function VenueReviewsClient({
  venueId,
  paramId,
  venue,
  initialReviews,
  venueImage,
}: VenueReviewsClientProps) {
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewDoc[]>(initialReviews);
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'lowest'>('recent');
  const [starFilter, setStarFilter] = useState<number | null>(null);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);
  const [newReview, setNewReview] = useState({
    name: '',
    email: '',
    rating: 0,
    comment: '',
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await account.get();
        const labels = user.labels || [];
        const isVendor = labels.includes('vendor');
        const isMasterAdmin = user.email === (process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@partydial.com');

        if (user && !isVendor && !isMasterAdmin) {
          setIsLoggedIn(true);
          setCurrentUserEmail(user.email || '');
          setNewReview((prev) => ({
            ...prev,
            name: user.name || prev.name,
            email: user.email || prev.email,
          }));
        }
      } catch {
        setIsLoggedIn(false);
        setCurrentUserEmail('');
      }
    };
    checkAuth();
    window.addEventListener('auth-change', checkAuth);
    return () => window.removeEventListener('auth-change', checkAuth);
  }, []);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return { avg: '0.0', total: 0, breakdown: [0, 0, 0, 0, 0] };
    }
    const total = reviews.length;
    const avg = (reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / total).toFixed(1);
    const counts = [0, 0, 0, 0, 0];
    reviews.forEach((r) => {
      const idx = Math.floor(Number(r.rating)) - 1;
      if (idx >= 0 && idx < 5) counts[idx] += 1;
    });
    return { avg, total, breakdown: [...counts].reverse() };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    let list = [...reviews];
    if (starFilter !== null) {
      list = list.filter((r) => Math.round(Number(r.rating)) === starFilter);
    }
    if (sortBy === 'highest') {
      list.sort((a, b) => Number(b.rating) - Number(a.rating));
    } else if (sortBy === 'lowest') {
      list.sort((a, b) => Number(a.rating) - Number(b.rating));
    } else {
      list.sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime());
    }
    return list;
  }, [reviews, starFilter, sortBy]);

  const existingUserReview = useMemo(
    () => (currentUserEmail ? reviews.find((r) => r.userEmail === currentUserEmail) : undefined),
    [reviews, currentUserEmail]
  );

  const openWriteReviewModal = () => {
    if (!isLoggedIn) {
      router.push(`/venues/${paramId}/reviews?login=true`, { scroll: false });
      return;
    }
    if (existingUserReview) {
      setNewReview({
        name: existingUserReview.userName || newReview.name,
        email: existingUserReview.userEmail || newReview.email,
        rating: existingUserReview.rating || 0,
        comment: existingUserReview.comment || '',
      });
    }
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newReview.rating === 0) {
      showToast('Please select a star rating', 'error');
      return;
    }
    if (!newReview.name.trim()) {
      showToast('Please provide your name', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
      const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
      const response = await fetch(`${baseUrl}/venues/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venueId,
          userName: newReview.name,
          userEmail: newReview.email,
          rating: newReview.rating,
          comment: newReview.comment,
        }),
      });
      const result = await response.json();

      if (result.status === 'success' && result.data) {
        showToast('Review submitted successfully!', 'success');
        setReviews((prev) => {
          const idx = prev.findIndex((r) => r.$id === result.data.$id);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = result.data;
            return updated;
          }
          return [result.data, ...prev];
        });
        setIsReviewModalOpen(false);
        router.refresh();
      } else {
        showToast(result.message || 'Failed to submit review', 'error');
      }
    } catch {
      showToast('Failed to submit review. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const venueName = venue.venueName || 'Venue';
  const venueAddress = [venue.landmark, venue.city, venue.state].filter(Boolean).join(', ');

  return (
    <main className="min-h-screen bg-slate-50 pb-20">
      {/* Top Breadcrumb & Venue Summary Banner */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-5">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/venues" className="hover:text-slate-900 transition-colors">
              Venues
            </Link>
            <span>/</span>
            <Link href={`/venues/${paramId}`} className="hover:text-slate-900 transition-colors truncate max-w-[200px] sm:max-w-xs">
              {venueName}
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-medium">Reviews</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              {venueImage ? (
                <Link href={`/venues/${paramId}`} className="shrink-0">
                  <Image
                    src={venueImage}
                    alt={venueName}
                    width={80}
                    height={80}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 shadow-sm"
                  />
                </Link>
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                  <Building2 size={28} />
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider border border-emerald-200/70">
                    <CheckCircle2 size={11} /> Verified Property
                  </span>
                  {venue.venueType && (
                    <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-[10px] font-medium">
                      {venue.venueType.split(',')[0].trim()}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-pd font-bold text-slate-900 tracking-tight">
                  {venueName} — Guest Reviews &amp; Ratings
                </h1>

                {venueAddress && (
                  <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5 mt-1">
                    <MapPin size={14} className="text-rose-500 shrink-0" />
                    <span>{venueAddress}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={`/venues/${paramId}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <ChevronLeft size={15} /> Back to Venue
              </Link>
              <button
                type="button"
                onClick={openWriteReviewModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f43f5e] text-white text-xs font-semibold hover:opacity-95 transition-all shadow-md shadow-[#f43f5e]/20 cursor-pointer"
              >
                <MessageSquare size={14} />
                {existingUserReview ? 'Edit Your Review' : 'Write a Review'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Rating Overview Card */}
        <section aria-label="Rating summary" className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="text-center md:border-r border-slate-100 md:pr-10 min-w-[180px]">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2">
                Overall Rating
              </p>
              <div className="text-5xl font-pd font-bold text-slate-900 mb-2 tracking-tight">
                {stats.avg}
              </div>
              <div className="flex justify-center gap-1 mb-2" aria-label={`Rated ${stats.avg} out of 5 stars`}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={18}
                    className={
                      i < Math.round(Number(stats.avg))
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-slate-200 fill-slate-100'
                    }
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Based on {stats.total} {stats.total === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {stats.breakdown.map((count, i) => {
                const starNum = 5 - i;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                const isSelected = starFilter === starNum;
                return (
                  <button
                    key={starNum}
                    type="button"
                    onClick={() => setStarFilter(isSelected ? null : starNum)}
                    className={`w-full flex items-center gap-3 text-left rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                      isSelected ? 'bg-amber-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs font-medium text-slate-700 w-12 shrink-0">
                      {starNum} Star
                    </span>
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500 w-10 text-right shrink-0">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filter & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
              <Filter size={13} /> Filter:
            </span>
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                starFilter === null
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All ({reviews.length})
            </button>
            {[5, 4, 3, 2, 1].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(starFilter === star ? null : star)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  starFilter === star
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {star} <Star size={11} className="fill-yellow-400 text-yellow-400" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'highest' | 'lowest')}
              aria-label="Sort reviews"
              className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
            >
              <option value="recent">Most Recent</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
            </select>
          </div>
        </div>

        {/* Semantic Review List */}
        {filteredReviews.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
            <Star size={36} className="mx-auto text-slate-300 mb-3" />
            <h2 className="text-lg font-pd font-semibold text-slate-900 mb-1">
              {starFilter !== null
                ? `No ${starFilter}-star reviews found`
                : `No reviews yet for ${venueName}`}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              {starFilter !== null
                ? 'Try clearing your star filter to see all verified guest feedback.'
                : `Hosted an event at ${venueName}? Share your experience to help other event planners.`}
            </p>
            {starFilter !== null ? (
              <button
                type="button"
                onClick={() => setStarFilter(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
              >
                Show All Reviews
              </button>
            ) : (
              <button
                type="button"
                onClick={openWriteReviewModal}
                className="px-6 py-3 rounded-xl bg-[#f43f5e] text-white text-xs font-semibold cursor-pointer"
              >
                Be the First to Review
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredReviews.map((review) => {
              const reviewerName = review.userName || 'Verified Guest';
              const formattedDate = review.$createdAt
                ? new Date(review.$createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '';

              return (
                <article
                  key={review.$id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center text-white text-base font-pd font-semibold uppercase shrink-0">
                          {reviewerName.charAt(0)}
                        </div>
                        <div>
                          <h2 className="text-base font-pd font-semibold text-slate-900 leading-tight">
                            {reviewerName}
                          </h2>
                          {formattedDate && (
                            <time
                              dateTime={review.$createdAt}
                              className="text-xs text-slate-500 block mt-0.5"
                            >
                              {formattedDate}
                            </time>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 bg-amber-50 border border-amber-200/60 px-2.5 py-1 rounded-full shrink-0">
                        <Star size={12} className="text-amber-500 fill-amber-500" />
                        <span className="text-xs font-bold text-slate-900">{review.rating}.0</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 mb-3" aria-hidden="true">
                      {[...Array(5)].map((_, j) => (
                        <Star
                          key={j}
                          size={13}
                          className={
                            j < Number(review.rating)
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-slate-200'
                          }
                        />
                      ))}
                    </div>

                    <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                      {review.comment}
                    </p>
                  </div>

                  {review.vendorReply && (
                    <div className="mt-5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-1.5 mb-1">
                        <ShieldCheck size={13} className="text-slate-700" />
                        <span className="text-[11px] font-semibold text-slate-900 uppercase tracking-wider">
                          Host&apos;s Reply
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed italic">
                        &quot;{review.vendorReply}&quot;
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Write / Edit Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6">
          <div
            onClick={() => setIsReviewModalOpen(false)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-[6px]"
          />
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-8 z-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl sm:text-2xl font-pd font-bold text-slate-900">
                Review {venueName}
              </h3>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-full cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-5">
              <div className="text-center bg-slate-50 p-5 rounded-2xl border border-slate-100">
                <p className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-3">
                  Select Your Rating
                </p>
                <div className="flex justify-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setNewReview((prev) => ({ ...prev, rating: star }))}
                      className="transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        size={34}
                        className={
                          (hoverRating || newReview.rating) >= star
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-slate-200 fill-slate-100'
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newReview.name}
                    readOnly={isLoggedIn && !!newReview.name}
                    onChange={(e) => setNewReview((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-rose-400"
                    placeholder="Enter your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newReview.email}
                    readOnly={isLoggedIn && !!newReview.email}
                    onChange={(e) => setNewReview((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-rose-400"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Your Review
                </label>
                <textarea
                  required
                  rows={4}
                  value={newReview.comment}
                  onChange={(e) => setNewReview((prev) => ({ ...prev, comment: e.target.value }))}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-rose-400 resize-none"
                  placeholder="Share details about the service, catering, decor, and hospitality..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 rounded-xl bg-[#f43f5e] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Posting...' : 'Post Review'} <Send size={14} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[1000] px-5 py-3 rounded-full shadow-lg text-xs font-semibold text-white ${
            toast.type === 'success' ? 'bg-slate-900' : 'bg-rose-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </main>
  );
}
