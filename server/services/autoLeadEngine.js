const {
    databases,
    DATABASE_ID,
    LEADS_COLLECTION_ID,
    VENUES_COLLECTION_ID,
    ID
} = require('../config/appwrite');
const { Query } = require('node-appwrite');
const { sendPushNotification } = require('../utils/notifications');
const { sendLeadNotificationEmail } = require('../utils/emailService');
const { getVenueIntake } = require('../utils/venueIntakeStore');
const {
    isWeddingCategoryLead,
    isBelow100Plan,
    checkEventTypeMatch,
    checkLocationMatch,
    checkCapacityMatch,
    checkSubscriptionEligibility
} = require('./leadDistributionService');
const {
    getPolicy,
    getAllVenueControls,
    getVenueControls,
    getAllBatches,
    getBatchById,
    saveBatch,
    getAllEngagements,
    appendEngagementRecord,
    getCityCursor,
    advanceCityCursor
} = require('../utils/leadAutoDistStore');

const LEAD_DISTRIBUTIONS_COLLECTION_ID = process.env.APPWRITE_LEAD_DISTRIBUTIONS_COLLECTION_ID || 'lead_distributions';

async function fetchAllVenues() {
    const allVenues = [];
    let offset = 0;
    const batchSize = 100;
    while (true) {
        const res = await databases.listDocuments(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            [Query.limit(batchSize), Query.offset(offset)]
        );
        allVenues.push(...(res.documents || []));
        if (allVenues.length >= (res.total || 0) || (res.documents || []).length === 0) break;
        offset += batchSize;
    }
    return allVenues;
}

function getPaidSegment(venue) {
    return isBelow100Plan(venue) ? 'below100' : 'above100';
}

function normalizeCityName(cityStr) {
    const raw = String(cityStr || '').trim();
    if (!raw) return '';
    return raw
        .toLowerCase()
        .replace(/\b\w/g, ch => ch.toUpperCase());
}

function resolveTier(venue, control) {
    const override = control?.tierOverride;
    if (override && ['Platinum', 'Gold', 'Silver'].includes(override)) {
        return override;
    }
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
    const owner = String(venue.ownerName || '').trim().toLowerCase();
    if (owner) return `owner:${owner}`;
    return `venue:${venue.$id}`;
}

function hasWorkingPhone(venue, intake, control) {
    const raw = control?.phoneOverride || intake?.contactPhone || venue.contactNumber || venue.phone || '';
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length < 10) return false;
    if (/^0+$/.test(digits.slice(-10))) return false;
    return true;
}

