import { canonicalizeDetectedCity, findNearestCityFromCoords } from '@/data/parties';

export interface DetectedLocationResult {
  city: string;
  coords: { lat: number; lng: number } | null;
  source: 'gps' | 'ip';
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 2800): Promise<any> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

function parseCoords(latVal: unknown, lngVal: unknown): { lat: number; lng: number } | null {
  const lat = Number(latVal);
  const lng = Number(lngVal);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

async function detectViaIpRace(): Promise<DetectedLocationResult> {
  const tryGeoJs = async (): Promise<DetectedLocationResult> => {
    const data = await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json', 2800);
    const coords = parseCoords(data?.latitude, data?.longitude);
    const city =
      canonicalizeDetectedCity([data?.city, data?.region]) ||
      (coords ? findNearestCityFromCoords(coords.lat, coords.lng) : '');
    if (!city) throw new Error('No city from geojs');
    return { city, coords, source: 'ip' };
  };

  const tryIpWho = async (): Promise<DetectedLocationResult> => {
    const data = await fetchJsonWithTimeout('https://ipwho.is/', 2800);
    if (!data?.success) throw new Error('ipwho failed');
    const coords = parseCoords(data?.latitude, data?.longitude);
    const city =
      canonicalizeDetectedCity([data?.city, data?.region]) ||
      (coords ? findNearestCityFromCoords(coords.lat, coords.lng) : '');
    if (!city) throw new Error('No city from ipwho');
    return { city, coords, source: 'ip' };
  };

  const tryIpApi = async (): Promise<DetectedLocationResult> => {
    const data = await fetchJsonWithTimeout('https://ipapi.co/json/', 2800);
    const coords = parseCoords(data?.latitude, data?.longitude);
    const city =
      canonicalizeDetectedCity([data?.city, data?.region]) ||
      (coords ? findNearestCityFromCoords(coords.lat, coords.lng) : '');
    if (!city) throw new Error('No city from ipapi');
    return { city, coords, source: 'ip' };
  };

  return Promise.any([tryGeoJs(), tryIpWho(), tryIpApi()]);
}

async function detectViaGps(): Promise<DetectedLocationResult> {
  if (typeof window === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('Geolocation unsupported');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 4500,
      maximumAge: 120000,
      enableHighAccuracy: false,
    });
  });

  const { latitude, longitude } = pos.coords;
  const coords = { lat: latitude, lng: longitude };

  try {
    const data = await fetchJsonWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      2800
    );
    const adminNames = Array.isArray(data?.localityInfo?.administrative)
      ? data.localityInfo.administrative.map((a: { name?: string }) => a?.name)
      : [];
    const resolved =
      canonicalizeDetectedCity([
        data?.locality,
        data?.city,
        ...adminNames,
        data?.principalSubdivision,
      ]) || findNearestCityFromCoords(latitude, longitude);
    if (resolved) {
      return { city: resolved, coords, source: 'gps' };
    }
  } catch {
    // Fall through to coordinate nearest-city lookup
  }

  return {
    city: findNearestCityFromCoords(latitude, longitude),
    coords,
    source: 'gps',
  };
}

/**
 * Runs browser GPS + reverse-geocoding alongside an IP-geolocation race so
 * "Near Me" resolves on the first click without hanging on slow services.
 * If IP resolves earlier and GPS completes right after with a refined location,
 * `onRefined` is called once with the GPS result.
 */
export async function detectUserLocation(
  onRefined?: (result: DetectedLocationResult) => void
): Promise<DetectedLocationResult | null> {
  const gpsPromise = detectViaGps().catch(() => null);
  const ipPromise = detectViaIpRace().catch(() => null);

  // Give GPS a brief 900ms head start before falling back to whichever finishes first
  const fastTimeout = new Promise<'timeout'>((resolve) =>
    window.setTimeout(() => resolve('timeout'), 900)
  );

  const earlyGps = await Promise.race([gpsPromise, fastTimeout]);
  if (earlyGps && earlyGps !== 'timeout') {
    return earlyGps;
  }

  // Whichever finishes first between GPS and IP race
  const firstWinner = await Promise.race([
    gpsPromise.then((r) => r || ipPromise),
    ipPromise.then((r) => r || gpsPromise),
  ]);

  if (firstWinner && firstWinner.source === 'ip' && onRefined) {
    void gpsPromise.then((gpsRes) => {
      if (gpsRes && gpsRes.city) {
        onRefined(gpsRes);
      }
    });
  }

  return firstWinner;
}
