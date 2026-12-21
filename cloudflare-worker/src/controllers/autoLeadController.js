import { ID } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import {
  CATEGORY_BUCKETS,
  getAutoDistStore,
  saveAutoDistStore,
  fetchAllVenuesFromAppwrite,
  buildVenueTelemetry,
  checkSubscriptionEligibility,
  checkEventTypeMatch,
  checkCapacityMatch,
  isBelow100Plan,
  dispatchAutoLeadBatch,
} from '../utils/leadDistribution';
import { sendLeadNotificationEmail } from '../utils/emailService';

function normalizeCity(cityStr) {
  const raw = String(cityStr || '').trim();
  return raw ? raw.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : '';
}

export const getAutoOverview = async (c) => {
  try {
    const eventCategory = c.req.query('eventCategory') || 'BY_CATEGORY';
    const cityFilter = String(c.req.query('city') || '').trim().toLowerCase();

    const [store, allVenues] = await Promise.all([
      getAutoDistStore(c.env),
      fetchAllVenuesFromAppwrite(c.env),
    ]);

    const telemetry = buildVenueTelemetry(store.batches, store.engagements);
    const paidVenues = allVenues.filter((v) => checkSubscriptionEligibility(v).isEligible);

    const cityMap = new Map();
    const matrix = [];

    for (const v of paidVenues) {
      const city = normalizeCity(v.city) || 'Other';
      if (cityFilter && city.toLowerCase() !== cityFilter) continue;

      cityMap.set(city, (cityMap.get(city) || 0) + 1);

      const ctrl = store.venueControls[v.$id] || {};
      const t = telemetry[v.$id] || { monthlyLeads: 0, totalEngagements: 0, lastAssignedAt: null };
      const cap = isBelow100Plan(v) ? store.policy.below100MonthlyCap : store.policy.above100MonthlyCap;

      let categoryMatch = true;
      if (eventCategory && eventCategory !== 'BY_CATEGORY' && eventCategory !== 'ALL') {
        const bucket = CATEGORY_BUCKETS.find((b) => b.key === eventCategory);
        if (bucket) {
          categoryMatch = bucket.terms.some((term) => checkEventTypeMatch(v, term).isMatch);
        } else {
          categoryMatch = checkEventTypeMatch(v, eventCategory).isMatch;
        }
      }
      if (!categoryMatch) continue;

      matrix.push({
        venueId: v.$id,
        venueName: v.venueName || v.name || 'Unnamed Venue',
        city,
        pincode: v.pincode || '',
        capacity: Number(v.capacity || 0),
        subscriptionPlan: v.subscriptionPlan || '',
        segment: isBelow100Plan(v) ? 'below100' : 'above100',
        paused: Boolean(ctrl.paused),
        phone: ctrl.phoneOverride || v.contactNumber || '',
        monthlyLeads: t.monthlyLeads,
        monthlyCap: cap,
        totalEngagements: t.totalEngagements,
        lastAssignedAt: t.lastAssignedAt,
      });
    }

    const allCities = Array.from(cityMap.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count);

    return c.json({
      status: 'success',
      data: {
        policy: store.policy,
        totalVenuesScanned: allVenues.length,
        allCities,
        categoryBuckets: CATEGORY_BUCKETS,
        matrix,
        telemetry,
        venueControls: store.venueControls,
        batches: store.batches,
      },
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const savePolicy = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const store = await getAutoDistStore(c.env);
    store.policy = {
      ...store.policy,
      ...body,
      weights: { ...store.policy.weights, ...(body?.weights || {}) },
    };
    await saveAutoDistStore(c.env, store);
    return c.json({ status: 'success', message: 'Auto lead distribution policy saved', data: store.policy }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const saveVenueControl = async (c) => {
  try {
    const venueId = c.req.param('venueId');
    if (!venueId) return c.json({ status: 'error', message: 'venueId is required' }, 400);
    const body = await c.req.json().catch(() => ({}));
    const store = await getAutoDistStore(c.env);
    store.venueControls[venueId] = {
      ...(store.venueControls[venueId] || {}),
      ...body,
      updatedAt: new Date().toISOString(),
    };
    await saveAutoDistStore(c.env, store);
    return c.json({
      status: 'success',
      message: 'Venue distribution controls updated',
      data: store.venueControls[venueId],
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const saveVenuePhone = async (c) => {
  try {
    const venueId = c.req.param('venueId');
    const body = await c.req.json().catch(() => ({}));
    const clean = String(body?.phone || '').replace(/[^\d+]/g, '').trim();
    if (!venueId || clean.replace(/\D/g, '').length < 10) {
      return c.json({ status: 'error', message: 'Valid 10-digit phone number is required' }, 400);
    }

    const store = await getAutoDistStore(c.env);
    store.venueControls[venueId] = {
      ...(store.venueControls[venueId] || {}),
      phoneOverride: clean,
      updatedAt: new Date().toISOString(),
    };
    await saveAutoDistStore(c.env, store);

    try {
      const { databases, databaseId, collections } = getAppwriteServices(c.env);
      await databases.updateDocument(databaseId, collections.venues, venueId, { contactNumber: clean });
    } catch {}

    return c.json({
      status: 'success',
      message: `Saved working phone (${clean}) for venue.`,
      data: store.venueControls[venueId],
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const simulateSets = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const [store, allVenues] = await Promise.all([
      getAutoDistStore(c.env),
      fetchAllVenuesFromAppwrite(c.env),
    ]);
    const guests = parseInt(String(body.guests || 0), 10) || 0;
    const eventType = String(body.eventType || 'Event');
    const cityFilter = String(body.city || '').trim().toLowerCase();

    const matched = allVenues.filter((v) => {
      const ctrl = store.venueControls[v.$id] || {};
      if (ctrl.paused) return false;
      if (!checkSubscriptionEligibility(v).isEligible) return false;
      if (cityFilter && !String(v.city || '').toLowerCase().includes(cityFilter)) return false;
      if (!checkCapacityMatch(v, guests).isMatch) return false;
      if (!checkEventTypeMatch(v, eventType).isMatch) return false;
      return true;
    });

    const setSize = Math.max(1, parseInt(store.policy.setSize, 10) || 3);
    const maxSets = Math.max(1, parseInt(store.policy.maxSets, 10) || 3);
    const sets = [];
    for (let i = 0; i < maxSets; i += 1) {
      const slice = matched.slice(i * setSize, (i + 1) * setSize);
      if (slice.length === 0) break;
      sets.push({
        setNumber: i + 1,
        venues: slice.map((v) => ({
          venueId: v.$id,
          venueName: v.venueName || v.name || 'Venue',
          city: v.city || '',
          pincode: v.pincode || '',
        })),
      });
    }

    return c.json({ status: 'success', data: { totalCandidates: matched.length, sets } }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const dispatchLead = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { name, phone, eventType } = body;
    if (!name || !phone || !eventType) {
      return c.json({ status: 'error', message: 'name, phone, and eventType are required' }, 400);
    }
    const result = await dispatchAutoLeadBatch(c.env, body);
    return c.json(
      { status: 'success', message: result.message, data: result },
      result.status === 'success' ? 201 : 200
    );
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

async function releaseNextSetInternal(env, store, batch) {
  const nextSet = (batch.sets || []).find((s) => s.status === 'queued');
  if (!nextSet) {
    return { released: false, reason: 'No queued sets left for this batch' };
  }

  const { databases, databaseId, collections } = getAppwriteServices(env);
  let deliveredCount = 0;
  for (const target of nextSet.venues || []) {
    try {
      await databases.createDocument(databaseId, collections.leads, ID.unique(), {
        venueId: target.venueId,
        name: String(batch.lead?.name || ''),
        phone: String(batch.lead?.phone || ''),
        email: String(batch.lead?.email || ''),
        eventType: String(batch.lead?.eventType || 'Event'),
        guests: Number(batch.lead?.guests || 0),
        pincode: String(batch.lead?.pincode || ''),
        notes: `BatchID: ${batch.batchId} | Set ${nextSet.setNumber} | City: ${batch.lead?.city || ''}`,
        status: 'New',
        createdAt: new Date().toISOString(),
      });
      deliveredCount += 1;
      const vDoc = await databases.getDocument(databaseId, collections.venues, target.venueId).catch(() => null);
      const emailTo = vDoc?.contactEmail || vDoc?.ownerEmail;
      if (emailTo) {
        sendLeadNotificationEmail(env, emailTo, batch.lead).catch(() => {});
      }
    } catch {}
  }

  nextSet.status = 'released';
  nextSet.releasedAt = new Date().toISOString();
  batch.currentSet = nextSet.setNumber;
  batch.updatedAt = new Date().toISOString();
  if (!(batch.sets || []).some((s) => s.status === 'queued')) {
    batch.status = 'completed';
  }
  return { released: true, setNumber: nextSet.setNumber, deliveredCount };
}

export const releaseBatchNextSet = async (c) => {
  try {
    const batchId = c.req.param('batchId');
    const store = await getAutoDistStore(c.env);
    const batch = store.batches.find((b) => b.batchId === batchId);
    if (!batch) return c.json({ status: 'error', message: 'Batch not found' }, 404);

    const res = await releaseNextSetInternal(c.env, store, batch);
    await saveAutoDistStore(c.env, store);
    return c.json({
      status: 'success',
      message: res.released ? `Released Set ${res.setNumber} (${res.deliveredCount} venues)` : res.reason,
      data: res,
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const closeBatch = async (c) => {
  try {
    const batchId = c.req.param('batchId');
    const body = await c.req.json().catch(() => ({}));
    const store = await getAutoDistStore(c.env);
    const batch = store.batches.find((b) => b.batchId === batchId);
    if (!batch) return c.json({ status: 'error', message: 'Batch not found' }, 404);

    batch.status = body.reason || 'CLOSED_BOOKED';
    batch.closeNote = body.note || '';
    batch.updatedAt = new Date().toISOString();
    await saveAutoDistStore(c.env, store);
    return c.json({ status: 'success', message: `Batch ${batchId} closed as ${batch.status}`, data: batch }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const triggerDueReleases = async (c) => {
  try {
    const store = await getAutoDistStore(c.env);
    const delayMs = Math.max(1, Number(store.policy.releaseDelayHours || 24)) * 3600000;
    const now = Date.now();
    let checked = 0;
    let releasedSet2 = 0;
    let releasedSet3 = 0;

    for (const batch of store.batches) {
      if (batch.status !== 'active') continue;
      checked += 1;
      const lastReleased = (batch.sets || []).filter((s) => s.status === 'released').pop();
      if (!lastReleased?.releasedAt) continue;
      if (now - new Date(lastReleased.releasedAt).getTime() >= delayMs) {
        const res = await releaseNextSetInternal(c.env, store, batch);
        if (res.released) {
          if (res.setNumber === 2) releasedSet2 += 1;
          if (res.setNumber === 3) releasedSet3 += 1;
        }
      }
    }

    await saveAutoDistStore(c.env, store);
    return c.json({
      status: 'success',
      message: `Checked ${checked} active batch(es): released Set 2 (${releasedSet2}), Set 3 (${releasedSet3})`,
      data: { checked, releasedSet2, releasedSet3 },
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const trackEngagement = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const entry = {
      id: `eng-${Date.now()}`,
      appwriteLeadId: body.appwriteLeadId || '',
      batchId: body.batchId || '',
      venueId: body.venueId || '',
      actionType: body.actionType || 'open',
      createdAt: new Date().toISOString(),
    };
    const store = await getAutoDistStore(c.env);
    store.engagements = [entry, ...store.engagements].slice(0, 1000);
    await saveAutoDistStore(c.env, store);
    return c.json({ status: 'success', data: entry }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
