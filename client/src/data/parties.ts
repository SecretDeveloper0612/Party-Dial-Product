import { STOCK_PHOTOS } from './stockPhotos';

export type HostType = 'venue' | 'user';
export type BookingMode = 'tiers' | 'rsvp';

export type PartyCategory =
  | 'DJ & Club Nights'
  | 'House Parties'
  | 'Pool Parties'
  | 'Live Music & Sufi'
  | 'Rooftop Mixers'
  | 'College & Freshers'
  | 'Corporate & Networking'
  | 'Private & RSVP';

export interface PartyTicketTier {
  id: string;
  name: string;
  description: string;
  price: number; // 0 = Free RSVP
  totalQty: number;
  soldQty: number;
  maxPerBooking: number;
  perks: string[];
}

export interface PartyEvent {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: PartyCategory;
  hostType: HostType;
  hostName: string;
  hostVerified: boolean;
  hostBio: string;
  venueId?: string;
  venueName?: string;
  state?: string;
  city: string;
  locality: string;
  fullAddress: string;
  maskAddressUntilBooked: boolean;
  dateISO: string; // YYYY-MM-DD
  dateLabel: string;
  timeLabel: string;
  lastBookingDate?: string; // YYYY-MM-DD
  durationLabel: string;
  ageLimit: string;
  dressCode: string;
  cancellationPolicy?: string;
  hostContact?: string;
  bookingStatus?: 'live' | 'paused' | 'closed';
  highlights: string[];
  rules: string[];
  coverImage: string;
  gallery: string[];
  layoutImage?: string;
  bookingMode: BookingMode;
  isPrivate: boolean;
  passcode?: string;
  requiresHostApproval?: boolean;
  tiers: PartyTicketTier[];
  interestedCount: number;
  featured?: boolean;
  isUserCreated?: boolean;
  hostUserId?: string;
  payoutDetails?: HostPayoutDetails;
}

export interface HostPayoutDetails {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName?: string;
  accountType?: 'savings' | 'current';
  upiId?: string;
  panNumber: string;
  gstin?: string;
}

export interface BookedTicketItem {
  ticketId: string;
  tierName: string;
  zoneLabel?: string;
  qrPayload: string;
  checkedIn: boolean;
  checkedInAt?: string;
}

export interface PartyBooking {
  id: string;
  bookingCode: string;
  guestUserId?: string;
  partyId: string;
  partySlug: string;
  partyTitle: string;
  partyDateLabel: string;
  partyTimeLabel: string;
  city: string;
  locality: string;
  revealedAddress: string;
  coverImage: string;
  hostName: string;
  hostType: HostType;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  items: {
    tierId: string;
    tierName: string;
    qty: number;
    unitPrice: number;
    zoneLabel?: string;
  }[];
  ticketSubtotal: number;
  platformFee: number;
  gstAmount: number;
  discountAmount: number;
  promoCode?: string;
  totalPaid: number;
  transactionId?: string;
  receiptNumber?: string;
  emailSent?: boolean;
  pdfBase64?: string;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  tickets: BookedTicketItem[];
}

