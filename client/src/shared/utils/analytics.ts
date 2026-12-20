'use client';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function trackSeoEvent(
  eventName: 'get_free_quotes_click' | 'list_venue_free_click' | 'venue_enquiry_submit',
  params: {
    city?: string;
    category?: string;
    venueName?: string;
    sourcePage?: string;
  } = {}
) {
  if (typeof window === 'undefined') return;
  const payload = {
    event: eventName,
    city: params.city || 'Uttarakhand',
    category: params.category || 'All',
    venue_name: params.venueName || '',
    source_page: params.sourcePage || window.location.pathname,
  };

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(payload);
    }
  } catch {
    // Non-blocking analytics
  }
}
