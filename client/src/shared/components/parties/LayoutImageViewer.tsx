'use client';

/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useRef } from 'react';
import { ImageIcon, Maximize2, X } from 'lucide-react';

interface LayoutImageViewerProps {
  layoutImage: string;
  partyTitle: string;
}

export default function LayoutImageViewer({
  layoutImage,
  partyTitle,
}: LayoutImageViewerProps) {
  const lightboxRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
    };
    dialog.addEventListener('close', handleClose);

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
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
  }, []);

  return (
    <div className="bg-white rounded-3xl border border-[#EAEAEA] p-6 sm:p-8 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon size={20} className="text-[#e11d48]" aria-hidden="true" />
            Venue &amp; Seating Layout
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Preview the venue zones, stage, and table layout before picking your pass below
          </p>
        </div>

        <button
          type="button"
          onClick={() => lightboxRef.current?.showModal()}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#e11d48]/40 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 transition-colors"
        >
          <Maximize2 size={14} aria-hidden="true" />
          View Full Size
        </button>
      </div>

      <button
        type="button"
        onClick={() => lightboxRef.current?.showModal()}
        aria-label={`Open full-size layout image for ${partyTitle}`}
        className="group relative block w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
      >
        <img
          src={layoutImage}
          alt={`Venue and seating layout for ${partyTitle}`}
          className="w-full max-h-[440px] object-contain bg-slate-950 transition-transform duration-300 group-hover:scale-[1.01]"
        />
        <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold backdrop-blur-xs">
          Click to zoom
        </span>
      </button>

      {/* Native <dialog> Full-Size Lightbox */}
      <dialog
        ref={lightboxRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby="layout-lightbox-title"
        className="m-auto w-[calc(100%-16px)] sm:w-[calc(100%-32px)] max-w-4xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-slate-800 bg-slate-950 p-4 sm:p-6 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <h1 id="layout-lightbox-title" className="text-base sm:text-lg font-bold text-white">
            {partyTitle} — Floor Layout
          </h1>
          <button
            type="button"
            onClick={() => lightboxRef.current?.close()}
            aria-label="Close layout preview"
            autoFocus
            className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 overflow-auto max-h-[75vh] rounded-2xl bg-black">
          <img
            src={layoutImage}
            alt={`Full-size venue and seating layout for ${partyTitle}`}
            className="w-full h-auto object-contain"
          />
        </div>
      </dialog>
    </div>
  );
}