export const INDIA_STATES_CITIES: Record<string, string[]> = {
  'Delhi NCR': ['New Delhi', 'Delhi', 'Gurugram', 'Noida', 'Greater Noida', 'Faridabad', 'Ghaziabad'],
  Uttarakhand: ['Haldwani', 'Nainital', 'Dehradun', 'Rishikesh', 'Haridwar', 'Ramnagar', 'Rudrapur', 'Kashipur', 'Bhimtal'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Lonavala', 'Aurangabad'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Coorg', 'Hubballi'],
  Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur', 'Pushkar', 'Ajmer', 'Kota'],
  Goa: ['North Goa', 'South Goa', 'Panaji', 'Calangute', 'Anjuna'],
  'Uttar Pradesh': ['Lucknow', 'Agra', 'Varanasi', 'Kanpur', 'Meerut', 'Prayagraj'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat', 'Karnal', 'Ambala', 'Panchkula'],
  Punjab: ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali'],
  Chandigarh: ['Chandigarh'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Udaipur Border'],
  Telangana: ['Hyderabad', 'Warangal', 'Secunderabad'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Ooty', 'Pondicherry'],
  'West Bengal': ['Kolkata', 'Siliguri', 'Darjeeling', 'Durgapur'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur'],
  Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Munnar'],
  'Himachal Pradesh': ['Shimla', 'Manali', 'Dharamshala', 'Kasauli'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur'],
  Assam: ['Guwahati', 'Dibrugarh'],
};

export const PARTY_CATEGORIES: PartyCategory[] = [
  'DJ & Club Nights',
  'House Parties',
  'Pool Parties',
  'Live Music & Sufi',
  'Rooftop Mixers',
  'College & Freshers',
  'Corporate & Networking',
  'Private & RSVP',
];

export const PARTY_COVER_PRESETS: { label: string; src: string }[] = [
  { label: 'Rooftop Lounge', src: STOCK_PHOTOS.cocktailLounge },
  { label: 'Luxury Ballroom', src: STOCK_PHOTOS.royalBallroom },
  { label: 'Poolside Resort', src: STOCK_PHOTOS.poolResort },
  { label: 'Garden Sundowner', src: STOCK_PHOTOS.gardenVenue },
  { label: 'Palace Gala', src: STOCK_PHOTOS.palaceHotel },
  { label: 'Live Stage & DJ', src: STOCK_PHOTOS.liveConcert },
  { label: 'House & Social', src: STOCK_PHOTOS.celebrationToast },
  { label: 'Festival Bash', src: STOCK_PHOTOS.djNightlife },
];

export const MOCK_PARTIES: PartyEvent[] = [];

const PARTIES_STORAGE_KEY = 'partydial_hosted_parties_v1';
const BOOKINGS_STORAGE_KEY = 'partydial_party_bookings_v1';
const WISHLIST_STORAGE_KEY = 'partydial_party_wishlist_v1';

let runtimeSyncedParties: PartyEvent[] = [];
let runtimeSyncedBookings: PartyBooking[] = [];

function getPartyApiBase(): string {
  const raw = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 960,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new window.Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function fetchSyncedParties(): Promise<PartyEvent[]> {
  if (typeof window === 'undefined') return MOCK_PARTIES;
  try {
    const res = await fetch(`${getPartyApiBase()}/party-bookings/parties`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.status === 'success' && Array.isArray(json.data)) {
      runtimeSyncedParties = json.data as PartyEvent[];
      window.dispatchEvent(new Event('partydial-parties-updated'));
    }
  } catch {
    // Non-blocking fallback to local cache + defaults
  }
  return getStoredParties();
}

async function syncPartyRequestAsync(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  payload?: unknown
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === 'undefined') return { ok: true };
  const apiUrl = `${getPartyApiBase()}/party-bookings${path}`;
  try {
    const res = await fetch(apiUrl, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.status === 'error') {
      return {
        ok: false,
        error: json?.message || `Failed to save party (${res.status})`,
      };
    }
    return { ok: true };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      error: `Unable to reach party server (${apiUrl}): ${detail}`,
    };
  }
}

function syncPartyRequest(path: string, method: 'POST' | 'PATCH' | 'DELETE', payload?: unknown): void {
  void syncPartyRequestAsync(path, method, payload);
}

export const PROMO_CODES: Record<string, { label: string; type: 'flat' | 'percent'; value: number; maxDiscount?: number }> = {
  PARTY100: { label: '₹100 Instant Off', type: 'flat', value: 100 },
  FIRSTPARTY: { label: '15% Off (up to ₹250)', type: 'percent', value: 15, maxDiscount: 250 },
};

function getRawHostedParties(): PartyEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PARTIES_STORAGE_KEY);
    if (!raw) return [];
    const custom: PartyEvent[] = JSON.parse(raw);
    return Array.isArray(custom) ? custom : [];
  } catch {
    return [];
  }
}

function getConfirmedCountsByParty(bookings: PartyBooking[]): Record<
  string,
  { totalBooked: number; byTierId: Record<string, number>; byTierName: Record<string, number> }
> {
  const counts: Record<
    string,
    { totalBooked: number; byTierId: Record<string, number>; byTierName: Record<string, number> }
  > = {};

  for (const booking of bookings) {
    if (booking.status !== 'confirmed') continue;
    if (!counts[booking.partyId]) {
      counts[booking.partyId] = { totalBooked: 0, byTierId: {}, byTierName: {} };
    }
    const bucket = counts[booking.partyId];
    for (const item of booking.items || []) {
      const qty = Math.max(0, Number(item.qty || 0));
      if (qty === 0) continue;
      bucket.totalBooked += qty;
      if (item.tierId) {
        bucket.byTierId[item.tierId] = (bucket.byTierId[item.tierId] || 0) + qty;
      }
      if (item.tierName) {
        bucket.byTierName[item.tierName] = (bucket.byTierName[item.tierName] || 0) + qty;
      }
    }
  }

  return counts;
}

function applyConfirmedBookingsToParties(
  baseParties: PartyEvent[],
  bookings: PartyBooking[]
): PartyEvent[] {
  const confirmedByParty = getConfirmedCountsByParty(bookings);

  return baseParties.map((party) => {
    const partyCounts = confirmedByParty[party.id];
    if (!partyCounts) return party;

    const updatedTiers = party.tiers.map((tier) => {
      const extraSold =
        partyCounts.byTierId[tier.id] ?? partyCounts.byTierName[tier.name] ?? 0;
      const soldQty = Math.min(tier.totalQty, Math.max(0, tier.soldQty) + extraSold);
      return { ...tier, soldQty };
    });

    return {
      ...party,
      tiers: updatedTiers,
      interestedCount: party.interestedCount + partyCounts.totalBooked,
    };
  });
}

export function getStoredParties(): PartyEvent[] {
  if (typeof window === 'undefined') return MOCK_PARTIES;
  const custom = getRawHostedParties();
  const seenIds = new Set<string>();
  const merged: PartyEvent[] = [];
  for (const list of [custom, runtimeSyncedParties, MOCK_PARTIES]) {
    for (const party of list) {
      if (party?.id && !seenIds.has(party.id)) {
        seenIds.add(party.id);
        merged.push(party);
      }
    }
  }
  return applyConfirmedBookingsToParties(merged, getStoredBookings());
}

export function getPartyBySlugOrId(slugOrId: string): PartyEvent | undefined {
  const all = getStoredParties();
  return all.find((p) => p.slug === slugOrId || p.id === slugOrId);
}

function sanitizePartyForPersist(party: PartyEvent): PartyEvent {
  const confirmedCounts = getConfirmedCountsByParty(getStoredBookings())[party.id];
  // Strip runtime booking additions before persisting baseline soldQty so live counts never double-count
  return {
    ...party,
    tiers: party.tiers.map((t) => {
      const bookedRuntime = confirmedCounts
        ? confirmedCounts.byTierId[t.id] ?? confirmedCounts.byTierName[t.name] ?? 0
        : 0;
      const baseSold = Math.max(0, t.soldQty - bookedRuntime);
      return {
        ...t,
        totalQty: Math.max(1, t.totalQty),
        maxPerBooking: Math.max(1, Math.min(t.maxPerBooking, t.totalQty)),
        soldQty: Math.min(Math.max(1, t.totalQty), baseSold),
      };
    }),
  };
}

function persistPartyLocally(party: PartyEvent): { sanitizedParty: PartyEvent; parties: PartyEvent[] } {
  const existing = getRawHostedParties();
  const sanitizedParty = sanitizePartyForPersist(party);

  const existsIndex = existing.findIndex((p) => p.id === sanitizedParty.id);
  const updated =
    existsIndex >= 0
      ? existing.map((p) => (p.id === sanitizedParty.id ? sanitizedParty : p))
      : [sanitizedParty, ...existing];

  const syncIdx = runtimeSyncedParties.findIndex((p) => p.id === sanitizedParty.id);
  runtimeSyncedParties =
    syncIdx >= 0
      ? runtimeSyncedParties.map((p) => (p.id === sanitizedParty.id ? sanitizedParty : p))
      : [sanitizedParty, ...runtimeSyncedParties];

  try {
    localStorage.setItem(PARTIES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Storage quota exceeded: rely on runtimeSyncedParties + backend sync
  }
  window.dispatchEvent(new Event('partydial-parties-updated'));
  return { sanitizedParty, parties: getStoredParties() };
}

export async function saveHostedPartyAsync(
  party: PartyEvent
): Promise<{ ok: boolean; error?: string; parties: PartyEvent[] }> {
  if (typeof window === 'undefined') return { ok: false, error: 'Client only', parties: MOCK_PARTIES };
  try {
    const sanitizedParty = sanitizePartyForPersist(party);
    const syncRes = await syncPartyRequestAsync('/parties', 'POST', sanitizedParty);
    if (!syncRes.ok) {
      return { ok: false, error: syncRes.error, parties: getStoredParties() };
    }
    const { parties } = persistPartyLocally(sanitizedParty);
    return { ok: true, parties };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to publish party',
      parties: MOCK_PARTIES,
    };
  }
}

export function saveHostedParty(party: PartyEvent): PartyEvent[] {
  if (typeof window === 'undefined') return MOCK_PARTIES;
  try {
    const { sanitizedParty, parties } = persistPartyLocally(party);
    syncPartyRequest('/parties', 'POST', sanitizedParty);
    return parties;
  } catch {
    return MOCK_PARTIES;
  }
}

export function deleteHostedParty(partyId: string): PartyEvent[] {
  if (typeof window === 'undefined') return MOCK_PARTIES;
  try {
    const raw = localStorage.getItem(PARTIES_STORAGE_KEY);
    const existing: PartyEvent[] = raw ? JSON.parse(raw) : [];
    const updated = existing.filter((p) => p.id !== partyId);
    runtimeSyncedParties = runtimeSyncedParties.filter((p) => p.id !== partyId);
    try {
      localStorage.setItem(PARTIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('partydial-parties-updated'));
    syncPartyRequest(`/parties/${encodeURIComponent(partyId)}`, 'DELETE');
    return getStoredParties();
  } catch {
    return MOCK_PARTIES;
  }
}

export function toggleHostedPartyStatus(partyId: string): PartyEvent[] {
  if (typeof window === 'undefined') return MOCK_PARTIES;
  try {
    const currentParty = getStoredParties().find((p) => p.id === partyId);
    const nextStatus: 'live' | 'paused' = currentParty?.bookingStatus === 'paused' ? 'live' : 'paused';

    const raw = localStorage.getItem(PARTIES_STORAGE_KEY);
    const existing: PartyEvent[] = raw ? JSON.parse(raw) : [];
    const updated = existing.map((p) => (p.id === partyId ? { ...p, bookingStatus: nextStatus } : p));
    runtimeSyncedParties = runtimeSyncedParties.map((p) =>
      p.id === partyId ? { ...p, bookingStatus: nextStatus } : p
    );
    try {
      localStorage.setItem(PARTIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    window.dispatchEvent(new Event('partydial-parties-updated'));
    syncPartyRequest(`/parties/${encodeURIComponent(partyId)}`, 'PATCH', { bookingStatus: nextStatus });
    return getStoredParties();
  } catch {
    return MOCK_PARTIES;
  }
}

export function formatLastBookingLabel(lastBookingDate?: string): string {
  if (!lastBookingDate) return '';
  try {
    const d = new Date(`${lastBookingDate}T23:59:59`);
    if (Number.isNaN(d.getTime())) return lastBookingDate;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return lastBookingDate;
  }
}

export function isBookingClosed(party: PartyEvent): boolean {
  if (party.bookingStatus === 'paused' || party.bookingStatus === 'closed') return true;
  if (party.lastBookingDate) {
    const cutoff = new Date(`${party.lastBookingDate}T23:59:59`);
    if (!Number.isNaN(cutoff.getTime()) && new Date() > cutoff) {
      return true;
    }
  }
  return false;
}

export async function fetchSyncedBookings(userId?: string): Promise<PartyBooking[]> {
  if (typeof window === 'undefined') return [];
  try {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    const res = await fetch(`${getPartyApiBase()}/party-bookings/bookings${qs}`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.status === 'success' && Array.isArray(json.data)) {
      runtimeSyncedBookings = json.data as PartyBooking[];
      window.dispatchEvent(new Event('partydial-bookings-updated'));
    }
  } catch {}
  return getStoredBookings();
}

export function getStoredBookings(): PartyBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    const localList: PartyBooking[] = raw ? JSON.parse(raw) : [];
    const seen = new Set<string>();
    const merged: PartyBooking[] = [];
    for (const list of [Array.isArray(localList) ? localList : [], runtimeSyncedBookings]) {
      for (const b of list) {
        const key = b?.bookingCode || b?.id;
        if (key && !seen.has(key)) {
          seen.add(key);
          merged.push(b);
        }
      }
    }
    return merged;
  } catch {
    return runtimeSyncedBookings;
  }
}

export function savePartyBooking(booking: PartyBooking): PartyBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = getStoredBookings();
    const updated = [booking, ...existing.filter((b) => b.id !== booking.id)];
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('partydial-bookings-updated'));
    window.dispatchEvent(new Event('partydial-parties-updated'));
    return updated;
  } catch {
    return [];
  }
}

