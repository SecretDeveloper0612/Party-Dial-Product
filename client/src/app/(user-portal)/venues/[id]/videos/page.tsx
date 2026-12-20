'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronLeft, Video } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { normalizeVenueId } from '../venueSeoHelper';
import VenueVideoCard, { extractYouTubeVideoId } from '@/shared/components/venues/VenueVideoCard';

export default function VenueVideosPage() {
  const params = useParams();
  const rawId = params.id as string;
  const id = normalizeVenueId(rawId);
  const [venue, setVenue] = useState<{ name: string; videos: string[] } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchVenue = async () => {
      setIsLoading(true);
      try {
        const base = process.env.NEXT_PUBLIC_SERVER_URL || 'https://party-dial-product-server.onrender.com/api';
        const baseUrl = base.endsWith('/api') ? base : `${base}/api`;
        const response = await fetch(`${baseUrl}/venues/${id}`);
        const result = await response.json();

        if (result.status === 'success') {
          const doc = result.data;

          if (!doc.isVerified) {
            setVenue(null);
            setIsLoading(false);
            return;
          }

          let videos: string[] = [];
          try {
            if (doc.packages) {
              const parsed = JSON.parse(doc.packages);
              if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                videos = Array.isArray(parsed.videos) ? parsed.videos : [];
              }
            }
          } catch (e) {
            console.error('Error parsing packages:', e);
          }

          setVenue({
            name: doc.venueName || 'Unnamed Venue',
            videos,
          });
        }
      } catch (err) {
        console.error('Failed to fetch videos:', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchVenue();
  }, [id]);

  const validVideos = useMemo(() => {
    if (!venue?.videos) return [];
    return venue.videos
      .map((url) => ({ url, videoId: extractYouTubeVideoId(url) }))
      .filter((item) => Boolean(item.videoId));
  }, [venue]);

  if (isLoading) {
    return (
      <div className="min-h-[65vh] bg-slate-50/70 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-pd-red border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-medium text-slate-500">Loading videos...</p>
        </div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="min-h-[65vh] bg-slate-50/70 flex items-center justify-center px-4">
        <div className="text-center bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm max-w-md w-full">
          <h1 className="text-xl font-semibold text-slate-900 mb-2">Venue Not Found</h1>
          <p className="text-sm text-slate-500 mb-5">This listing may have been removed or is not yet verified.</p>
          <Link href="/venues" className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#f43f5e] bg-gradient-to-r from-[#ff4b5c] via-[#e34ba9] to-[#8b4dcc] text-white text-sm font-medium">
            Back to Listings
          </Link>
        </div>
      </div>
    );
  }

  const gridClass =
    validVideos.length === 1
      ? 'grid-cols-1 max-w-3xl mx-auto'
      : validVideos.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="min-h-[75vh] bg-slate-50/70">
      {/* Compact Sub-Header */}
      <nav className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <Link
              href={`/venues/${rawId}`}
              className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-600 hover:text-pd-purple hover:border-purple-200 transition-colors shrink-0"
              aria-label="Back to venue"
            >
              <ChevronLeft size={18} />
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-pd font-semibold text-slate-900 truncate">
                {venue.name}
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Video size={12} className="text-pd-purple shrink-0" />
                <span>Venue Videos</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {validVideos.length > 0 && (
              <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-purple-50 text-pd-purple text-xs font-medium border border-purple-100">
                {validVideos.length} {validVideos.length === 1 ? 'Video' : 'Videos'}
              </span>
            )}
            <Link
              href={`/venues/${rawId}`}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Back to Venue
            </Link>
          </div>
        </div>
      </nav>

      {/* Optimized Videos Grid */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {validVideos.length > 0 ? (
          <div className={`grid gap-6 ${gridClass}`}>
            {validVideos.map((item, i) => (
              <motion.div
                key={`${item.videoId}-${i}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: i * 0.04 }}
              >
                <VenueVideoCard
                  videoId={item.videoId}
                  url={item.url}
                  venueName={venue.name}
                  index={i}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-4 bg-white rounded-2xl border border-slate-200/80 max-w-lg mx-auto">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-400">
              <Video size={26} />
            </div>
            <h2 className="text-base font-semibold text-slate-900">No videos available yet</h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              This venue hasn&apos;t added any YouTube video links yet.
            </p>
            <Link
              href={`/venues/${rawId}`}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors"
            >
              View Venue Details
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
