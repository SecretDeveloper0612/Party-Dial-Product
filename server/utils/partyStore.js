const fs = require('fs');
const path = require('path');
const { DEFAULT_PARTIES } = require('./defaultParties');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'party-store.json');

let memoryStore = null;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadStore() {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      memoryStore = {
        parties: Array.isArray(parsed.parties) && parsed.parties.length > 0 ? parsed.parties : clone(DEFAULT_PARTIES),
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      };
      return memoryStore;
    }
  } catch (err) {
    console.warn('Could not read party-store.json, initializing fresh store:', err.message);
  }
  memoryStore = {
    parties: clone(DEFAULT_PARTIES),
    bookings: [],
  };
  persistStore(memoryStore);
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
    // Non-fatal in read-only environments (e.g. serverless)
    console.warn('Party store disk write skipped:', err.message);
  }
}

function getConfirmedCounts(bookings) {
  const byParty = {};
  for (const b of bookings) {
    if (b.status !== 'confirmed') continue;
    if (!byParty[b.partyId]) {
      byParty[b.partyId] = { totalBooked: 0, byTierId: {}, byTierName: {} };
    }
    const bucket = byParty[b.partyId];
    for (const item of b.items || []) {
      const qty = Math.max(0, Number(item.qty || 0));
      if (!qty) continue;
      bucket.totalBooked += qty;
      if (item.tierId) bucket.byTierId[item.tierId] = (bucket.byTierId[item.tierId] || 0) + qty;
      if (item.tierName) bucket.byTierName[item.tierName] = (bucket.byTierName[item.tierName] || 0) + qty;
    }
  }
  return byParty;
}

function listParties() {
  const store = loadStore();
  const counts = getConfirmedCounts(store.bookings);
  return store.parties.map((p) => {
    const partyCounts = counts[p.id];
    const tiers = (p.tiers || []).map((t) => {
      const extra = partyCounts
        ? partyCounts.byTierId[t.id] ?? partyCounts.byTierName[t.name] ?? 0
        : 0;
      const baseSold = Math.max(0, Number(t.soldQty || 0));
      const totalQty = Math.max(1, Number(t.totalQty || 1));
      return {
        ...t,
        soldQty: Math.min(totalQty, baseSold + extra),
      };
    });
    return {
      ...p,
      bookingStatus: p.bookingStatus || 'live',
      tiers,
    };
  });
}

function upsertParty(party) {
  const store = loadStore();
  const counts = getConfirmedCounts(store.bookings)[party.id];
  const sanitized = {
    ...party,
    bookingStatus: party.bookingStatus || 'live',
    updatedAt: new Date().toISOString(),
    tiers: (party.tiers || []).map((t) => {
      const bookedRuntime = counts
        ? counts.byTierId[t.id] ?? counts.byTierName[t.name] ?? 0
        : 0;
      const baseSold = Math.max(0, Number(t.soldQty || 0) - bookedRuntime);
      const totalQty = Math.max(1, Number(t.totalQty || 1));
      return {
        ...t,
        totalQty,
        maxPerBooking: Math.max(1, Math.min(Number(t.maxPerBooking || 1), totalQty)),
        soldQty: Math.min(totalQty, baseSold),
      };
    }),
  };

  const idx = store.parties.findIndex((p) => p.id === sanitized.id);
  if (idx >= 0) {
    store.parties[idx] = { ...store.parties[idx], ...sanitized };
  } else {
    store.parties.unshift(sanitized);
  }
  persistStore(store);
  return listParties().find((p) => p.id === sanitized.id) || sanitized;
}

function updateParty(id, patch) {
  const store = loadStore();
  const idx = store.parties.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  store.parties[idx] = {
    ...store.parties[idx],
    ...patch,
    id,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  return listParties().find((p) => p.id === id);
}

function deleteParty(id) {
  const store = loadStore();
  const prevLen = store.parties.length;
  store.parties = store.parties.filter((p) => p.id !== id);
  if (store.parties.length === prevLen) return false;
  persistStore(store);
  return true;
}

function listBookings(partyId) {
  const store = loadStore();
  const all = [...store.bookings].sort(
    (a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime()
  );
  if (partyId && partyId !== 'ALL') {
    return all.filter((b) => b.partyId === partyId);
  }
  return all;
}

function upsertBooking(booking) {
  const store = loadStore();
  const { pdfBase64: _stripPdf, ...cleanBooking } = booking;
  const assignedId =
    cleanBooking.id ||
    cleanBooking.bookingCode ||
    `ptyb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const record = {
    ...cleanBooking,
    id: assignedId,
    status: cleanBooking.status || 'confirmed',
    bookedAt: cleanBooking.bookedAt || new Date().toISOString(),
  };
  const idx = store.bookings.findIndex(
    (b) =>
      (b.id && b.id === record.id) ||
      (record.bookingCode && b.bookingCode && b.bookingCode === record.bookingCode)
  );
  if (idx >= 0) {
    store.bookings[idx] = { ...store.bookings[idx], ...record };
  } else {
    store.bookings.unshift(record);
  }
  persistStore(store);
  return record;
}

function cancelBooking(id) {
  const store = loadStore();
  const idx = store.bookings.findIndex((b) => b.id === id || b.bookingCode === id);
  if (idx < 0) return null;
  store.bookings[idx] = {
    ...store.bookings[idx],
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
  };
  persistStore(store);
  return store.bookings[idx];
}

function toggleCheckIn(bookingId, ticketId) {
  const store = loadStore();
  const idx = store.bookings.findIndex((b) => b.id === bookingId || b.bookingCode === bookingId);
  if (idx < 0) return null;
  const booking = store.bookings[idx];
  booking.tickets = (booking.tickets || []).map((t) =>
    t.ticketId === ticketId
      ? {
          ...t,
          checkedIn: !t.checkedIn,
          checkedInAt: !t.checkedIn
            ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : undefined,
        }
      : t
  );
  store.bookings[idx] = booking;
  persistStore(store);
  return booking;
}

module.exports = {
  listParties,
  upsertParty,
  updateParty,
  deleteParty,
  listBookings,
  upsertBooking,
  cancelBooking,
  toggleCheckIn,
};
