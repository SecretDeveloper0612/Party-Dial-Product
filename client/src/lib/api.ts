export const DEFAULT_SERVER_API_BASE = 'https://api.partydial.com/api';

export function getServerApiBase(): string {
  const raw = process.env.NEXT_PUBLIC_SERVER_URL || DEFAULT_SERVER_API_BASE;
  const clean = raw.replace(/\/+$/, '');
  const normalized =
    typeof window === 'undefined'
      ? clean.replace('http://localhost:', 'http://127.0.0.1:')
      : clean;
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
}

export function getRealtimeWsUrl(): string {
  return process.env.NEXT_PUBLIC_REALTIME_URL || 'wss://api.partydial.com/api/realtime';
}
