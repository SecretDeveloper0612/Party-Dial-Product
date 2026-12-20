'use client';

import Link from 'next/link';
import React from 'react';
import { trackSeoEvent } from '@/shared/utils/analytics';

interface TrackedCtaLinkProps {
  href: string;
  eventName: 'get_free_quotes_click' | 'list_venue_free_click';
  city?: string;
  category?: string;
  className?: string;
  children: React.ReactNode;
}

export default function TrackedCtaLink({
  href,
  eventName,
  city,
  category,
  className = '',
  children,
}: TrackedCtaLinkProps) {
  return (
    <Link
      href={href}
      onClick={() => trackSeoEvent(eventName, { city, category })}
      className={className}
    >
      {children}
    </Link>
  );
}