export function cancelPartyBooking(bookingId: string): PartyBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = getStoredBookings();
    const updated = existing.map((b) =>
      b.id === bookingId ? { ...b, status: 'cancelled' as const } : b
    );
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('partydial-bookings-updated'));
    window.dispatchEvent(new Event('partydial-parties-updated'));
    syncPartyRequest(`/bookings/${encodeURIComponent(bookingId)}/cancel`, 'POST');
    return updated;
  } catch {
    return [];
  }
}

export function toggleTicketCheckIn(bookingId: string, ticketId: string): PartyBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = getStoredBookings();
    const updated = existing.map((b) => {
      if (b.id !== bookingId) return b;
      return {
        ...b,
        tickets: b.tickets.map((t) =>
          t.ticketId === ticketId
            ? {
                ...t,
                checkedIn: !t.checkedIn,
                checkedInAt: !t.checkedIn ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
              }
            : t
        ),
      };
    });
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('partydial-bookings-updated'));
    syncPartyRequest(`/bookings/${encodeURIComponent(bookingId)}/check-in`, 'POST', { ticketId });
    return updated;
  } catch {
    return [];
  }
}

export function getWishlistPartyIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleWishlistPartyId(partyId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const existing = getWishlistPartyIds();
    const updated = existing.includes(partyId)
      ? existing.filter((id) => id !== partyId)
      : [...existing, partyId];
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function getLowestPartyPrice(party: PartyEvent): number {
  const tierPrices = party.tiers.map((t) => t.price);
  if (tierPrices.length === 0) return 0;
  return Math.min(...tierPrices);
}

export function getRemainingCapacity(party: PartyEvent): number {
  return party.tiers.reduce((acc, t) => acc + Math.max(0, t.totalQty - t.soldQty), 0);
}

export function validateBookingSelection(
  partyId: string,
  items: { tierId: string; tierName: string; qty: number }[]
): { ok: boolean; error?: string; party?: PartyEvent } {
  const liveParty = getPartyBySlugOrId(partyId);
  if (!liveParty) {
    return { ok: false, error: 'This party could not be found.' };
  }
  if (isBookingClosed(liveParty)) {
    return {
      ok: false,
      error:
        liveParty.bookingStatus === 'paused'
          ? 'Bookings are currently paused by the host.'
          : 'Bookings are closed for this party.',
      party: liveParty,
    };
  }
  if (!items || items.length === 0 || items.every((i) => i.qty <= 0)) {
    return { ok: false, error: 'Select at least 1 pass to continue.', party: liveParty };
  }

  for (const item of items) {
    if (item.qty <= 0) continue;
    const tier = liveParty.tiers.find((t) => t.id === item.tierId || t.name === item.tierName);
    if (!tier) {
      return {
        ok: false,
        error: `"${item.tierName}" is no longer available.`,
        party: liveParty,
      };
    }
    const remaining = Math.max(0, tier.totalQty - tier.soldQty);
    if (remaining === 0) {
      return { ok: false, error: `"${tier.name}" is sold out.`, party: liveParty };
    }
    if (item.qty > tier.maxPerBooking) {
      return {
        ok: false,
        error: `Maximum ${tier.maxPerBooking} passes per booking allowed for "${tier.name}".`,
        party: liveParty,
      };
    }
    if (item.qty > remaining) {
      return {
        ok: false,
        error: `Only ${remaining} pass${remaining > 1 ? 'es' : ''} left for "${tier.name}". Please adjust your selection.`,
        party: liveParty,
      };
    }
  }

  return { ok: true, party: liveParty };
}

const LOCATION_ALIASES: Record<string, string> = {
  bangalore: 'bengaluru',
  bombay: 'mumbai',
  gurgaon: 'gurugram',
  'new delhi': 'delhi',
  'delhi ncr': 'delhi-ncr',
  'delhi-ncr': 'delhi-ncr',
  ncr: 'delhi-ncr',
};

const DELHI_NCR_SET = new Set([
  'delhi',
  'new delhi',
  'gurugram',
  'gurgaon',
  'noida',
  'greater noida',
  'faridabad',
  'ghaziabad',
  'delhi-ncr',
  'delhi ncr',
]);

export function normalizeLocationTerm(value: string): string {
  const cleaned = value.trim().toLowerCase();
  return LOCATION_ALIASES[cleaned] || cleaned;
}

export function findStateForCity(city: string): string {
  const norm = normalizeLocationTerm(city || '');
  if (!norm) return '';
  if (norm === 'delhi-ncr' || DELHI_NCR_SET.has(norm)) {
    return 'Delhi NCR';
  }
  for (const [state, cities] of Object.entries(INDIA_STATES_CITIES)) {
    if (normalizeLocationTerm(state) === norm) return state;
    if (cities.some((c) => normalizeLocationTerm(c) === norm)) return state;
  }
  return '';
}

export function doesPartyMatchLocation(party: PartyEvent, location: string): boolean {
  const raw = location.trim();
  if (!raw || raw === 'All Cities' || raw === 'All Locations' || raw === 'All States') {
    return true;
  }

  const normLoc = normalizeLocationTerm(raw);
  const rawLower = raw.toLowerCase();
  const effectiveState = party.state || findStateForCity(party.city || '');
  const partyCityNorm = normalizeLocationTerm(party.city || '');
  const partyStateNorm = normalizeLocationTerm(effectiveState);
  const partyLocalityLower = (party.locality || '').toLowerCase();
  const publicAddressLower = party.maskAddressUntilBooked
    ? ''
    : (party.fullAddress || '').toLowerCase();

  if (normLoc === 'delhi-ncr') {
    return (
      partyStateNorm === 'delhi-ncr' ||
      DELHI_NCR_SET.has(partyCityNorm) ||
      partyLocalityLower.includes('gurgaon') ||
      partyLocalityLower.includes('gurugram') ||
      partyLocalityLower.includes('noida') ||
      partyLocalityLower.includes('delhi')
    );
  }

  return (
    partyCityNorm === normLoc ||
    partyStateNorm === normLoc ||
    rawLower.includes(partyCityNorm) ||
    normLoc.includes(partyCityNorm) ||
    partyLocalityLower.includes(rawLower) ||
    partyLocalityLower.includes(normLoc) ||
    (party.city || '').toLowerCase().includes(rawLower) ||
    (party.state || '').toLowerCase().includes(rawLower) ||
    publicAddressLower.includes(rawLower)
  );
}

const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  mumbai: { lat: 19.076, lng: 72.8777 },
  'navi mumbai': { lat: 19.033, lng: 73.0297 },
  thane: { lat: 19.2183, lng: 72.9781 },
  pune: { lat: 18.5204, lng: 73.8567 },
  lonavala: { lat: 18.7557, lng: 73.4091 },
  delhi: { lat: 28.6139, lng: 77.209 },
  'delhi-ncr': { lat: 28.6139, lng: 77.209 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  noida: { lat: 28.5355, lng: 77.391 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  mysuru: { lat: 12.2958, lng: 76.6394 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  udaipur: { lat: 24.5854, lng: 73.7125 },
  jodhpur: { lat: 26.2389, lng: 73.0243 },
  haldwani: { lat: 29.2183, lng: 79.513 },
  nainital: { lat: 29.3919, lng: 79.4542 },
  dehradun: { lat: 30.3165, lng: 78.0322 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  haridwar: { lat: 29.9457, lng: 78.1642 },
  ramnagar: { lat: 29.3948, lng: 79.1265 },
  rudrapur: { lat: 28.9875, lng: 79.4141 },
  bhimtal: { lat: 29.3446, lng: 79.5535 },
  goa: { lat: 15.2993, lng: 74.124 },
  'north goa': { lat: 15.5439, lng: 73.7553 },
  'south goa': { lat: 15.2393, lng: 74.0518 },
  panaji: { lat: 15.4909, lng: 73.8278 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  mohali: { lat: 30.7046, lng: 76.7179 },
  ludhiana: { lat: 30.901, lng: 75.8573 },
  amritsar: { lat: 31.634, lng: 74.8723 },
  agra: { lat: 27.1767, lng: 78.0081 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
  kanpur: { lat: 26.4499, lng: 80.3319 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  shimla: { lat: 31.1048, lng: 77.1734 },
  manali: { lat: 32.2432, lng: 77.1892 },
  guwahati: { lat: 26.1445, lng: 91.7362 },
  patna: { lat: 25.5941, lng: 85.1376 },
};

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getPartyDistanceKm(
  party: PartyEvent,
  coords: { lat: number; lng: number } | null
): number | null {
  if (!coords) return null;
  const cityKey = normalizeLocationTerm(party.city || '');
  const cityCoords = CITY_COORDINATES[cityKey];
  if (!cityCoords) return null;
  return Math.round(haversineDistanceKm(coords.lat, coords.lng, cityCoords.lat, cityCoords.lng));
}

export function findNearestCityFromCoords(lat: number, lng: number): string {
  let bestKey = 'delhi';
  let bestDist = Infinity;
  for (const [key, c] of Object.entries(CITY_COORDINATES)) {
    if (key === 'delhi-ncr') continue;
    const d = haversineDistanceKm(lat, lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      bestKey = key;
    }
  }
  const allCities = Object.values(INDIA_STATES_CITIES).flat();
  const display = allCities.find((city) => normalizeLocationTerm(city) === bestKey);
  return display || bestKey.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function canonicalizeDetectedCity(
  candidates: (string | undefined | null)[]
): string {
  const allKnown = ['Delhi-NCR', ...Object.values(INDIA_STATES_CITIES).flat()];
  const cleaned = candidates
    .map((c) => (c || '').trim())
    .filter(Boolean);

  for (const raw of cleaned) {
    const norm = normalizeLocationTerm(raw);
    if (DELHI_NCR_SET.has(norm) && norm !== 'delhi') {
      const matched = allKnown.find((k) => normalizeLocationTerm(k) === norm);
      if (matched) return matched;
    }
    const exact = allKnown.find((k) => normalizeLocationTerm(k) === norm);
    if (exact) return exact;
  }

  // Substring fallback (handles e.g. "Haldwani-cum-Kathgodam", "Bengaluru Urban", "Mumbai Suburban")
  for (const raw of cleaned) {
    const rawNorm = raw.toLowerCase();
    for (const known of allKnown) {
      const knownNorm = normalizeLocationTerm(known);
      if (knownNorm.length >= 4 && rawNorm.includes(knownNorm)) {
        return known;
      }
    }
  }

  return cleaned[0] || '';
}

export function doesPartyMatchSearch(party: PartyEvent, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const extraAliases: string[] = [];
  const cityNorm = normalizeLocationTerm(party.city || '');
  if (DELHI_NCR_SET.has(cityNorm) || normalizeLocationTerm(party.state || '') === 'delhi-ncr') {
    extraAliases.push('delhi-ncr', 'delhi ncr', 'ncr');
  }
  if (cityNorm === 'bengaluru') extraAliases.push('bangalore');
  if (cityNorm === 'mumbai') extraAliases.push('bombay');
  if ((party.locality || '').toLowerCase().includes('gurgaon')) extraAliases.push('gurugram');
  if ((party.locality || '').toLowerCase().includes('gurugram')) extraAliases.push('gurgaon');

  const haystack = [
    party.title,
    party.tagline,
    party.description,
    party.category,
    party.hostName,
    party.venueName || '',
    party.city,
    party.locality,
    party.state || '',
    party.maskAddressUntilBooked ? '' : party.fullAddress,
    ...party.highlights,
    ...extraAliases,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => {
    const normToken = normalizeLocationTerm(token);
    return haystack.includes(token) || haystack.includes(normToken);
  });
}

export function getAvailablePartyCities(parties: PartyEvent[]): {
  liveCities: string[];
  otherCities: string[];
} {
  const liveSet = new Map<string, string>();
  for (const p of parties) {
    if (p.city?.trim()) {
      const key = p.city.trim().toLowerCase();
      if (!liveSet.has(key)) liveSet.set(key, p.city.trim());
    }
  }
  const hasDelhiNcr = parties.some((p) => doesPartyMatchLocation(p, 'Delhi-NCR'));
  if (hasDelhiNcr && !liveSet.has('delhi-ncr')) {
    liveSet.set('delhi-ncr', 'Delhi-NCR');
  }

  const otherSet = new Map<string, string>();
  const allStateCities = Object.values(INDIA_STATES_CITIES).flat();
  for (const c of allStateCities) {
    const key = c.trim().toLowerCase();
    if (!liveSet.has(key) && !otherSet.has(key)) {
      otherSet.set(key, c.trim());
    }
  }

  return {
    liveCities: Array.from(liveSet.values()),
    otherCities: Array.from(otherSet.values()).sort((a, b) => a.localeCompare(b)),
  };
}

export function sortPartiesByPreferredLocation(
  parties: PartyEvent[],
  preferredLocation: string,
  coords?: { lat: number; lng: number } | null
): PartyEvent[] {
  const loc = preferredLocation.trim();
  const effectiveCoords =
    coords || CITY_COORDINATES[normalizeLocationTerm(loc)] || null;

  if ((!loc || loc === 'All Cities' || loc === 'All Locations') && !effectiveCoords) {
    return parties;
  }

  const scoreParty = (party: PartyEvent): number => {
    if (loc && loc !== 'All Cities' && loc !== 'All Locations') {
      if (doesPartyMatchLocation(party, loc)) return 2;
      const normPreferred = normalizeLocationTerm(loc);
      const partyStateNorm = normalizeLocationTerm(party.state || '');
      for (const [state, cities] of Object.entries(INDIA_STATES_CITIES)) {
        const normCities = cities.map((c) => normalizeLocationTerm(c));
        if (normCities.includes(normPreferred)) {
          if (
            partyStateNorm === normalizeLocationTerm(state) ||
            normCities.includes(normalizeLocationTerm(party.city || ''))
          ) {
            return 1;
          }
        }
      }
    }
    return 0;
  };

  return [...parties].sort((a, b) => {
    const scoreDiff = scoreParty(b) - scoreParty(a);
    if (scoreDiff !== 0) return scoreDiff;
    if (effectiveCoords) {
      const distA = getPartyDistanceKm(a, effectiveCoords) ?? Number.MAX_SAFE_INTEGER;
      const distB = getPartyDistanceKm(b, effectiveCoords) ?? Number.MAX_SAFE_INTEGER;
      return distA - distB;
    }
    return 0;
  });
}
