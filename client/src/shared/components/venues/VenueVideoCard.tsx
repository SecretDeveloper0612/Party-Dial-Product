/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';

/**
 * Extracts a YouTube video ID from standard watch, share, shorts, embed, or live URLs.
 */
export function extractYouTubeVideoId(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      return url.pathname.replace(/^\/+/, '').split('/')[0] || '';
    }
    if (host.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['shorts', 'embed', 'live'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    // Ignore malformed URLs
  }
  return '';
}

interface VenueVideoCardProps {
  videoId: string;
  url: string;
  venueName?: string;
  index?: number;
}

/**
 * Click-to-play YouTube thumbnail facade that defers loading the heavy embed iframe
 * until the user actively plays the video.
 */
export default function VenueVideoCard({
  videoId,
  url,
  venueName = 'Venue',
  index = 0,
}: VenueVideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  const watchUrl = url?.trim() || `https://www.youtube.com/watch?v=${videoId}`;
  const posterUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  const title = `${venueName} video ${index + 1}`;

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
      <div className="relative w-full aspect-video bg-slate-900 overflow-hidden">
        {isPlaying ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={title}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`Play ${title}`}
            className="relative w-full h-full block cursor-pointer text-left focus:outline-none"
          >
            <img
              src={posterUrl}
              alt={title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />

            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/65 backdrop-blur-sm text-white text-[11px] font-medium border border-white/15">
              Video {String(index + 1).padStart(2, '0')}
            </span>

            <span className="absolute inset-0 flex items-center justify-center">
              <span className="w-14 h-14 rounded-full bg-red-600/95 group-hover:bg-red-600 group-hover:scale-110 transition-all shadow-lg flex items-center justify-center text-white ring-4 ring-white/25">
                <Play size={22} className="fill-white ml-0.5" />
              </span>
            </span>

            <span className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/95 drop-shadow-sm truncate">
                Click to watch video
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="px-4 py-2.5 bg-white flex items-center justify-between gap-3 border-t border-slate-100">
        <span className="text-xs font-medium text-slate-600 truncate">
          {venueName} • Video {index + 1}
        </span>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-pd-purple transition-colors shrink-0"
        >
          YouTube <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
