import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from './appwrite';
import { isVenueEligible } from './paxMatcher';
import { readDoStore, writeDoStore } from './doStore';
import { sendLeadNotificationEmail } from './emailService';

const AUTO_DIST_STORE_KEY = 'lead_auto_dist_v1';

export const DEFAULT_POLICY = {
  autoModeEnabled: true,
  weights: {
    distanceLocality: 25,
    budgetFit: 20,
    capacityFit: 15,
    planTier: 15,
    responseHistory: 15,
    fairness: 10,
  },
  setSize: 3,
  maxSets: 3,
  engagementTarget: 5,
  releaseDelayHours: 24,
  keepPreviousSetAccess: true,
  countedActions: ['open', 'call', 'whatsapp'],
  budgetTolerancePct: 15,
  localityRadiusKm: 10,
  maxTopTierPerSet: 2,
  rotationLookbackLeads: 2,
  capMode: 'soft',
  requirePhoneStrictly: false,
  above100MonthlyCap: 60,
  below100MonthlyCap: 45,
  below100AllowFallbackToAbove100: false,
  distributionRotationMode: 'score_with_cooldown',
};

export const CATEGORY_BUCKETS = [
  {
    key: 'wedding',
    label: 'Wedding & Pre-Wedding',
    terms: ['Wedding Events', 'Wedding', 'Pre-Wedding Events', 'Pre-Wedding', 'Engagement Ceremony', 'Engagement', 'Sangeet', 'Mehendi', 'Haldi', 'Reception', 'Shaadi'],
    above100Only: true,
  },
  {
    key: 'birthday',
    label: 'Birthday & Kids Party',
    terms: ['Birthday Party', 'Kids Parties', 'Kids Birthday', 'Adult Birthday', 'Milestone Birthday'],
    above100Only: false,
  },
  {
    key: 'corporate',
    label: 'Corporate & Conference',
    terms: ['Corporate Events', 'Conference', 'Seminar', 'Product Launch', 'Team Outing', 'Offsite', 'Annual Day', 'Training'],
    above100Only: false,
  },
  {
    key: 'family',
    label: 'Anniversary & Family',
    terms: ['Anniversary Party', 'Anniversary', 'Family Functions', 'Baby Shower', 'Housewarming Party', 'Retirement', 'Farewell', 'Religious / Puja'],
    above100Only: false,
  },
  {
    key: 'social',
    label: 'Kitty & Social',
    terms: ['Kitty Party', 'Social Gatherings', 'Get-Together', 'Festival Parties'],
    above100Only: false,
  },
  {
    key: 'nightlife',
    label: 'DJ, Pool & Theme Party',
    terms: ['Entertainment / Theme Parties', 'Bachelor / Bachelorette Party', 'Cocktail Night', 'DJ Night', 'Pool Party', "New Year's Eve", 'Theme Party', 'College / Fresher Party'],
    above100Only: false,
  },
];

