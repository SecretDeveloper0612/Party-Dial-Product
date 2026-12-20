const fs = require('fs');
const path = require('path');

const STORE_PATH = path.join(__dirname, '..', 'data', 'lead-auto-dist-store.json');

const DEFAULT_POLICY = {
    autoModeEnabled: true,
    weights: {
        distanceLocality: 25,
        budgetFit: 20,
        capacityFit: 15,
        planTier: 15,
        responseHistory: 15,
        fairness: 10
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
    capMode: 'soft', // 'hard' (remove from pool) | 'soft' (score penalty)
    requirePhoneStrictly: false,
    above100MonthlyCap: 60,
    below100MonthlyCap: 45,
    below100AllowFallbackToAbove100: false,
    distributionRotationMode: 'score_with_cooldown' // 'score_with_cooldown' | 'round_robin_sets'
};

let memoryStore = null;

function ensureDir() {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function createEmptyStore() {
    return {
        policy: { ...DEFAULT_POLICY, weights: { ...DEFAULT_POLICY.weights }, countedActions: [...DEFAULT_POLICY.countedActions] },
        venueControls: {},
        cityCursors: {},
        batches: [],
        engagements: []
    };
}

function normalizePolicy(raw) {
    const base = {
        ...DEFAULT_POLICY,
        weights: { ...DEFAULT_POLICY.weights },
        countedActions: [...DEFAULT_POLICY.countedActions]
    };
    if (!raw || typeof raw !== 'object') return base;
    return {
        ...base,
        ...raw,
        weights: {
            ...base.weights,
            ...(raw.weights && typeof raw.weights === 'object' ? raw.weights : {})
        },
        countedActions: Array.isArray(raw.countedActions) && raw.countedActions.length > 0
            ? raw.countedActions.filter(a => ['open', 'call', 'whatsapp'].includes(String(a).toLowerCase()))
            : base.countedActions
    };
}

function readStore() {
    if (memoryStore) return memoryStore;
    try {
        ensureDir();
        if (fs.existsSync(STORE_PATH)) {
            const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
            memoryStore = {
                policy: normalizePolicy(parsed?.policy),
                venueControls: parsed?.venueControls && typeof parsed.venueControls === 'object' ? parsed.venueControls : {},
                cityCursors: parsed?.cityCursors && typeof parsed.cityCursors === 'object' ? parsed.cityCursors : {},
                batches: Array.isArray(parsed?.batches) ? parsed.batches : [],
                engagements: Array.isArray(parsed?.engagements) ? parsed.engagements : []
            };
            return memoryStore;
        }
    } catch (err) {
        console.warn('[AutoLeadStore] Read warning:', err.message);
    }
    memoryStore = createEmptyStore();
    return memoryStore;
}

function writeStore(nextStore) {
    memoryStore = {
        policy: normalizePolicy(nextStore?.policy),
        venueControls: nextStore?.venueControls && typeof nextStore.venueControls === 'object' ? nextStore.venueControls : {},
        cityCursors: nextStore?.cityCursors && typeof nextStore.cityCursors === 'object' ? nextStore.cityCursors : {},
        batches: Array.isArray(nextStore?.batches) ? nextStore.batches : [],
        engagements: Array.isArray(nextStore?.engagements) ? nextStore.engagements : []
    };
    try {
        ensureDir();
        fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
    } catch (err) {
        console.warn('[AutoLeadStore] Disk persist skipped:', err.message);
    }
    return memoryStore;
}

function getPolicy() {
    return readStore().policy;
}

function updatePolicy(patch) {
    const store = readStore();
    const updated = normalizePolicy({
        ...store.policy,
        ...(patch && typeof patch === 'object' ? patch : {}),
        weights: {
            ...store.policy.weights,
            ...(patch?.weights && typeof patch.weights === 'object' ? patch.weights : {})
        }
    });
    store.policy = updated;
    writeStore(store);
    return updated;
}

function getVenueControls(venueId) {
    const store = readStore();
    return store.venueControls[venueId] || {
        paused: false,
        complaintFlag: false,
        complaintNote: '',
        tierOverride: 'Auto',
        ownerKeyOverride: '',
        localityKmOverride: null,
        customMonthlyCap: null
    };
}

function updateVenueControls(venueId, patch) {
    const store = readStore();
    const existing = getVenueControls(venueId);
    const next = {
        ...existing,
        ...(patch && typeof patch === 'object' ? patch : {}),
        updatedAt: new Date().toISOString()
    };
    store.venueControls[venueId] = next;
    writeStore(store);
    return next;
}

function getAllVenueControls() {
    return readStore().venueControls;
}

function getAllBatches() {
    return readStore().batches;
}

function getBatchById(batchId) {
    return readStore().batches.find(b => b.batchId === batchId) || null;
}

function saveBatch(batch) {
    const store = readStore();
    const idx = store.batches.findIndex(b => b.batchId === batch.batchId);
    if (idx >= 0) {
        store.batches[idx] = batch;
    } else {
        store.batches.unshift(batch);
        // Keep last 500 batches in active store
        if (store.batches.length > 500) {
            store.batches = store.batches.slice(0, 500);
        }
    }
    writeStore(store);
    return batch;
}

function getAllEngagements() {
    return readStore().engagements;
}

function appendEngagementRecord(record) {
    const store = readStore();
    store.engagements.unshift(record);
    if (store.engagements.length > 5000) {
        store.engagements = store.engagements.slice(0, 5000);
    }
    writeStore(store);
    return record;
}

function getCityCursor(city, segment, categoryGroup = 'general') {
    const store = readStore();
    const key = `${String(city || '').toLowerCase()}__${String(segment || '').toLowerCase()}__${String(categoryGroup || 'general').toLowerCase()}`;
    return Number(store.cityCursors?.[key] || 0);
}

function advanceCityCursor(city, segment, categoryGroup = 'general', step = 1, totalSets = 0) {
    const store = readStore();
    if (!store.cityCursors) store.cityCursors = {};
    const key = `${String(city || '').toLowerCase()}__${String(segment || '').toLowerCase()}__${String(categoryGroup || 'general').toLowerCase()}`;
    const current = Number(store.cityCursors[key] || 0);
    const next = totalSets > 0 ? (current + step) % totalSets : 0;
    store.cityCursors[key] = next;
    writeStore(store);
    return next;
}

module.exports = {
    DEFAULT_POLICY,
    readStore,
    writeStore,
    getPolicy,
    updatePolicy,
    getVenueControls,
    updateVenueControls,
    getAllVenueControls,
    getAllBatches,
    getBatchById,
    saveBatch,
    getAllEngagements,
    appendEngagementRecord,
    getCityCursor,
    advanceCityCursor
};
