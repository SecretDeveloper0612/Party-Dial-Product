export const DEFAULT_SITE_URL = 'https://www.partydial.com';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export const DEFAULT_STATE = 'Uttarakhand';
export const DEFAULT_STATE_SLUG = 'uttarakhand';
export const MIN_LISTINGS_FOR_INDEX = 0;