export function normalizeEventType(str) {
  if (!str || typeof str !== 'string') return '';
  return str.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

export function isWeddingCategoryLead(eventType) {
  if (!eventType || typeof eventType !== 'string') return false;
  return /wedding|shaadi|nikah|bridal|sangeet|mehendi|mehndi|haldi|baraat/i.test(eventType);
}

export function isBelow100Plan(venue) {
  if (!venue) return false;
  const planStr = String(venue.subscriptionPlan || '');
  let billingPlanId = '';
  try {
    const b =
      typeof venue.billingDetails === 'string'
        ? JSON.parse(venue.billingDetails)
        : venue.billingDetails || {};
    billingPlanId = String(b?.planId || '');
  } catch {
    billingPlanId = '';
  }
  return /below[\s_-]*100|cafe\s*&\s*restaurant|4999/i.test(`${planStr} ${billingPlanId}`);
}

export function parseGuestsValue(raw) {
  const str = String(raw || '0').trim();
  if (str.includes('-')) return parseInt(str.split('-').pop(), 10) || 0;
  if (str.includes('+')) return parseInt(str.replace('+', ''), 10) || 5000;
  return parseInt(str, 10) || 0;
}

export function checkEventTypeMatch(venue, requestedEventType) {
  if (!requestedEventType) return { isMatch: false, reason: 'No event type requested' };
  const normRequested = normalizeEventType(requestedEventType);
  let supported = [];
  if (Array.isArray(venue.eventTypes)) {
    supported = venue.eventTypes;
  } else if (typeof venue.eventTypes === 'string' && venue.eventTypes.trim()) {
    try {
      const parsed = JSON.parse(venue.eventTypes);
      supported = Array.isArray(parsed) ? parsed : typeof parsed === 'string' ? [parsed] : [];
    } catch {
      supported = venue.eventTypes.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  if (supported.length === 0) return { isMatch: true, reason: null };

  const normalizedSupported = supported.map(normalizeEventType);
  if (normalizedSupported.includes(normRequested)) return { isMatch: true, reason: null };
  const partialMatch = normalizedSupported.some(
    (s) => (s.length >= 4 && normRequested.includes(s)) || (normRequested.length >= 4 && s.includes(normRequested))
  );
  if (partialMatch) return { isMatch: true, reason: null };

  return {
    isMatch: false,
    reason: `Venue does not accommodate "${requestedEventType}"`,
  };
}

export function checkLocationMatch(venue, leadPincodesInput, locationTextsInput) {
  const venuePincode = String(venue.pincode || '').trim();
  const vCity = String(venue.city || '').trim().toLowerCase();
  const vLandmark = String(venue.landmark || '').trim().toLowerCase();
  const vAddress = String(venue.address || '').trim().toLowerCase();
  const vState = String(venue.state || '').trim().toLowerCase();
  const vVenueName = String(venue.venueName || venue.name || '').trim().toLowerCase();

  const rawPincodes = Array.isArray(leadPincodesInput)
    ? leadPincodesInput
    : leadPincodesInput
      ? String(leadPincodesInput).split(/[,\s;|]+/)
      : [];
  const rawLocationTexts = Array.isArray(locationTextsInput)
    ? locationTextsInput
    : locationTextsInput
      ? String(locationTextsInput).split(/[,\n;|]+/)
      : [];

  const allPincodes = new Set();
  rawPincodes.forEach((p) => {
    const m = String(p).trim().match(/\b\d{6}\b/);
    if (m) allPincodes.add(m[0]);
  });
  rawLocationTexts.forEach((t) => {
    const matches = String(t).match(/\b\d{6}\b/g);
    if (matches) matches.forEach((m) => allPincodes.add(m));
  });

  if (venuePincode && allPincodes.size > 0 && allPincodes.has(venuePincode)) {
    return { isMatch: true, reason: null, matchType: 'PINCODE_EXACT', matchedPincode: venuePincode };
  }

  const terms = [];
  rawLocationTexts.forEach((t) => {
    const cleanTerm = String(t).replace(/\b\d{6}\b/g, '').replace(/[-–—]/g, ' ').trim().toLowerCase();
    if (cleanTerm && cleanTerm.length >= 2) {
      terms.push(cleanTerm);
      cleanTerm.split(/[,/]+/).forEach((part) => {
        const p = part.trim();
        if (p && p.length >= 2 && !terms.includes(p)) terms.push(p);
      });
    }
  });

  for (const term of terms) {
    if (vCity && (vCity === term || term.includes(vCity) || vCity.includes(term))) {
      return { isMatch: true, reason: null, matchType: 'CITY_MATCH', matchedTerm: term };
    }
    if (vLandmark && (vLandmark.includes(term) || term.includes(vLandmark))) {
      return { isMatch: true, reason: null, matchType: 'LANDMARK_MATCH', matchedTerm: term };
    }
    if (vAddress && (vAddress.includes(term) || term.includes(vAddress))) {
      return { isMatch: true, reason: null, matchType: 'ADDRESS_MATCH', matchedTerm: term };
    }
    if (vVenueName && (vVenueName.includes(term) || term.includes(vVenueName))) {
      return { isMatch: true, reason: null, matchType: 'VENUE_NAME_MATCH', matchedTerm: term };
    }
    if (vState && (vState === term || term.includes(vState) || vState.includes(term))) {
      return { isMatch: true, reason: null, matchType: 'STATE_MATCH', matchedTerm: term };
    }
  }

  return {
    isMatch: false,
    reason: `Venue "${venue.venueName || 'Unnamed'}" (${venue.city || 'N/A'}) outside requested areas`,
  };
}

export function checkCapacityMatch(venue, requestedGuests) {
  const venueCapacity = parseInt(venue.capacity, 10) || 0;
  if (venueCapacity <= 0) return { isMatch: false, reason: 'Venue has no configured guest capacity' };
  if (requestedGuests <= 0) return { isMatch: true, reason: null };
  if (venueCapacity < requestedGuests) {
    return { isMatch: false, reason: `Venue capacity (${venueCapacity}) < ${requestedGuests}` };
  }
  if (!isVenueEligible(venueCapacity, requestedGuests)) {
    return { isMatch: false, reason: `Capacity mismatch for ${requestedGuests} guests` };
  }
  return { isMatch: true, reason: null };
}

export function checkSubscriptionEligibility(venue) {
  if (!venue) return { isEligible: false, reason: 'Venue missing' };
  const status = String(venue.status || '').toLowerCase();
  if (status === 'inactive' || status === 'rejected' || venue.isVerified === false) {
    return { isEligible: false, reason: 'Venue is not verified/active' };
  }
  const plan = String(venue.subscriptionPlan || '').trim();
  const subStatus = String(venue.subscriptionStatus || '').trim().toLowerCase();
  if (!plan || plan.toLowerCase() === 'free' || plan.toLowerCase() === 'none' || subStatus === 'expired') {
    return { isEligible: false, reason: 'No active paid plan' };
  }
  const expiryStr = venue.subscriptionExpiry || venue.subscriptionExpiryDate || null;
  if (expiryStr) {
    const exp = new Date(expiryStr);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() < Date.now()) {
      return { isEligible: false, reason: 'Subscription expired' };
    }
  }
  return { isEligible: true, reason: null };
}

export async function getAutoDistStore(env) {
  const raw = await readDoStore(env, AUTO_DIST_STORE_KEY, {});
  const policy = {
    ...DEFAULT_POLICY,
    ...(raw?.policy || {}),
    weights: { ...DEFAULT_POLICY.weights, ...(raw?.policy?.weights || {}) },
    countedActions:
      Array.isArray(raw?.policy?.countedActions) && raw.policy.countedActions.length > 0
        ? raw.policy.countedActions
        : DEFAULT_POLICY.countedActions,
  };
  return {
    policy,
    venueControls: raw?.venueControls && typeof raw.venueControls === 'object' ? raw.venueControls : {},
    cityCursors: raw?.cityCursors && typeof raw.cityCursors === 'object' ? raw.cityCursors : {},
    batches: Array.isArray(raw?.batches) ? raw.batches : [],
    engagements: Array.isArray(raw?.engagements) ? raw.engagements : [],
  };
}

export async function saveAutoDistStore(env, nextStore) {
  return writeDoStore(env, AUTO_DIST_STORE_KEY, nextStore);
}

function normalizeCityName(cityStr) {
  const raw = String(cityStr || '').trim();
  if (!raw) return '';
  return raw.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function resolveTier(venue, control) {
  const override = control?.tierOverride;
  if (override && ['Platinum', 'Gold', 'Silver'].includes(override)) return override;
  const planText = `${venue.subscriptionPlan || ''} ${venue.planTier || ''}`;
  if (/platinum|yearly|annual|12[\s_-]*mo|enterprise/i.test(planText)) return 'Platinum';
  if (/gold|half[\s_-]*yearly|6[\s_-]*mo|featured|premium|elite/i.test(planText)) return 'Gold';
  return 'Silver';
}

function resolveOwnerKey(venue, control) {
  if (control?.ownerKeyOverride && String(control.ownerKeyOverride).trim()) {
    return `custom:${String(control.ownerKeyOverride).trim().toLowerCase()}`;
  }
  const uid = String(venue.userId || '').trim();
  if (uid && !['admin_import', 'admin_claimed', 'system'].includes(uid.toLowerCase())) {
    return `user:${uid.toLowerCase()}`;
  }
  const email = String(venue.contactEmail || venue.ownerEmail || '').trim().toLowerCase();
  if (email) return `email:${email}`;
  const phone = String(venue.contactNumber || venue.phone || '').replace(/\D/g, '').slice(-10);
  if (phone.length >= 10) return `phone:${phone}`;
  return `venue:${venue.$id}`;
}

export async function fetchAllVenuesFromAppwrite(env) {
  const { databases, databaseId, collections } = getAppwriteServices(env);
  const allVenues = [];
  let offset = 0;
  const batchSize = 100;
  while (true) {
    const res = await databases.listDocuments(databaseId, collections.venues, [
      Query.limit(batchSize),
      Query.offset(offset),
    ]);
    allVenues.push(...(res.documents || []));
    if (allVenues.length >= (res.total || 0) || (res.documents || []).length === 0) break;
    offset += batchSize;
  }
  return allVenues;
}

export function buildVenueTelemetry(batches, engagements, now = new Date()) {
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const telemetry = {};
  const ensure = (venueId) => {
    if (!telemetry[venueId]) {
      telemetry[venueId] = { monthlyLeads: 0, totalEngagements: 0, lastAssignedAt: null };
    }
    return telemetry[venueId];
  };

  for (const b of batches || []) {
    for (const s of b.sets || []) {
      if (s.status !== 'released' && s.status !== 'completed') continue;
      const releasedTime = s.releasedAt ? new Date(s.releasedAt).getTime() : 0;
      for (const v of s.venues || []) {
        const entry = ensure(v.venueId);
        if (releasedTime >= startOfMonth) entry.monthlyLeads += 1;
        if (!entry.lastAssignedAt || releasedTime > new Date(entry.lastAssignedAt).getTime()) {
          entry.lastAssignedAt = s.releasedAt || b.createdAt;
        }
      }
    }
  }

  for (const e of engagements || []) {
    if (!e?.venueId) continue;
    ensure(e.venueId).totalEngagements += 1;
  }
  return telemetry;
}

export async function dispatchAutoLeadBatch(env, inquiryInput) {
  const { databases, databaseId, collections } = getAppwriteServices(env);
  const store = await getAutoDistStore(env);
  const allVenues = await fetchAllVenuesFromAppwrite(env);

  const requestedGuests = parseGuestsValue(inquiryInput.guests || inquiryInput.guestCapacity || 0);
  const eventType = String(inquiryInput.eventType || 'Event').trim();
  const locTerms = Array.isArray(inquiryInput.locations)
    ? inquiryInput.locations
    : [inquiryInput.location || inquiryInput.city || inquiryInput.pincode || ''].filter(Boolean);
  const pinTerms = Array.isArray(inquiryInput.pincodes)
    ? inquiryInput.pincodes
    : [inquiryInput.pincode || ''].filter(Boolean);

  const eligiblePool = [];
  for (const v of allVenues) {
    const ctrl = store.venueControls[v.$id] || {};
    if (ctrl.paused) continue;
    if (!checkSubscriptionEligibility(v).isEligible) continue;
    if (isBelow100Plan(v) && (isWeddingCategoryLead(eventType) || requestedGuests > 100)) continue;
    if (!checkLocationMatch(v, pinTerms, locTerms).isMatch) continue;
    if (!checkCapacityMatch(v, requestedGuests).isMatch) continue;
    if (!checkEventTypeMatch(v, eventType).isMatch) continue;

    const tier = resolveTier(v, ctrl);
    const tierScore = tier === 'Platinum' ? 100 : tier === 'Gold' ? 75 : 50;
    eligiblePool.push({
      venue: v,
      venueId: v.$id,
      venueName: v.venueName || v.name || 'Venue',
      city: normalizeCityName(v.city),
      pincode: v.pincode || '',
      tier,
      ownerKey: resolveOwnerKey(v, ctrl),
      score: tierScore,
    });
  }

  eligiblePool.sort((a, b) => b.score - a.score);

  const setSize = Math.max(1, parseInt(store.policy.setSize, 10) || 3);
  const maxSets = Math.max(1, parseInt(store.policy.maxSets, 10) || 3);

  // Deduplicate by ownerKey across sets
  const seenOwners = new Set();
  const rankedUnique = [];
  for (const item of eligiblePool) {
    if (seenOwners.has(item.ownerKey)) continue;
    seenOwners.add(item.ownerKey);
    rankedUnique.push(item);
  }

  const sets = [];
  for (let sIdx = 0; sIdx < maxSets; sIdx += 1) {
    const slice = rankedUnique.slice(sIdx * setSize, (sIdx + 1) * setSize);
    if (slice.length === 0) break;
    sets.push({
      setNumber: sIdx + 1,
      status: sIdx === 0 ? 'released' : 'queued',
      releasedAt: sIdx === 0 ? new Date().toISOString() : null,
      venues: slice.map((x) => ({
        venueId: x.venueId,
        venueName: x.venueName,
        city: x.city,
        tier: x.tier,
        score: x.score,
      })),
    });
  }

  const batchId = `BATCH-${Date.now().toString(36).toUpperCase()}`;
  const inquiryId = inquiryInput.inquiryId || `INQ-${Date.now().toString(36).toUpperCase()}`;
  const nowIso = new Date().toISOString();

  const set1Venues = sets[0]?.venues || [];
  let createdLeadsCount = 0;

  for (const target of set1Venues) {
    const vDoc = eligiblePool.find((x) => x.venueId === target.venueId)?.venue;
    try {
      await databases.createDocument(databaseId, collections.leads, ID.unique(), {
        venueId: target.venueId,
        name: String(inquiryInput.name || ''),
        phone: String(inquiryInput.phone || ''),
        email: String(inquiryInput.email || ''),
        eventType,
        guests: requestedGuests,
        pincode: String(inquiryInput.pincode || vDoc?.pincode || ''),
        notes: `${inquiryInput.notes || ''} | BatchID: ${batchId} | Set 1`,
        status: 'New',
        createdAt: nowIso,
      });
      createdLeadsCount += 1;

      const emailTo = vDoc?.contactEmail || vDoc?.ownerEmail || vDoc?.email;
      if (emailTo) {
        sendLeadNotificationEmail(env, emailTo, {
          name: inquiryInput.name,
          phone: inquiryInput.phone,
          eventType,
          guests: requestedGuests,
          eventDate: inquiryInput.eventDate,
        }).catch(() => {});
      }
    } catch (err) {
      console.warn(`Lead write failed for venue ${target.venueId}:`, err?.message);
    }
  }

  if (set1Venues.length === 0) {
    try {
      await databases.createDocument(databaseId, collections.leads, ID.unique(), {
        venueId: 'BROADCAST',
        name: String(inquiryInput.name || ''),
        phone: String(inquiryInput.phone || ''),
        email: String(inquiryInput.email || ''),
        eventType,
        guests: requestedGuests,
        pincode: String(inquiryInput.pincode || ''),
        notes: `${inquiryInput.notes || ''} | Unmatched`,
        status: 'New',
        createdAt: nowIso,
      });
    } catch {}
  }

  const batch = {
    batchId,
    inquiryId,
    lead: {
      name: inquiryInput.name,
      phone: inquiryInput.phone,
      email: inquiryInput.email || '',
      eventType,
      guests: requestedGuests,
      eventDate: inquiryInput.eventDate || '',
      city: normalizeCityName(inquiryInput.city || ''),
      location: inquiryInput.location || '',
      pincode: inquiryInput.pincode || '',
    },
    status: sets.length > 1 ? 'active' : set1Venues.length > 0 ? 'completed' : 'unmatched',
    currentSet: sets.length > 0 ? 1 : 0,
    totalCandidates: rankedUnique.length,
    sets,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.batches = [batch, ...store.batches].slice(0, 200);
  await saveAutoDistStore(env, store);

  return {
    status: set1Venues.length > 0 ? 'success' : 'unmatched',
    message:
      set1Venues.length > 0
        ? `Distributed Set 1 to ${createdLeadsCount} matching partner venue(s).`
        : 'No exact partner venues matched yet.',
    inquiryId,
    batchId,
    matchCount: createdLeadsCount,
    eligibleVenues: set1Venues,
    batch,
  };
}