function hasValidEmail(venue) {
    const email = String(venue.contactEmail || venue.ownerEmail || '').trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isDateBlackedOut(intake, eventDateStr) {
    if (!eventDateStr || !intake) return { blocked: false };
    const needle = String(eventDateStr).trim().slice(0, 10);
    if (!needle) return { blocked: false };

    const spaces = Array.isArray(intake.spaces) ? intake.spaces : [];
    for (const sp of spaces) {
        const blackout = String(sp?.blackoutDates || '').trim();
        if (blackout && blackout.includes(needle)) {
            return { blocked: true, reason: `Event date ${needle} is marked as blackout in ${sp.name || 'space schedule'}` };
        }
    }
    return { blocked: false };
}

function parseNumberLoose(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    const str = String(val || '').replace(/,/g, '').trim();
    if (!str) return 0;
    const m = str.match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
}

function parseCustomerBudget(budgetInput, guests) {
    if (!budgetInput) return 0;
    const raw = String(budgetInput).toLowerCase().replace(/,/g, '').trim();
    if (!raw || raw === 'any' || raw === 'flexible') return 0;

    let multiplier = 1;
    if (/lakh|lac|\bl\b/.test(raw)) multiplier = 100000;
    else if (/cr|crore/.test(raw)) multiplier = 10000000;
    else if (/\bk\b/.test(raw)) multiplier = 1000;

    const parts = raw.split(/[-–to]+/).map(p => parseNumberLoose(p)).filter(n => n > 0);
    if (parts.length === 0) return 0;
    const val = Math.max(...parts) * multiplier;
    // Heuristic: if user typed a per-plate figure <= 10000 without lakh/k and has guests > 10
    if (val > 0 && val <= 10000 && multiplier === 1 && guests > 10) {
        return val * guests;
    }
    return val;
}

function estimateVenueTotalCost(venue, intake, guests) {
    const pax = Math.max(parseInt(guests, 10) || 1, 1);
    const flatExclusive = parseNumberLoose(intake?.minimumRequirements?.exclusiveFlatCharge || intake?.pricingDisplay?.exclusiveFlatPrice);
    if (intake?.minimumRequirements?.exclusiveBookingCompulsory && flatExclusive > 0) {
        return flatExclusive;
    }

    const veg = parseNumberLoose(intake?.pricingDisplay?.vegRate || venue.perPlateVeg);
    const nonVeg = parseNumberLoose(intake?.pricingDisplay?.nonVegRate || venue.perPlateNonVeg);
    const plateBase = veg > 0 ? veg : nonVeg;
    const minGuarantee = parseNumberLoose(intake?.minimumRequirements?.minimumGuests);
    const billableGuests = minGuarantee > pax && intake?.minimumRequirements?.chargedOnMinimumGuarantee
        ? minGuarantee
        : pax;

    if (plateBase > 0) {
        return plateBase * billableGuests;
    }

    const minSpend = parseNumberLoose(intake?.minimumRequirements?.minimumSpend);
    if (minSpend > 0) return minSpend;

    return 0;
}

function checkIntakeEventSupport(venue, intake, requestedEventType) {
    const baseCheck = checkEventTypeMatch(venue, requestedEventType);
    if (!intake?.partyCategories) return baseCheck;

    const normReq = String(requestedEventType || '').toLowerCase().trim();
    const disallowed = Array.isArray(intake.partyCategories.disallowedCategories)
        ? intake.partyCategories.disallowedCategories
        : [];
    const hitDisallowed = disallowed.find(d => {
        const nd = String(d).toLowerCase().trim();
        return nd && (normReq.includes(nd) || nd.includes(normReq));
    });
    if (hitDisallowed) {
        return {
            isMatch: false,
            reason: `Venue intake explicitly disallows "${hitDisallowed}"${intake.partyCategories.disallowedReason ? ` (${intake.partyCategories.disallowedReason})` : ''}`
        };
    }

    const allowed = Array.isArray(intake.partyCategories.allowedCategories)
        ? intake.partyCategories.allowedCategories
        : [];
    if (allowed.some(a => {
        const na = String(a).toLowerCase().trim();
        return na && (normReq.includes(na) || na.includes(normReq));
    })) {
        return { isMatch: true, reason: null };
    }

    return baseCheck;
}

const CATEGORY_BUCKETS = [
    {
        key: 'wedding',
        label: 'Wedding & Pre-Wedding',
        terms: ['Wedding Events', 'Wedding', 'Pre-Wedding Events', 'Pre-Wedding', 'Engagement Ceremony', 'Engagement', 'Sangeet', 'Mehendi', 'Haldi', 'Reception', 'Shaadi'],
        above100Only: true
    },
    {
        key: 'birthday',
        label: 'Birthday & Kids Party',
        terms: ['Birthday Party', 'Kids Parties', 'Kids Birthday', 'Adult Birthday', 'Milestone Birthday'],
        above100Only: false
    },
    {
        key: 'corporate',
        label: 'Corporate & Conference',
        terms: ['Corporate Events', 'Conference', 'Seminar', 'Product Launch', 'Team Outing', 'Offsite', 'Annual Day', 'Training'],
        above100Only: false
    },
    {
        key: 'family',
        label: 'Anniversary & Family',
        terms: ['Anniversary Party', 'Anniversary', 'Family Functions', 'Baby Shower', 'Housewarming Party', 'Retirement', 'Farewell', 'Religious / Puja'],
        above100Only: false
    },
    {
        key: 'social',
        label: 'Kitty & Social',
        terms: ['Kitty Party', 'Social Gatherings', 'Get-Together', 'Festival Parties'],
        above100Only: false
    },
    {
        key: 'nightlife',
        label: 'DJ, Pool & Theme Party',
        terms: ['Entertainment / Theme Parties', 'Bachelor / Bachelorette Party', 'Cocktail Night', 'DJ Night', 'Pool Party', "New Year's Eve", 'Theme Party', 'College / Fresher Party'],
        above100Only: false
    }
];

function resolveCategoryBucketKey(eventType) {
    const text = String(eventType || '').toLowerCase().trim();
    if (!text) return 'general';
    for (const bucket of CATEGORY_BUCKETS) {
        if (bucket.key === text) return bucket.key;
        if (bucket.terms.some(t => text.includes(t.toLowerCase()) || t.toLowerCase().includes(text))) {
            return bucket.key;
        }
    }
    if (/wedding|shaadi|sangeet|mehendi|haldi|bridal|engagement/i.test(text)) return 'wedding';
    if (/birthday|kids/i.test(text)) return 'birthday';
    if (/corporate|conference|seminar|launch|offsite|training|annual/i.test(text)) return 'corporate';
    if (/anniversary|family|baby|housewarming|puja|retirement|farewell/i.test(text)) return 'family';
    if (/kitty|social|festival|get-together/i.test(text)) return 'social';
    if (/dj|pool|theme|bachelor|cocktail|new year|fresher/i.test(text)) return 'nightlife';
    return 'general';
}

function checkBucketEventSupport(venue, intake, bucket) {
    let lastReason = `Venue does not support "${bucket.label}"`;
    for (const term of bucket.terms) {
        const res = checkIntakeEventSupport(venue, intake, term);
        if (res.isMatch) return { isMatch: true, reason: null };
        if (res.reason) lastReason = res.reason;
    }
    return { isMatch: false, reason: lastReason };
}

function buildVenueTelemetry(batches, engagements, now = new Date()) {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const thirtyDaysAgo = now.getTime() - (30 * 24 * 60 * 60 * 1000);
    const telemetry = {};

    const ensure = (venueId) => {
        if (!telemetry[venueId]) {
            telemetry[venueId] = {
                monthlyLeads: 0,
                leads30d: 0,
                engagements30d: 0,
                consecutiveSet1Count: 0
            };
        }
        return telemetry[venueId];
    };

    // Track per (city__segment__categoryGroup) Set 1 history across dispatched batches (newest first)
    const groupBatches = {};

    for (const batch of batches) {
        if (batch.isDryRun) continue;
        const createdMs = new Date(batch.createdAt || 0).getTime();
        const sets = Array.isArray(batch.sets) ? batch.sets : [];
        const catGroup = batch.categoryGroup || resolveCategoryBucketKey(batch.inquiry?.eventType);
        const csKey = `${String(batch.city || '').toLowerCase()}__${String(batch.segment || '').toLowerCase()}__${catGroup}`;
        const set1 = sets.find(s => s.setNumber === 1 && s.released);
        if (set1) {
            if (!groupBatches[csKey]) groupBatches[csKey] = [];
            groupBatches[csKey].push(new Set((set1.venues || []).map(v => v.venueId)));
        }
        for (const s of sets) {
            if (!s.released) continue;
            for (const entry of (s.venues || [])) {
                const t = ensure(entry.venueId);
                if (createdMs >= startOfMonth) t.monthlyLeads += 1;
                if (createdMs >= thirtyDaysAgo) t.leads30d += 1;
            }
        }
    }

    for (const eng of engagements) {
        const ts = new Date(eng.timestamp || 0).getTime();
        if (ts >= thirtyDaysAgo && eng.venueId) {
            const t = ensure(eng.venueId);
            t.engagements30d += 1;
        }
    }

    // Compute true consecutive Set-1 streak per venue across recent batches in its (city, segment, category)
    for (const csKey of Object.keys(groupBatches)) {
        const history = groupBatches[csKey]; // newest first
        const seenInFirst = history[0] ? Array.from(history[0]) : [];
        for (const vId of seenInFirst) {
            let streak = 0;
            for (const set1Ids of history) {
                if (set1Ids.has(vId)) streak += 1;
                else break;
            }
            const t = ensure(vId);
            t.consecutiveSet1Count = Math.max(t.consecutiveSet1Count, streak);
        }
    }

    return telemetry;
}

function evaluateAndScoreCandidate(venue, criteria, policy, control, telemetryEntry, options = {}) {
    const {
        skipCategoryCheck = false,
        skipDateCheck = false,
        skipCapacityCheck = false,
        skipBudgetCheck = false,
        skipEventTypeCheck = false,
        cityBaselineMode = false
    } = options;

    const intake = getVenueIntake(venue.$id);
    const segment = getPaidSegment(venue);
    const tier = resolveTier(venue, control);
    const ownerKey = resolveOwnerKey(venue, control);
    const monthlyLeads = telemetryEntry?.monthlyLeads || 0;
    const monthlyCap = Number(control?.customMonthlyCap) > 0
        ? Number(control.customMonthlyCap)
        : (segment === 'below100' ? policy.below100MonthlyCap : policy.above100MonthlyCap);

    // STEP 1: Eligible Pool Checks
    // 1. Paid active subscription & not overdue
    const subEval = checkSubscriptionEligibility(venue, new Date());
    if (!subEval.isEligible) {
        return {
            isEligible: false,
            stage: 'SUBSCRIPTION_INACTIVE',
            reason: subEval.reason,
            venue,
            segment,
            tier,
            ownerKey
        };
    }

    // 2. Verified profile + working phone
    if (!venue.isVerified) {
        return {
            isEligible: false,
            stage: 'PROFILE_UNVERIFIED',
            reason: 'Venue profile is not verified',
            venue,
            segment,
            tier,
            ownerKey
        };
    }
    const phoneOk = hasWorkingPhone(venue, intake, control);
    const emailOk = hasValidEmail(venue);
    if (policy.requirePhoneStrictly && !phoneOk) {
        return {
            isEligible: false,
            stage: 'NO_WORKING_PHONE',
            reason: 'Venue does not have a valid 10-digit working phone number',
            venue,
            segment,
            tier,
            ownerKey
        };
    }
    if (!phoneOk && !emailOk) {
        return {
            isEligible: false,
            stage: 'NO_WORKING_PHONE',
            reason: 'Venue has neither a working 10-digit phone nor a valid contact email',
            venue,
            segment,
            tier,
            ownerKey
        };
    }

    // 3. Not paused, suspended, or complaint-flagged
    if (control?.paused) {
        return {
            isEligible: false,
            stage: 'PAUSED_BY_ADMIN',
            reason: 'Venue lead delivery is paused by Admin',
            venue,
            segment,
            tier,
            ownerKey
        };
    }
    if (control?.complaintFlag) {
        return {
            isEligible: false,
            stage: 'COMPLAINT_FLAGGED',
            reason: control.complaintNote || 'Venue is temporarily excluded due to a complaint flag',
            venue,
            segment,
            tier,
            ownerKey
        };
    }

    // 4. Below-100 vs Above-100 paid category guardrails
    const requestedGuests = parseInt(criteria.guests, 10) || 0;
    const isWedding = isWeddingCategoryLead(criteria.eventType);
    if (!skipCategoryCheck && segment === 'below100') {
        if (isWedding) {
            return {
                isEligible: false,
                stage: 'BELOW100_NO_WEDDING',
                reason: 'Below 100 PAX (Cafe & Restaurant) plan excludes wedding category leads',
                venue,
                segment,
                tier,
                ownerKey
            };
        }
        if (requestedGuests > 100) {
            return {
                isEligible: false,
                stage: 'BELOW100_GUEST_LIMIT',
                reason: `Below 100 PAX plan only accepts up to 100 guests (requested ${requestedGuests})`,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }
    if (criteria.targetSegment && criteria.targetSegment !== segment) {
        return {
            isEligible: false,
            stage: 'SEGMENT_FILTER',
            reason: `Venue belongs to ${segment} paid category (filtering for ${criteria.targetSegment})`,
            venue,
            segment,
            tier,
            ownerKey
        };
    }

    // 5. Event date availability
    if (!skipDateCheck && criteria.eventDate) {
        const dateEval = isDateBlackedOut(intake, criteria.eventDate);
        if (dateEval.blocked) {
            return {
                isEligible: false,
                stage: 'DATE_UNAVAILABLE',
                reason: dateEval.reason,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }

    // 6. Location & locality radius match
    let locEval = { isMatch: true, matchType: 'CITY_BASELINE' };
    if (!cityBaselineMode && (criteria.location || criteria.pincode || (criteria.locations && criteria.locations.length > 0))) {
        locEval = checkLocationMatch(
            venue,
            criteria.pincodes && criteria.pincodes.length > 0 ? criteria.pincodes : criteria.pincode,
            criteria.locations && criteria.locations.length > 0 ? criteria.locations : criteria.location
        );
        if (!locEval.isMatch) {
            return {
                isEligible: false,
                stage: 'LOCATION_OUTSIDE_RADIUS',
                reason: locEval.reason,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    } else if (criteria.city) {
        const vCity = normalizeCityName(venue.city);
        const reqCity = normalizeCityName(criteria.city);
        if (reqCity && vCity !== reqCity) {
            return {
                isEligible: false,
                stage: 'CITY_MISMATCH',
                reason: `Venue city "${venue.city || 'N/A'}" does not match "${criteria.city}"`,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }

    // 7. Capacity fit
    if (!skipCapacityCheck && requestedGuests > 0) {
        const capEval = checkCapacityMatch(venue, requestedGuests);
        if (!capEval.isMatch) {
            return {
                isEligible: false,
                stage: 'CAPACITY_MISMATCH',
                reason: capEval.reason,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }

    // 8. Budget fit (with 10-15% tolerance)
    const customerBudget = parseCustomerBudget(criteria.budget, requestedGuests);
    const estimatedVenueCost = estimateVenueTotalCost(venue, intake, requestedGuests || 100);
    if (!skipBudgetCheck && customerBudget > 0 && estimatedVenueCost > 0) {
        const toleranceRatio = 1 + (Number(policy.budgetTolerancePct || 15) / 100);
        const maxAllowed = customerBudget * toleranceRatio;
        if (estimatedVenueCost > maxAllowed) {
            return {
                isEligible: false,
                stage: 'BUDGET_EXCEEDED',
                reason: `Estimated cost ₹${Math.round(estimatedVenueCost).toLocaleString('en-IN')} exceeds customer budget ₹${Math.round(customerBudget).toLocaleString('en-IN')} + ${policy.budgetTolerancePct}% tolerance`,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }

    // 9. Event type support (exact event type OR category bucket)
    if (!skipEventTypeCheck && (criteria.eventCategoryBucket || criteria.eventType)) {
        const evtEval = criteria.eventCategoryBucket
            ? checkBucketEventSupport(venue, intake, criteria.eventCategoryBucket)
            : checkIntakeEventSupport(venue, intake, criteria.eventType);
        if (!evtEval.isMatch) {
            return {
                isEligible: false,
                stage: 'EVENT_TYPE_UNSUPPORTED',
                reason: evtEval.reason,
                venue,
                segment,
                tier,
                ownerKey
            };
        }
    }

    // 10. Monthly lead cap check (Hard vs Soft)
    const isOverCap = monthlyCap > 0 && monthlyLeads >= monthlyCap;
    if (policy.capMode === 'hard' && isOverCap) {
        return {
            isEligible: false,
            stage: 'MONTHLY_HARD_CAP_REACHED',
            reason: `Monthly lead cap reached (${monthlyLeads}/${monthlyCap} this month, Hard Cap mode)`,
            venue,
            segment,
            tier,
            ownerKey
        };
    }

    // STEP 2: Score out of 100
    const w = policy.weights;

    // A. Distance & Locality score (default max 25)
    let distanceRatio = 0.6;
    if (locEval.matchType === 'PINCODE_EXACT') distanceRatio = 1.0;
    else if (locEval.matchType === 'LANDMARK_MATCH' || locEval.matchType === 'ADDRESS_MATCH') distanceRatio = 0.92;
    else if (locEval.matchType === 'CITY_MATCH') distanceRatio = 0.72;
    else if (cityBaselineMode) distanceRatio = (venue.landmark && venue.pincode) ? 0.9 : 0.75;
    const distanceScore = Number((w.distanceLocality * distanceRatio).toFixed(2));

    // B. Budget fit score (default max 20)
    let budgetRatio = 0.7;
    if (customerBudget > 0 && estimatedVenueCost > 0) {
        if (estimatedVenueCost <= customerBudget) {
            // Closer to budget without wasting too low gets high fit
            const utilization = estimatedVenueCost / customerBudget;
            budgetRatio = utilization >= 0.5 ? 1.0 : 0.85;
        } else {
            // Within 10-15% tolerance band
            budgetRatio = 0.65;
        }
    } else if (estimatedVenueCost > 0) {
        budgetRatio = 0.8;
    }
    const budgetScore = Number((w.budgetFit * budgetRatio).toFixed(2));

    // C. Capacity fit score (default max 15)
    const venueCap = parseInt(venue.capacity, 10) || 100;
    let capacityRatio = 0.75;
    if (requestedGuests > 0) {
        const ratio = requestedGuests / venueCap;
        if (ratio >= 0.65 && ratio <= 1.0) capacityRatio = 1.0;
        else if (ratio >= 0.4) capacityRatio = 0.85;
        else capacityRatio = 0.65;
    } else {
        capacityRatio = segment === 'above100'
            ? (venueCap >= 250 ? 0.95 : 0.8)
            : (venueCap >= 50 ? 0.95 : 0.8);
    }
    const capacityScore = Number((w.capacityFit * capacityRatio).toFixed(2));

    // D. Plan tier score (default max 15)
    const tierRatio = tier === 'Platinum' ? 1.0 : tier === 'Gold' ? 0.78 : 0.58;
    const tierScore = Number((w.planTier * tierRatio).toFixed(2));

    // E. Response history (opens + calls in last 30 days) (default max 15)
    const leads30d = telemetryEntry?.leads30d || 0;
    const eng30d = telemetryEntry?.engagements30d || 0;
    let responseRatio = 0.65; // Neutral onboarding baseline for new partners
    if (leads30d > 0) {
        const avgActionPerLead = Math.min(eng30d / leads30d, 2) / 2; // 2+ actions per lead = 1.0
        responseRatio = Math.max(0.25, Math.min(1.0, 0.35 + avgActionPerLead * 0.65));
    }
    const responseScore = Number((w.responseHistory * responseRatio).toFixed(2));

    // F. Fairness (fewer leads this month) (default max 10)
    let fairnessRatio = Math.max(0.1, 1 - (monthlyLeads / Math.max(monthlyCap, 15)));
    if (policy.capMode === 'soft' && isOverCap) {
        fairnessRatio = 0; // Soft cap drops fairness points to 0
    }
    const fairnessScore = Number((w.fairness * fairnessRatio).toFixed(2));

    const totalScore = Number((
        distanceScore +
        budgetScore +
        capacityScore +
        tierScore +
        responseScore +
        fairnessScore
    ).toFixed(2));

    return {
        isEligible: true,
        venue,
        venueId: venue.$id,
        venueName: venue.venueName || 'Unnamed Venue',
        city: normalizeCityName(venue.city) || 'Unspecified',
        landmark: venue.landmark || '',
        pincode: venue.pincode || '',
        capacity: venueCap,
        segment,
        tier,
        subscriptionPlan: subEval.planName,
        ownerKey,
        monthlyLeads,
        monthlyCap,
        isOverSoftCap: isOverCap,
        consecutiveSet1Count: telemetryEntry?.consecutiveSet1Count || 0,
        rotationDemoted: (telemetryEntry?.consecutiveSet1Count || 0) >= Number(policy.rotationLookbackLeads || 2),
        missingPhone: !phoneOk,
        estimatedCost: estimatedVenueCost,
        score: totalScore,
        scoreBreakdown: {
            distanceLocality: distanceScore,
            budgetFit: budgetScore,
            capacityFit: capacityScore,
            planTier: tierScore,
            responseHistory: responseScore,
            fairness: fairnessScore
        }
    };
}

/**
 * Step 3 & Step 4: Sort pool & build up to 3 balanced Sets of 3.
 * Enforces:
 * - Tie-breaker: fewest monthly leads goes first
 * - Rotation: if in Set 1 for last N consecutive leads (default 2), move down at least 1 set
 * - Same owner: never two venues with same ownerKey in one set
 * - Tier mix: at most `maxTopTierPerSet` (default 2) Platinum venues per set
 * - Max 3 sets, SetSize = 3, no duplicates, immediate release even if Set 1 has 1 or 2
 */
function formBalancedSets(eligibleCandidates, policy, options = {}) {
    const setSize = Math.max(1, Math.min(3, Number(policy.setSize || 3)));
    const releaseMaxSets = Math.max(1, Math.min(3, Number(policy.maxSets || 3)));
    const maxPlatinum = Math.max(1, Number(policy.maxTopTierPerSet || 2));

    const sorted = [...eligibleCandidates].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.monthlyLeads !== b.monthlyLeads) return a.monthlyLeads - b.monthlyLeads;
        return a.venueName.localeCompare(b.venueName);
    });

    const totalPossibleSets = options.includeAllSets
        ? Math.max(releaseMaxSets, Math.ceil(sorted.length / setSize))
        : releaseMaxSets;

    const sets = Array.from({ length: totalPossibleSets }, (_, idx) => ({
        setNumber: idx + 1,
        rankRange: `${idx * setSize + 1}-${(idx + 1) * setSize}`,
        venues: [],
        ownerKeys: new Set(),
        platinumCount: 0
    }));

    const overflow = [];

    for (const candidate of sorted) {
        const minSetIndex = (candidate.rotationDemoted && totalPossibleSets > 1) ? 1 : 0;
        let placed = false;

        for (let sIdx = minSetIndex; sIdx < sets.length; sIdx++) {
            const targetSet = sets[sIdx];
            if (targetSet.venues.length >= setSize) continue;
            if (targetSet.ownerKeys.has(candidate.ownerKey)) continue;
            if (candidate.tier === 'Platinum' && targetSet.platinumCount >= maxPlatinum) continue;

            targetSet.venues.push({
                venueId: candidate.venueId,
                venueName: candidate.venueName,
                city: candidate.city,
                landmark: candidate.landmark,
                pincode: candidate.pincode,
                capacity: candidate.capacity,
                segment: candidate.segment,
                tier: candidate.tier,
                subscriptionPlan: candidate.subscriptionPlan,
                ownerKey: candidate.ownerKey,
                monthlyLeads: candidate.monthlyLeads,
                consecutiveSet1Count: candidate.consecutiveSet1Count,
                rotationDemoted: candidate.rotationDemoted,
                missingPhone: !!candidate.missingPhone,
                score: candidate.score,
                scoreBreakdown: candidate.scoreBreakdown,
                contactNumber: candidate.controlPhone || candidate.venue?.contactNumber || '',
                contactEmail: candidate.venue?.contactEmail || ''
            });
            targetSet.ownerKeys.add(candidate.ownerKey);
            if (candidate.tier === 'Platinum') targetSet.platinumCount += 1;
            placed = true;
            break;
        }

        if (!placed) {
            if (options.includeAllSets) {
                // Append dynamic Set if constraints (same owner / max Platinum) spill past initial set count
                const newIdx = sets.length;
                const newSet = {
                    setNumber: newIdx + 1,
                    rankRange: `${newIdx * setSize + 1}-${(newIdx + 1) * setSize}`,
                    venues: [{
                        venueId: candidate.venueId,
                        venueName: candidate.venueName,
                        city: candidate.city,
                        landmark: candidate.landmark,
                        pincode: candidate.pincode,
                        capacity: candidate.capacity,
                        segment: candidate.segment,
                        tier: candidate.tier,
                        subscriptionPlan: candidate.subscriptionPlan,
                        ownerKey: candidate.ownerKey,
                        monthlyLeads: candidate.monthlyLeads,
                        consecutiveSet1Count: candidate.consecutiveSet1Count,
                        rotationDemoted: candidate.rotationDemoted,
                        score: candidate.score,
                        scoreBreakdown: candidate.scoreBreakdown,
                        contactNumber: candidate.venue?.contactNumber || '',
                        contactEmail: candidate.venue?.contactEmail || ''
                    }],
                    ownerKeys: new Set([candidate.ownerKey]),
                    platinumCount: candidate.tier === 'Platinum' ? 1 : 0
                };
                sets.push(newSet);
            } else {
                overflow.push({
                    venueId: candidate.venueId,
                    venueName: candidate.venueName,
                    score: candidate.score,
                    tier: candidate.tier,
                    ownerKey: candidate.ownerKey,
                    rotationDemoted: candidate.rotationDemoted,
                    reason: 'Sets 1-3 reached size/balance limits or reserve overflow'
                });
            }
        }
    }

    // Drop trailing empty sets beyond set 3 so admin stays tidy
    const cleanedSets = sets.filter((s, idx) => idx < 3 || s.venues.length > 0);

    return {
        rankedPool: sorted,
        sets: cleanedSets.map(s => ({
            setNumber: s.setNumber,
            rankRange: s.rankRange,
            venues: s.venues
        })),
        overflow
    };
}

/**
 * Builds the City × Paid Category (below100 vs above100) Sets of 3 matrix
 * so Admin can inspect & manage every city's separate Below-100 & Above-100 queues.
 */
async function buildCityCategorySetsMatrix(options = {}) {
    const requestedCategory = String(options.eventCategory || 'BY_CATEGORY').trim();
    const requestedCity = options.city ? normalizeCityName(options.city) : '';
    const [allVenues, policy, controls, batches, engagements] = await Promise.all([
        fetchAllVenues(),
        Promise.resolve(getPolicy()),
        Promise.resolve(getAllVenueControls()),
        Promise.resolve(getAllBatches()),
        Promise.resolve(getAllEngagements())
    ]);

    const telemetry = buildVenueTelemetry(batches, engagements);
    const cityMap = {};

    for (const v of allVenues) {
        const city = normalizeCityName(v.city) || 'Unspecified';
        const seg = getPaidSegment(v);
        if (!cityMap[city]) {
            cityMap[city] = { above100: [], below100: [] };
        }
        cityMap[city][seg].push(v);
    }

    const cities = Object.keys(cityMap).sort((a, b) => a.localeCompare(b));
    const allCitiesSummary = cities.map((c) => {
        const list = [...cityMap[c].below100, ...cityMap[c].above100];
        const paidCount = list.filter((v) => checkSubscriptionEligibility(v, new Date()).isEligible).length;
        return {
            city: c,
            totalRegistered: list.length,
            paidCount
        };
    });
    const matrix = [];

    const isCombinedOnly = requestedCategory === 'ALL_COMBINED';
    const selectedBuckets = isCombinedOnly
        ? [null]
        : (requestedCategory === 'BY_CATEGORY'
            ? CATEGORY_BUCKETS
            : CATEGORY_BUCKETS.filter(b => b.key === requestedCategory || b.label.toLowerCase() === requestedCategory.toLowerCase()));

    const bucketsToProcess = selectedBuckets.length > 0 ? selectedBuckets : CATEGORY_BUCKETS;

    const citiesToProcess = requestedCity
        ? cities.filter(c => c.toLowerCase() === requestedCity.toLowerCase())
        : cities;

    for (const city of citiesToProcess) {
        for (const seg of ['below100', 'above100']) {
            const rawVenuesInSeg = cityMap[city][seg];
            if (rawVenuesInSeg.length === 0) continue;

            for (const bucket of bucketsToProcess) {
                if (bucket && bucket.above100Only && seg === 'below100') {
                    continue;
                }

                const eligible = [];
                const excluded = [];

                for (const v of rawVenuesInSeg) {
                    const evalRes = evaluateAndScoreCandidate(
                        v,
                        {
                            city,
                            targetSegment: seg,
                            guests: seg === 'below100' ? 60 : 250,
                            eventType: bucket ? bucket.terms[0] : (seg === 'below100' ? 'Birthday Party' : 'Wedding Events'),
                            eventCategoryBucket: bucket || null
                        },
                        policy,
                        controls[v.$id],
                        telemetry[v.$id],
                        {
                            skipCapacityCheck: true,
                            skipBudgetCheck: true,
                            skipDateCheck: true,
                            skipEventTypeCheck: !bucket,
                            cityBaselineMode: true
                        }
                    );

                    if (evalRes.isEligible) {
                        eligible.push(evalRes);
                    } else {
                        excluded.push({
                            venueId: v.$id,
                            venueName: v.venueName || 'Unnamed',
                            stage: evalRes.stage,
                            reason: evalRes.reason,
                            tier: evalRes.tier,
                            subscriptionPlan: v.subscriptionPlan || 'None'
                        });
                    }
                }

                const paidBlockedAction = excluded.filter(e => e.stage !== 'SUBSCRIPTION_INACTIVE' && e.stage !== 'EVENT_TYPE_UNSUPPORTED');
                const formed = formBalancedSets(eligible, policy, { includeAllSets: true });

                const shouldInclude = requestedCity
                    ? (eligible.length > 0 || paidBlockedAction.length > 0 || (isCombinedOnly && rawVenuesInSeg.length > 0))
                    : (bucket
                        ? (eligible.length > 0 || (requestedCategory !== 'BY_CATEGORY' && paidBlockedAction.length > 0))
                        : (eligible.length > 0 || paidBlockedAction.length > 0));

                if (shouldInclude) {
                    matrix.push({
                        city,
                        category: seg,
                        eventCategoryKey: bucket ? bucket.key : 'all',
                        eventCategoryLabel: bucket ? bucket.label : 'All Party Categories',
                        categoryLabel: seg === 'below100'
                            ? 'Below 100 PAX (Cafes & Restaurants • No Weddings)'
                            : 'Above 100 PAX (Resorts, Hotels & Banquets • All Categories)',
                        totalRegistered: rawVenuesInSeg.length,
                        eligibleCount: eligible.length,
                        excludedCount: excluded.length,
                        sets: formed.sets,
                        overflow: formed.overflow,
                        excluded
                    });
                }
            }
        }
    }

    return {
        policy,
        totalVenuesScanned: allVenues.length,
        allCitiesSummary,
        categoryBuckets: CATEGORY_BUCKETS.map(b => ({ key: b.key, label: b.label, above100Only: b.above100Only })),
        matrix,
        telemetry
    };
}

/**
 * Dry-run simulation of Step 1 -> Step 4 for a hypothetical inquiry without creating leads.
 */
async function simulateInquirySets(criteria) {
    const [allVenues, policy, controls, batches, engagements] = await Promise.all([
        fetchAllVenues(),
        Promise.resolve(getPolicy()),
        Promise.resolve(getAllVenueControls()),
        Promise.resolve(getAllBatches()),
        Promise.resolve(getAllEngagements())
    ]);

    const telemetry = buildVenueTelemetry(batches, engagements);
    const eligible = [];
    const excluded = [];

    for (const v of allVenues) {
        const res = evaluateAndScoreCandidate(v, criteria, policy, controls[v.$id], telemetry[v.$id]);
        if (res.isEligible) eligible.push(res);
        else excluded.push({
            venueId: v.$id,
            venueName: v.venueName || 'Unnamed',
            city: v.city || '',
            segment: res.segment,
            stage: res.stage,
            reason: res.reason
        });
    }

    const formed = formBalancedSets(eligible, policy);
    return {
        criteria,
        totalEvaluated: allVenues.length,
        eligibleCount: eligible.length,
        excludedCount: excluded.length,
        sets: formed.sets,
        overflow: formed.overflow,
        excluded
    };
}

async function deliverSetToAppwrite(batch, setObj, inquiryPayload, allVenuesById, nowIso) {
    const delivered = [];
    const notesBase = `${inquiryPayload.leadSource || 'Auto Match'} | AutoBatch: ${batch.batchId} | Set: ${setObj.setNumber} | Segment: ${batch.segment} | Event Date: ${inquiryPayload.eventDate || 'N/A'} | City: ${inquiryPayload.city || inquiryPayload.location || 'N/A'} | Guests: ${inquiryPayload.guests}${inquiryPayload.budget ? ` | Budget: ${inquiryPayload.budget}` : ''}${inquiryPayload.notes ? ` | ${inquiryPayload.notes}` : ''}`;

    for (const vEntry of setObj.venues) {
        const fullVenue = allVenuesById[vEntry.venueId];
        try {
            const createdLead = await databases.createDocument(
                DATABASE_ID,
                LEADS_COLLECTION_ID,
                ID.unique(),
                {
                    venueId: vEntry.venueId,
                    name: inquiryPayload.name,
                    phone: inquiryPayload.phone,
                    email: inquiryPayload.email || '',
                    eventType: inquiryPayload.eventType,
                    guests: parseInt(inquiryPayload.guests, 10) || 0,
                    eventDate: inquiryPayload.eventDate || '',
                    pincode: vEntry.pincode || inquiryPayload.pincode || '',
                    location: String(inquiryPayload.location || inquiryPayload.city || '').slice(0, 120),
                    leadSource: inquiryPayload.leadSource || 'Website Inquiry',
                    campaignData: inquiryPayload.campaignData ? String(inquiryPayload.campaignData).slice(0, 990) : '',
                    notes: notesBase.slice(0, 990),
                    status: 'New',
                    createdAt: nowIso,
                    inquiryId: batch.inquiryId
                }
            );

            vEntry.appwriteLeadId = createdLead.$id;
            vEntry.deliveryStatus = 'DELIVERED';
            vEntry.deliveredAt = nowIso;
            delivered.push(createdLead);

            // Best-effort audit doc in lead_distributions
            try {
                await databases.createDocument(
                    DATABASE_ID,
                    LEAD_DISTRIBUTIONS_COLLECTION_ID,
                    ID.unique(),
                    {
                        leadId: createdLead.$id,
                        venueId: vEntry.venueId,
                        venueName: String(vEntry.venueName || '').slice(0, 250),
                        partnerId: fullVenue?.userId || '',
                        subscriptionId: fullVenue?.subscriptionId || '',
                        subscriptionPlan: String(vEntry.subscriptionPlan || '').slice(0, 120),
                        distributedAt: nowIso,
                        eligibilityResult: 'ELIGIBLE',
                        deliveryStatus: `DELIVERED_SET_${setObj.setNumber}`,
                        leadStatus: 'New',
                        rejectionReason: `Score: ${vEntry.score}/100 | Batch: ${batch.batchId} | Set ${setObj.setNumber}`,
                        criteriaSnapshot: JSON.stringify({
                            batchId: batch.batchId,
                            setNumber: setObj.setNumber,
                            score: vEntry.score,
                            scoreBreakdown: vEntry.scoreBreakdown,
                            segment: batch.segment
                        }).slice(0, 1990)
                    }
                );
            } catch {
                // Non-blocking audit fallback; primary audit stored in lead-auto-dist-store.json
            }

            if (fullVenue?.expoPushToken) {
                sendPushNotification(
                    fullVenue.expoPushToken,
                    `New Priority Lead (Set ${setObj.setNumber})`,
                    `${inquiryPayload.name} is looking for a ${inquiryPayload.eventType} venue for ${inquiryPayload.guests} guests.`,
                    { leadId: createdLead.$id, batchId: batch.batchId }
                ).catch(() => {});
            }

            if (vEntry.contactEmail || fullVenue?.contactEmail) {
                sendLeadNotificationEmail(vEntry.contactEmail || fullVenue.contactEmail, {
                    name: inquiryPayload.name,
                    number: inquiryPayload.phone,
                    phone: inquiryPayload.phone,
                    email: inquiryPayload.email || '',
                    eventType: inquiryPayload.eventType,
                    guestCapacity: inquiryPayload.guests,
                    guests: inquiryPayload.guests,
                    pincode: inquiryPayload.pincode || inquiryPayload.location,
                    location: inquiryPayload.location || inquiryPayload.city,
                    eventDate: inquiryPayload.eventDate,
                    eventDetails: `Matched via Auto Set ${setObj.setNumber} (Score ${vEntry.score}/100) for ${vEntry.venueName}`
                }).catch(() => {});
            }
        } catch (err) {
            console.error(`[AutoLeadEngine] Failed to deliver Set ${setObj.setNumber} to ${vEntry.venueName}:`, err.message);
            vEntry.deliveryStatus = 'FAILED';
            vEntry.deliveryError = err.message;
        }
    }

    setObj.released = true;
    setObj.releasedAt = nowIso;
    return delivered;
}

/**
 * Step 1 -> Step 6 Execution for an incoming Inquiry:
 * Forms Set 1, Set 2, Set 3; releases Set 1 immediately; stages Sets 2 & 3 for +24h conditional release.
 */
async function dispatchAutoLeadBatch(inquiryData) {
    const [allVenues, policy, controls, batches, engagements] = await Promise.all([
        fetchAllVenues(),
        Promise.resolve(getPolicy()),
        Promise.resolve(getAllVenueControls()),
        Promise.resolve(getAllBatches()),
        Promise.resolve(getAllEngagements())
    ]);

    const now = new Date();
    const nowIso = now.toISOString();
    const requestedGuests = parseInt(inquiryData.guests, 10) || 0;
    const isWedding = isWeddingCategoryLead(inquiryData.eventType);
    const inquirySegment = (isWedding || requestedGuests > 100) ? 'above100' : 'below100';

    const criteria = {
        eventType: inquiryData.eventType || 'Event',
        guests: requestedGuests,
        eventDate: inquiryData.eventDate || '',
        budget: inquiryData.budget || '',
        city: inquiryData.city || '',
        location: inquiryData.location || inquiryData.city || '',
        locations: Array.isArray(inquiryData.locations) ? inquiryData.locations : (inquiryData.location ? [inquiryData.location] : []),
        pincode: inquiryData.pincode || '',
        pincodes: Array.isArray(inquiryData.pincodes) ? inquiryData.pincodes : (inquiryData.pincode ? [inquiryData.pincode] : [])
    };

    const telemetry = buildVenueTelemetry(batches, engagements, now);
    const allVenuesById = {};
    const eligible = [];
    const excluded = [];

    for (const v of allVenues) {
        allVenuesById[v.$id] = v;
        const res = evaluateAndScoreCandidate(v, criteria, policy, controls[v.$id], telemetry[v.$id]);
        if (res.isEligible) {
            eligible.push(res);
        } else {
            excluded.push({
                venueId: v.$id,
                venueName: v.venueName || 'Unnamed',
                city: v.city || '',
                segment: res.segment,
                stage: res.stage,
                reason: res.reason
            });
        }
    }

    const batchId = `BATCH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const inquiryId = inquiryData.inquiryId || `INQ-${Date.now().toString(36).toUpperCase()}`;
    const resolvedCity = normalizeCityName(inquiryData.city || (eligible[0]?.city) || criteria.location);
    const categoryGroup = resolveCategoryBucketKey(criteria.eventType);

    let sets;
    let totalPoolSets = 0;
    let overflowList = [];

    if (policy.distributionRotationMode === 'round_robin_sets') {
        const allFormed = formBalancedSets(eligible, policy, { includeAllSets: true });
        const nonEmptySets = allFormed.sets.filter(s => s.venues.length > 0);
        totalPoolSets = nonEmptySets.length;
        if (nonEmptySets.length > 3) {
            const startCursor = getCityCursor(resolvedCity, inquirySegment, categoryGroup) % nonEmptySets.length;
            const picked = [];
            for (let k = 0; k < 3; k++) {
                const src = nonEmptySets[(startCursor + k) % nonEmptySets.length];
                picked.push({
                    setNumber: k + 1,
                    rankRange: src.rankRange,
                    released: false,
                    releasedAt: null,
                    venues: src.venues
                });
            }
            sets = picked;
            advanceCityCursor(resolvedCity, inquirySegment, categoryGroup, 1, nonEmptySets.length);
        } else {
            sets = allFormed.sets.slice(0, 3).map((s, idx) => ({
                setNumber: idx + 1,
                rankRange: s.rankRange,
                released: false,
                releasedAt: null,
                venues: s.venues
            }));
        }
    } else {
        const formed = formBalancedSets(eligible, policy);
        totalPoolSets = formed.sets.length;
        overflowList = formed.overflow;
        sets = formed.sets.map(s => ({
            setNumber: s.setNumber,
            rankRange: s.rankRange,
            released: false,
            releasedAt: null,
            venues: s.venues
        }));
    }

    const batch = {
        batchId,
        inquiryId,
        createdAt: nowIso,
        segment: inquirySegment,
        categoryGroup,
        city: resolvedCity,
        inquiry: {
            name: inquiryData.name,
            phone: inquiryData.phone,
            email: inquiryData.email || '',
            eventType: criteria.eventType,
            guests: requestedGuests,
            eventDate: criteria.eventDate,
            budget: criteria.budget,
            location: criteria.location,
            pincode: criteria.pincode,
            notes: inquiryData.notes || '',
            leadSource: inquiryData.leadSource || 'Website Inquiry'
        },
        policySnapshot: {
            engagementTarget: policy.engagementTarget,
            releaseDelayHours: policy.releaseDelayHours,
            keepPreviousSetAccess: policy.keepPreviousSetAccess,
            countedActions: policy.countedActions,
            capMode: policy.capMode
        },
        totalEvaluated: allVenues.length,
        eligibleCount: eligible.length,
        excludedCount: excluded.length,
        excluded: excluded.slice(0, 80),
        overflow: overflowList,
        totalPoolSets,
        sets,
        currentReleasedSet: 0,
        engagementCount: 0,
        engagements: [],
        status: 'UNMATCHED',
        closedAt: null,
        closeReason: null,
        auditLog: [
            {
                at: nowIso,
                action: 'BATCH_CREATED',
                detail: `Evaluated ${allVenues.length} venues -> ${eligible.length} eligible, ${excluded.length} excluded`
            }
        ]
    };

    if (eligible.length === 0 || sets[0].venues.length === 0) {
        // Save unmatched lead doc for Admin review
        try {
            const unmatched = await databases.createDocument(
                DATABASE_ID,
                LEADS_COLLECTION_ID,
                ID.unique(),
                {
                    venueId: 'UNMATCHED',
                    name: inquiryData.name,
                    phone: inquiryData.phone,
                    email: inquiryData.email || '',
                    eventType: criteria.eventType,
                    guests: requestedGuests,
                    eventDate: criteria.eventDate,
                    pincode: String(criteria.pincode || '').slice(0, 20),
                    location: String(criteria.location || '').slice(0, 120),
                    leadSource: criteria.leadSource || 'Website Inquiry',
                    notes: `UNMATCHED | Batch: ${batchId} | Evaluated: ${allVenues.length} venues | ${inquiryData.notes || ''}`.slice(0, 990),
                    status: 'Pending Distribution',
                    createdAt: nowIso,
                    inquiryId
                }
            );
            batch.unmatchedLeadDocId = unmatched.$id;
        } catch (err) {
            console.warn('[AutoLeadEngine] Unmatched doc warning:', err.message);
        }

        batch.auditLog.push({
            at: nowIso,
            action: 'MARKED_UNMATCHED',
            detail: 'No eligible paid venues matched all Step 1 criteria.'
        });
        saveBatch(batch);

        return {
            status: 'unmatched',
            batchId,
            inquiryId,
            matchCount: 0,
            eligibleVenues: [],
            totalEvaluated: allVenues.length,
            excludedCount: excluded.length,
            batch,
            message: 'Inquiry recorded. No eligible paid partner venues matched all criteria.'
        };
    }

    // Release Set 1 immediately!
    const set1Delivered = await deliverSetToAppwrite(batch, sets[0], inquiryData, allVenuesById, nowIso);
    batch.currentReleasedSet = 1;
    batch.lastSetReleasedAt = nowIso;
    batch.status = 'ACTIVE_SET_1';
    batch.auditLog.push({
        at: nowIso,
        action: 'SET_1_RELEASED',
        detail: `Released Set 1 immediately to ${sets[0].venues.map(v => `${v.venueName} (${v.score})`).join(', ')}`
    });

    saveBatch(batch);

    return {
        status: 'success',
        batchId,
        inquiryId,
        matchCount: set1Delivered.length,
        eligibleVenues: sets[0].venues.map(v => ({
            venueId: v.venueId,
            venueName: v.venueName,
            city: v.city,
            capacity: v.capacity,
            subscriptionPlan: v.subscriptionPlan,
            score: v.score,
            setNumber: 1
        })),
        totalEvaluated: allVenues.length,
        excludedCount: excluded.length,
        batch,
        message: `Set 1 released immediately to ${set1Delivered.length} matched paid venue(s).`
    };
}

async function releaseNextSet(batchId, triggerSource = 'AUTO_24H') {
    const batch = getBatchById(batchId);
    if (!batch) throw new Error('Batch not found');

    if (batch.status.startsWith('CLOSED') || batch.status === 'COMPLETED_ALL_SETS' || batch.status === 'UNMATCHED') {
        return { released: false, reason: `Batch is already ${batch.status}`, batch };
    }

    const target = batch.policySnapshot?.engagementTarget || 5;
    if (batch.engagementCount >= target) {
        return { released: false, reason: `Engagement target (${target}) already met`, batch };
    }

    const nextSetNum = (batch.currentReleasedSet || 1) + 1;
    const nextSet = (batch.sets || []).find(s => s.setNumber === nextSetNum);

    if (!nextSet || !Array.isArray(nextSet.venues) || nextSet.venues.length === 0) {
        batch.status = 'COMPLETED_ALL_SETS';
        batch.closedAt = new Date().toISOString();
        batch.closeReason = 'NO_MORE_SETS_AVAILABLE';
        batch.auditLog.push({
            at: batch.closedAt,
            action: 'NO_NEXT_SET',
            detail: `No venues queued in Set ${nextSetNum}; marked COMPLETED_ALL_SETS.`
        });
        saveBatch(batch);
        return { released: false, reason: `No venues queued in Set ${nextSetNum}`, batch };
    }

    const nowIso = new Date().toISOString();
    const policy = getPolicy();

    // Optionally revoke previous set access if configured in Policy
    if (batch.policySnapshot?.keepPreviousSetAccess === false || policy.keepPreviousSetAccess === false) {
        for (const prevSet of batch.sets) {
            if (prevSet.setNumber < nextSetNum && prevSet.released) {
                for (const pv of prevSet.venues) {
                    pv.accessRevoked = true;
                    if (pv.appwriteLeadId) {
                        databases.updateDocument(DATABASE_ID, LEADS_COLLECTION_ID, pv.appwriteLeadId, {
                            status: 'Expired (Escalated)'
                        }).catch(() => {});
                    }
                }
            }
        }
    }

    const allVenuesById = {};
    for (const vEntry of nextSet.venues) {
        try {
            allVenuesById[vEntry.venueId] = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, vEntry.venueId);
        } catch {
            allVenuesById[vEntry.venueId] = null;
        }
    }

    const delivered = await deliverSetToAppwrite(batch, nextSet, batch.inquiry, allVenuesById, nowIso);
    batch.currentReleasedSet = nextSetNum;
    batch.lastSetReleasedAt = nowIso;
    batch.status = nextSetNum === 2 ? 'ACTIVE_SET_2' : 'ACTIVE_SET_3';
    batch.auditLog.push({
        at: nowIso,
        action: `SET_${nextSetNum}_RELEASED`,
        detail: `[${triggerSource}] Released Set ${nextSetNum} to ${nextSet.venues.map(v => `${v.venueName} (${v.score})`).join(', ')}`
    });

    saveBatch(batch);
    return { released: true, setNumber: nextSetNum, deliveredCount: delivered.length, batch };
}

async function closeBatchManually(batchId, reason = 'CLOSED_BOOKED', note = '') {
    const batch = getBatchById(batchId);
    if (!batch) throw new Error('Batch not found');

    const nowIso = new Date().toISOString();
    batch.status = reason === 'CLOSED_UNREACHABLE' ? 'CLOSED_UNREACHABLE' : 'CLOSED_BOOKED';
    batch.closedAt = nowIso;
    batch.closeReason = reason;
    batch.auditLog.push({
        at: nowIso,
        action: batch.status,
        detail: note || `Customer marked batch as ${batch.status}; future set releases cancelled.`
    });
    saveBatch(batch);
    return batch;
}

/**
 * Step 5 Engagement Tracker:
 * Tracks 'open', 'call', 'whatsapp' from Vendor Portal; deduplicates identical
 * (batchId, venueId, actionType) repeats so one partner cannot spam 5 opens to close a lead.
 * Closes batch immediately upon reaching target (default 5).
 */
async function recordLeadEngagement({ appwriteLeadId, batchId, venueId, actionType }) {
    const normalizedAction = String(actionType || '').toLowerCase().trim();
    if (!['open', 'call', 'whatsapp'].includes(normalizedAction)) {
        return { counted: false, reason: 'Unsupported action type' };
    }

    const policy = getPolicy();
    if (!policy.countedActions.includes(normalizedAction)) {
        return { counted: false, reason: `Action "${normalizedAction}" disabled in policy` };
    }

    const batches = getAllBatches();
    let targetBatch = null;
    let matchedSet = null;
    let matchedVenue = null;

    for (const b of batches) {
        if (batchId && b.batchId !== batchId) continue;
        for (const s of (b.sets || [])) {
            for (const v of (s.venues || [])) {
                const idHit = appwriteLeadId && v.appwriteLeadId === appwriteLeadId;
                const venueHit = batchId && venueId && v.venueId === venueId;
                if (idHit || venueHit) {
                    targetBatch = b;
                    matchedSet = s;
                    matchedVenue = v;
                    break;
                }
            }
            if (targetBatch) break;
        }
        if (targetBatch) break;
    }

    if (!targetBatch) {
        return { counted: false, reason: 'Lead does not belong to an active auto-distributed batch' };
    }

    const nowIso = new Date().toISOString();

    if (targetBatch.status.startsWith('CLOSED')) {
        return {
            counted: false,
            reason: `Batch already closed (${targetBatch.status})`,
            batchId: targetBatch.batchId,
            engagementCount: targetBatch.engagementCount,
            status: targetBatch.status
        };
    }

    // Deduplicate same venue + same actionType on this batch
    const alreadyLogged = (targetBatch.engagements || []).some(
        e => e.venueId === matchedVenue.venueId && e.actionType === normalizedAction
    );

    if (alreadyLogged) {
        return {
            counted: false,
            duplicate: true,
            batchId: targetBatch.batchId,
            engagementCount: targetBatch.engagementCount,
            target: targetBatch.policySnapshot?.engagementTarget || policy.engagementTarget,
            status: targetBatch.status
        };
    }

    const engRecord = {
        id: `ENG-${Date.now().toString(36).toUpperCase()}`,
        batchId: targetBatch.batchId,
        appwriteLeadId: appwriteLeadId || matchedVenue.appwriteLeadId || '',
        venueId: matchedVenue.venueId,
        venueName: matchedVenue.venueName,
        setNumber: matchedSet.setNumber,
        actionType: normalizedAction,
        timestamp: nowIso
    };

    targetBatch.engagements.push(engRecord);
    targetBatch.engagementCount = targetBatch.engagements.length;
    targetBatch.auditLog.push({
        at: nowIso,
        action: `ENGAGEMENT_${normalizedAction.toUpperCase()}`,
        detail: `${matchedVenue.venueName} (Set ${matchedSet.setNumber}) performed "${normalizedAction}" -> ${targetBatch.engagementCount}/${targetBatch.policySnapshot?.engagementTarget || policy.engagementTarget}`
    });

    appendEngagementRecord(engRecord);

    const target = targetBatch.policySnapshot?.engagementTarget || policy.engagementTarget || 5;
    if (targetBatch.engagementCount >= target) {
        targetBatch.status = 'CLOSED_TARGET_REACHED';
        targetBatch.closedAt = nowIso;
        targetBatch.closeReason = 'ENGAGEMENT_TARGET_REACHED';
        targetBatch.auditLog.push({
            at: nowIso,
            action: 'AUTO_CLOSED_TARGET_REACHED',
            detail: `Reached ${targetBatch.engagementCount}/${target} engagements. Queued sets will NOT be released.`
        });
    }

    saveBatch(targetBatch);

    return {
        counted: true,
        batchId: targetBatch.batchId,
        engagementCount: targetBatch.engagementCount,
        target,
        status: targetBatch.status
    };
}

/**
 * 24-Hour Cron Escalation Sweep:
 * Releases Set 2 after 24h on Set 1 (<5 engagements), Set 3 after another 24h (<5 engagements).
 */
async function processDueBatchReleases() {
    const batches = getAllBatches();
    const policy = getPolicy();
    const nowMs = Date.now();
    const summary = { checked: 0, releasedSet2: 0, releasedSet3: 0, completed: 0 };

    for (const batch of batches) {
        if (batch.status !== 'ACTIVE_SET_1' && batch.status !== 'ACTIVE_SET_2') continue;
        summary.checked += 1;

        const target = batch.policySnapshot?.engagementTarget || policy.engagementTarget || 5;
        if (batch.engagementCount >= target) {
            batch.status = 'CLOSED_TARGET_REACHED';
            batch.closedAt = new Date(nowMs).toISOString();
            batch.closeReason = 'ENGAGEMENT_TARGET_REACHED';
            saveBatch(batch);
            continue;
        }

        const delayHrs = Number(batch.policySnapshot?.releaseDelayHours || policy.releaseDelayHours || 24);
        const lastReleasedMs = new Date(batch.lastSetReleasedAt || batch.createdAt).getTime();
        if (isNaN(lastReleasedMs)) continue;

        if ((nowMs - lastReleasedMs) >= delayHrs * 60 * 60 * 1000) {
            const res = await releaseNextSet(batch.batchId, `AUTO_${delayHrs}H_WINDOW`);
            if (res.released) {
                if (res.setNumber === 2) summary.releasedSet2 += 1;
                if (res.setNumber === 3) summary.releasedSet3 += 1;
            } else if (res.batch?.status === 'COMPLETED_ALL_SETS') {
                summary.completed += 1;
            }
        }
    }

    return summary;
}

module.exports = {
    evaluateAndScoreCandidate,
    formBalancedSets,
    buildCityCategorySetsMatrix,
    simulateInquirySets,
    dispatchAutoLeadBatch,
    releaseNextSet,
    closeBatchManually,
    recordLeadEngagement,
    processDueBatchReleases,
    getPaidSegment,
    normalizeCityName,
    CATEGORY_BUCKETS,
    resolveCategoryBucketKey
};
