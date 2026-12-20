const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'venue-intake-store.json');

let memoryStore = null;

function loadStore() {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      memoryStore = parsed && typeof parsed === 'object' ? parsed : {};
      return memoryStore;
    }
  } catch (err) {
    console.warn('Could not read venue-intake-store.json:', err.message);
  }
  memoryStore = {};
  return memoryStore;
}

function persistStore(store) {
  memoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.warn('Venue intake disk write skipped:', err.message);
  }
}

function getVenueIntake(venueId) {
  if (!venueId) return null;
  const store = loadStore();
  return store[venueId] || null;
}

function getAllVenueIntakes() {
  return loadStore();
}

function upsertVenueIntake(venueId, intakeData) {
  const store = loadStore();
  const record = {
    ...intakeData,
    venueId,
    updatedAt: new Date().toISOString(),
  };
  store[venueId] = record;
  persistStore(store);
  return record;
}

/**
 * Strips internal-only & hidden fields before returning intake details to public clients.
 * Ensures SEO metadata, internal call notes, and admin-hidden sections stay private while
 * exposing user-facing rules, clear minimum guarantee notices, pricing, and facilities.
 */
function sanitizePublicIntake(intake) {
  if (!intake || typeof intake !== 'object') return null;

  const vis = intake.visibility || {};
  const showMinReqs = vis.showMinimumRequirements !== false;
  const showPricing = vis.showPricingDisplay !== false;
  const showPaymentTerms = vis.showPaymentAndCancellation !== false;
  const showVendorAlcohol = vis.showFoodAlcoholVendors !== false;
  const showFacilities = vis.showFacilities !== false;

  // Build plain dispute-prevention notices required by business rules
  const guaranteeNotices = [];
  const globalMin = intake.minimumRequirements || {};
  if (globalMin.exclusiveBookingCompulsory) {
    const flat = Number(globalMin.exclusiveFlatCharge || 0);
    guaranteeNotices.push(
      flat > 0
        ? `Exclusive full-venue booking compulsory: Flat price ₹${flat.toLocaleString('en-IN')}.`
        : 'Exclusive full-venue booking compulsory for events.'
    );
  } else if (globalMin.chargedOnMinimumGuarantee && Number(globalMin.minimumGuests || 0) > 0) {
    guaranteeNotices.push(
      `Pay for minimum ${Number(globalMin.minimumGuests)} guests even if fewer attend.`
    );
  } else if (Number(globalMin.minimumGuests || 0) > 0) {
    guaranteeNotices.push(`Minimum booking requirement: ${Number(globalMin.minimumGuests)} guests.`);
  }

  if (globalMin.fullResortBooking) {
    const rooms = Number(globalMin.minimumRooms || 0);
    const roomInclusivePrice = Number(globalMin.fullResortInclusivePrice || 0);
    if (rooms > 0 && roomInclusivePrice > 0) {
      guaranteeNotices.push(
        `Full resort booking required: minimum ${rooms} rooms (Room-inclusive package ₹${roomInclusivePrice.toLocaleString('en-IN')}).`
      );
    } else if (rooms > 0) {
      guaranteeNotices.push(`Full resort / minimum room booking required: at least ${rooms} rooms.`);
    }
  }

  const spaces = Array.isArray(intake.spaces)
    ? intake.spaces.map((s) => ({
        name: s.name,
        setting: s.setting,
        ac: s.ac,
        coverType: s.coverType,
        floatingMin: s.floatingMin,
        floatingMax: s.floatingMax,
        banquetMin: s.banquetMin,
        banquetMax: s.banquetMax,
        theatreMin: s.theatreMin,
        theatreMax: s.theatreMax,
        canCombine: s.canCombine,
        parallelEventsAllowed: s.parallelEventsAllowed,
        slots: s.slots,
        setupTime: s.setupTime,
        extraHourCharge: s.extraHourCharge,
        musicCutoff: s.musicCutoff,
        closingTime: s.closingTime,
        spacePhotos: s.spacePhotos || [],
      }))
    : [];

  // Category-specific public rules (omit internal pricing/notes if category rules disabled)
  const categoryRules = intake.partyCategories?.differentRulesPerCategory
    ? (intake.categoryOverrides || []).map((c) => ({
        category: c.category,
        minimumGuests: c.minimumGuests,
        minimumSpend: c.minimumSpend,
        exclusiveBookingCompulsory: c.exclusiveBookingCompulsory,
        exclusiveFlatCharge: c.exclusiveFlatCharge,
        chargedOnMinimumGuarantee: c.chargedOnMinimumGuarantee,
        customRuleSummary: c.customRuleSummary,
        notice:
          c.exclusiveBookingCompulsory && Number(c.exclusiveFlatCharge || 0) > 0
            ? `Exclusive booking flat price ₹${Number(c.exclusiveFlatCharge).toLocaleString('en-IN')}`
            : c.chargedOnMinimumGuarantee && Number(c.minimumGuests || 0) > 0
            ? `Pay for minimum ${Number(c.minimumGuests)} guests even if fewer attend.`
            : '',
      }))
    : [];

  const pricingDisplay = intake.pricingDisplay || {};

  return {
    venueName: intake.basics?.venueName,
    venueType: intake.basics?.venueType,
    area: intake.basics?.area,
    city: intake.basics?.city,
    landmark: intake.basics?.landmark,
    mapPin: intake.basics?.mapPin,
    spaceCount: intake.basics?.spaceCount,
    guaranteeNotices,
    partyCategories: {
      allowedCategories: intake.partyCategories?.allowedCategories || [],
      mostPopularCategory: intake.partyCategories?.mostPopularCategory || '',
      disallowedCategories: vis.showDisallowedCategories !== false
        ? intake.partyCategories?.disallowedCategories || []
        : [],
      disallowedReason: vis.showDisallowedCategories !== false
        ? intake.partyCategories?.disallowedReason || ''
        : '',
      dayTimeLimits: intake.partyCategories?.dayTimeLimits || '',
      categoryRules,
    },
    minimumRequirements: showMinReqs
      ? {
          minimumGuests: globalMin.minimumGuests,
          chargedOnMinimumGuarantee: globalMin.chargedOnMinimumGuarantee,
          minimumSpend: globalMin.minimumSpend,
          exclusiveBookingCompulsory: globalMin.exclusiveBookingCompulsory,
          exclusiveFlatCharge: globalMin.exclusiveFlatCharge,
          fullResortBooking: globalMin.fullResortBooking,
          minimumRooms: globalMin.minimumRooms,
          fullResortInclusivePrice: globalMin.fullResortInclusivePrice,
          minimumNights: globalMin.minimumNights,
          minimumBookingHours: globalMin.minimumBookingHours,
          minimumLeadTimeDays: globalMin.minimumLeadTimeDays,
          acceptsSmallGroups: globalMin.acceptsSmallGroups,
          smallGroupPrice: globalMin.smallGroupPrice,
          smallGroupPricingMode: globalMin.smallGroupPricingMode,
          guaranteeAppliesTo: globalMin.guaranteeAppliesTo,
          adjustmentAllowedDaysBefore: globalMin.adjustmentAllowedDaysBefore,
          weekendPeakTable: globalMin.weekendPeakTable || [],
        }
      : null,
    spaces,
    pricingDisplay: showPricing
      ? {
          models: pricingDisplay.models || [],
          // Odd-situation logic: if exclusive booking compulsory, hide guest slabs & show flat price
          hideGuestSlabs: Boolean(globalMin.exclusiveBookingCompulsory),
          exclusiveFlatPrice: globalMin.exclusiveFlatCharge,
          rateTable: globalMin.exclusiveBookingCompulsory ? [] : pricingDisplay.rateTable || [],
          vegRate: pricingDisplay.vegRate,
          nonVegRate: pricingDisplay.nonVegRate,
          jainRate: pricingDisplay.jainRate,
          taxMode: pricingDisplay.taxMode,
          roomRate: pricingDisplay.roomRate,
          freeRoomsIncluded: pricingDisplay.freeRoomsIncluded,
          extraGuestCharge: pricingDisplay.extraGuestCharge,
          discountsOffer: pricingDisplay.discountsOffer,
          rentalAndCateringMode: pricingDisplay.rentalAndCateringMode,
        }
      : null,
    paymentTerms: showPaymentTerms ? intake.paymentTerms || null : null,
    foodAlcoholVendors: showVendorAlcohol ? intake.foodAlcoholVendors || null : null,
    facilities: showFacilities
      ? {
          ...(intake.facilities || {}),
          // Keep internal-only declaration details private
          declarationAccepted: undefined,
        }
      : null,
    // Intentionally omit: basics internal whatsapp/responseHours if marked hidden, seoKeywords, internalNotes, blackoutDates if marked hidden
    ...(vis.showBlackoutDates ? { blackoutDates: intake.blackoutDates || '', peakSeasonDates: intake.peakSeasonDates || '' } : {}),
  };
}

function normalizeBlockedDates(raw) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  for (const item of raw) {
    if (!item) continue;
    let dateStr = '';
    let reason = 'Booked / Unavailable';
    if (typeof item === 'string') {
      dateStr = item.trim().slice(0, 10);
    } else if (typeof item === 'object') {
      dateStr = String(item.date || '').trim().slice(0, 10);
      if (item.reason && String(item.reason).trim()) {
        reason = String(item.reason).trim().slice(0, 120);
      }
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      map.set(dateStr, { date: dateStr, reason });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function getVenueBlockedDates(venueId) {
  const intake = getVenueIntake(venueId);
  return normalizeBlockedDates(intake?.blockedDates || []);
}

function setVenueBlockedDates(venueId, blockedDates) {
  if (!venueId) return [];
  const store = loadStore();
  const prev = store[venueId] || {};
  const normalized = normalizeBlockedDates(blockedDates);
  store[venueId] = {
    ...prev,
    venueId,
    blockedDates: normalized,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  return normalized;
}

module.exports = {
  getVenueIntake,
  getAllVenueIntakes,
  upsertVenueIntake,
  sanitizePublicIntake,
  normalizeBlockedDates,
  getVenueBlockedDates,
  setVenueBlockedDates,
};
