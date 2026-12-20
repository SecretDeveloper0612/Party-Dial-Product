const { databases, users, DATABASE_ID, VENUES_COLLECTION_ID, LEADS_COLLECTION_ID, REVIEWS_COLLECTION_ID } = require('../config/appwrite');
const { ID, Query, Permission, Role } = require('node-appwrite');
const { sendPushNotification } = require('../utils/notifications');
const { sendProfileStatusEmail, sendLeadNotificationEmail, sendPartnerVenueCredentialsEmail } = require('../utils/emailService');
const { isVenueEligible, getBucketLabel, getLeadBucketMax } = require('../utils/paxMatcher');
const { getVenueIntake, getAllVenueIntakes, upsertVenueIntake, sanitizePublicIntake, normalizeBlockedDates, getVenueBlockedDates, setVenueBlockedDates } = require('../utils/venueIntakeStore');

function parseVenuePackagesObject(rawPackages) {
    const base = { packages: [], halls: [], videos: [], blockedDates: [] };
    if (!rawPackages) return base;
    try {
        const parsed = typeof rawPackages === 'string' ? JSON.parse(rawPackages) : rawPackages;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return { ...base, ...parsed };
        }
        if (Array.isArray(parsed)) {
            return { ...base, packages: parsed };
        }
    } catch {}
    return base;
}

function extractBlockedDatesForVenue(venueDoc, intake) {
    const pkg = parseVenuePackagesObject(venueDoc?.packages);
    if (venueDoc?.packages) {
        try {
            const parsed = typeof venueDoc.packages === 'string' ? JSON.parse(venueDoc.packages) : venueDoc.packages;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Array.isArray(parsed.blockedDates)) {
                return normalizeBlockedDates(parsed.blockedDates);
            }
        } catch {}
    }
    return normalizeBlockedDates(intake?.blockedDates || pkg.blockedDates);
}

function attachBlockedDatesToVenue(venueDoc, intake) {
    const details = extractBlockedDatesForVenue(venueDoc, intake);
    return {
        ...venueDoc,
        blockedDates: details.map((d) => d.date),
        blockedDateDetails: details,
    };
}

const venuesListCache = new Map();
const venueByIdCache = new Map();
const venueReviewsCache = new Map();
const VENUES_CACHE_TTL_MS = 60 * 1000;
function invalidateVenuesCache() {
    venuesListCache.clear();
    venueByIdCache.clear();
}

// Get all venues
exports.getAllVenues = async (req, res) => {
    try {
        const { verified, city, date } = req.query;
        const filterDate = typeof date === 'string' ? date.trim().slice(0, 10) : '';
        const cacheKey = `${verified || ''}|${city || ''}`;
        const cached = venuesListCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            const list = filterDate && /^\d{4}-\d{2}-\d{2}$/.test(filterDate)
                ? cached.data.filter((d) => !(Array.isArray(d.blockedDates) && d.blockedDates.includes(filterDate)))
                : cached.data;
            return res.status(200).json({
                status: 'success',
                results: list.length,
                data: list
            });
        }

        const queries = [
            Query.orderDesc('$createdAt'),
            Query.limit(5000) // Increase limit to get all venues
        ];

        if (verified === 'true') {
            queries.push(Query.equal('isVerified', true));
            queries.push(Query.equal('status', 'active'));
        }

        if (city) {
            queries.push(Query.equal('city', city));
        }

        const venues = await databases.listDocuments(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            queries
        );

        const allIntakes = getAllVenueIntakes();
        let docs = venues.documents.map((d) => attachBlockedDatesToVenue(d, allIntakes[d.$id]));
        venuesListCache.set(cacheKey, { data: docs, expiresAt: Date.now() + VENUES_CACHE_TTL_MS });

        const responseDocs = filterDate && /^\d{4}-\d{2}-\d{2}$/.test(filterDate)
            ? docs.filter((d) => !(Array.isArray(d.blockedDates) && d.blockedDates.includes(filterDate)))
            : docs;

        // Return all documents — ranking/filtering is handled on the client.
        // The client splits venues into premium (paid+complete) and others (free, always shown at bottom).

        return res.status(200).json({
            status: 'success',
            results: responseDocs.length,
            data: responseDocs
        });
    } catch (error) {
        console.error('Error fetching venues:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while fetching venues'
        });
    }
};

// Approve a venue listing (set isVerified: true, status: 'active')
exports.approveVenue = async (req, res) => {
    try {
        const { id } = req.params;
        // Fetch current doc to check for missing required fields (like capacity)
        const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
        
        const updatePayload = { isVerified: true, status: 'active' };
        // If capacity is missing (required in new schema), add a default
        if (currentDoc.capacity === undefined || currentDoc.capacity === null || currentDoc.capacity < 1) {
            updatePayload.capacity = 1;
        }

        const updated = await databases.updateDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            id,
            updatePayload
        );
        invalidateVenuesCache();

        // Send Approval Email (Non-blocking but logged)
        if (updated.contactEmail) {
            sendProfileStatusEmail(updated.contactEmail, updated.ownerName || updated.venueName, true)
                .then(() => console.log(`Approval email triggered for ${updated.contactEmail}`))
                .catch(err => console.error(`Failed to send approval email to ${updated.contactEmail}:`, err.message));
        }

        return res.status(200).json({
            status: 'success',
            message: 'Venue approved and activated successfully',
            data: updated
        });
    } catch (error) {
        console.error('Error approving venue:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error approving venue'
        });
    }
};

// Reject a venue listing (set isVerified: true, status: 'rejected')
exports.rejectVenue = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        // Fetch current doc to check for missing required fields (like capacity)
        const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
        
        const updatePayload = { isVerified: false, status: 'rejected' };
        // If capacity is missing (required in new schema), add a default
        if (currentDoc.capacity === undefined || currentDoc.capacity === null || currentDoc.capacity < 1) {
            updatePayload.capacity = 1;
        }

        const updated = await databases.updateDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            id,
            updatePayload
        );
        invalidateVenuesCache();

        // Send Rejection Email (Non-blocking but logged)
        if (updated.contactEmail) {
            sendProfileStatusEmail(updated.contactEmail, updated.ownerName || updated.venueName, false, reason || 'Profile does not meet our guidelines.')
                .then(() => console.log(`Rejection email triggered for ${updated.contactEmail}`))
                .catch(err => console.error(`Failed to send rejection email to ${updated.contactEmail}:`, err.message));
        }

        return res.status(200).json({
            status: 'success',
            message: 'Venue listing rejected',
            data: updated,
            reason: reason || ''
        });
    } catch (error) {
        console.error('Error rejecting venue:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error rejecting venue'
        });
    }
};

// Update a venue
exports.updateVenue = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Fields that actually exist in the Appwrite venues collection
        const allowedFields = [
            'venueName',
            'ownerName',
            'description',
            'landmark',
            'city',
            'state',
            'pincode',
            'amenities',
            'eventTypes',
            'photos',
            'contactNumber',
            'contactEmail',
            'capacity',
            'venueType',
            'billingDetails',
            'onboardingComplete',
            'perPlateVeg',
            'perPlateNonVeg',
            'foodTypes',
            'packages'
        ];

        // These fields are stored as JSON strings in Appwrite (string attribute type)
        const stringArrayFields = ['amenities', 'eventTypes', 'photos', 'foodTypes'];

        const payload = {};
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined) {
                if (field === 'capacity' || field === 'rooms') {
                    // capacity and rooms must be an integer
                    payload[field] = parseInt(updateData[field]) || 0;
                } else if (field === 'packages') {
                    payload.packages = typeof updateData.packages === 'string'
                        ? updateData.packages
                        : JSON.stringify(updateData.packages);
                } else if (stringArrayFields.includes(field)) {
                    // Appwrite stores these as string attributes containing JSON arrays
                    const val = updateData[field];
                    if (Array.isArray(val)) {
                        payload[field] = JSON.stringify(val);
                    } else if (typeof val === 'string') {
                        // Already a string (e.g. already stringified) — pass through
                        payload[field] = val;
                    } else {
                        payload[field] = JSON.stringify([]);
                    }
                } else {
                    payload[field] = updateData[field];
                }
            }
        });

        // Map address fallback to landmark & persist address/gstNumber inside billingDetails safely
        if (updateData.address !== undefined && !payload.landmark && String(updateData.address || '').trim()) {
            payload.landmark = String(updateData.address).trim();
        }
        if ((updateData.address !== undefined || updateData.gstNumber !== undefined) && updateData.billingDetails === undefined) {
            let existingBilling = {};
            try {
                const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
                if (currentDoc?.billingDetails) {
                    existingBilling = typeof currentDoc.billingDetails === 'string'
                        ? JSON.parse(currentDoc.billingDetails)
                        : currentDoc.billingDetails;
                }
            } catch {}
            payload.billingDetails = JSON.stringify({
                ...existingBilling,
                ...(updateData.address !== undefined ? { address: updateData.address } : {}),
                ...(updateData.gstNumber !== undefined ? { gstNumber: updateData.gstNumber } : {})
            });
        }

        // If caller passes `videos` array directly without raw `packages`, preserve existing packages fields & merge videos
        if (Array.isArray(updateData.videos) && updateData.packages === undefined) {
            const cleanVideos = updateData.videos
                .map((v) => String(v || '').trim())
                .filter(Boolean);
            let existingPkg = { packages: [], halls: [] };
            try {
                const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
                if (currentDoc?.packages) {
                    const parsed = JSON.parse(currentDoc.packages);
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                        existingPkg = { ...existingPkg, ...parsed };
                    } else if (Array.isArray(parsed)) {
                        existingPkg.packages = parsed;
                    }
                }
            } catch (pkgErr) {
                console.warn('Could not read existing packages while merging videos:', pkgErr.message);
            }
            payload.packages = JSON.stringify({
                ...existingPkg,
                videos: cleanVideos
            });
        }

        if (Array.isArray(updateData.blockedDates)) {
            const normalizedDates = normalizeBlockedDates(updateData.blockedDates);
            let existingPkg = parseVenuePackagesObject(payload.packages);
            if (!payload.packages) {
                try {
                    const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
                    existingPkg = parseVenuePackagesObject(currentDoc?.packages);
                } catch {}
            }
            payload.packages = JSON.stringify({
                ...existingPkg,
                blockedDates: normalizedDates
            });
            setVenueBlockedDates(id, normalizedDates);
        }

        if (updateData.vendorId) {
            payload.userId = updateData.vendorId;
        }

        // If email and password are provided (e.g. from Admin edit/claim), create or sync vendor Auth account
        let authUserId = null;
        const email = (updateData.contactEmail || payload.contactEmail)?.trim();
        const password = updateData.password;
        if (email && password) {
            try {
                const existingUsers = await users.list([Query.equal('email', email)]);
                if (existingUsers.total > 0) {
                    const existingUser = existingUsers.users[0];
                    authUserId = existingUser.$id;
                    const currentLabels = existingUser.labels || [];
                    if (!currentLabels.includes('vendor')) {
                        await users.updateLabels(authUserId, [...currentLabels, 'vendor']);
                    }
                    // Update password if requested
                    await users.updatePassword(authUserId, password);
                } else {
                    const vendorName = updateData.ownerName || updateData.venueName || 'Vendor Partner';
                    const newUser = await users.create(ID.unique(), email, undefined, password, vendorName);
                    authUserId = newUser.$id;
                    try {
                        await users.updateLabels(authUserId, ['vendor']);
                    } catch (labelErr) {
                        console.warn('Failed to assign vendor label:', labelErr.message);
                    }
                }
                payload.userId = authUserId;
            } catch (authErr) {
                console.error('Error creating/updating Appwrite Auth user in updateVenue:', authErr);
                return res.status(400).json({
                    status: 'error',
                    message: `Failed to set vendor auth account: ${authErr.message}`
                });
            }
        }

        const permissions = authUserId ? [
            Permission.read(Role.user(authUserId)),
            Permission.update(Role.user(authUserId)),
            Permission.delete(Role.user(authUserId)),
            Permission.read(Role.any())
        ] : undefined;

        const updated = await databases.updateDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            id,
            payload,
            permissions
        );
        invalidateVenuesCache();

        return res.status(200).json({
            status: 'success',
            message: 'Venue profile updated successfully',
            data: updated,
            authUserId
        });
    } catch (error) {
        console.error('Error updating venue:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error updating venue'
        });
    }
};


// Get single venue
exports.getVenueById = async (req, res) => {
    try {
        const venueId = req.params.id;
        const cachedVenue = venueByIdCache.get(venueId);
        let venue = cachedVenue && cachedVenue.expiresAt > Date.now() ? cachedVenue.data : null;

        if (!venue) {
            for (const entry of venuesListCache.values()) {
                if (entry.expiresAt > Date.now() && Array.isArray(entry.data)) {
                    const found = entry.data.find((d) => d.$id === venueId);
                    if (found) {
                        venue = found;
                        venueByIdCache.set(venueId, { data: venue, expiresAt: Date.now() + VENUES_CACHE_TTL_MS });
                        break;
                    }
                }
            }
        }

        if (!venue) {
            venue = await databases.getDocument(
                DATABASE_ID,
                VENUES_COLLECTION_ID,
                venueId
            );
            venueByIdCache.set(venueId, { data: venue, expiresAt: Date.now() + VENUES_CACHE_TTL_MS });
        }

        const intake = getVenueIntake(venue.$id);
        const enriched = attachBlockedDatesToVenue(venue, intake);

        return res.status(200).json({
            status: 'success',
            data: {
                ...enriched,
                publicIntake: sanitizePublicIntake(intake),
            }
        });
    } catch (error) {
        console.error('Error fetching venue:', error);
        return res.status(error.code || 500).json({
            status: 'error',
            message: error.message || 'Error occurred while fetching venue'
        });
    }
};

// Submit a new lead (Distributed by Pincode)
exports.submitLead = async (req, res) => {
    try {
        const { venueId, pincode: rawPincode, name, phone, email, eventType, guests, notes, eventDate } = req.body;

        if (!name || !phone || !eventType || (guests === undefined || guests === null || guests === '')) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide required fields: name, phone, eventType, guests'
            });
        }

        // Rate limiting: Only one inquiry per 24 hours per phone number
        try {
            const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
            const existingLeads = await databases.listDocuments(
                DATABASE_ID,
                LEADS_COLLECTION_ID,
                [
                    Query.equal('phone', phone),
                    Query.greaterThan('$createdAt', twentyFourHoursAgo),
                    Query.limit(1)
                ]
            );

            if (existingLeads.total > 0) {
                return res.status(429).json({
                    status: 'error',
                    message: 'You have already submitted an inquiry. Please wait 24 hours before sending another inquiry.'
                });
            }
        } catch (rateLimitErr) {
            console.error('Rate limit check failed:', rateLimitErr);
            // Continue if check fails (don't block user due to internal error)
        }

        // Parse guests: Handle "0-50", "50-100", "5000+"
        const guestCapStr = String(guests || "0");
        let safeGuests = 0;
        if (guestCapStr.includes('-')) {
            safeGuests = parseInt(guestCapStr.split('-').pop()) || 0;
        } else if (guestCapStr.includes('+')) {
            safeGuests = parseInt(guestCapStr.replace('+', '')) || 5000;
        } else {
            safeGuests = parseInt(guestCapStr) || 0;
        }

        // Clean up pincode: Handle "Name-Pincode", CSV of pincodes, and whitespace
        let targetPincodes = [];
        let cleanPincode = "";
        if (rawPincode) {
            targetPincodes = rawPincode.toString().split(',').map(p => {
                let pin = p.trim();
                if (pin.includes('-')) pin = pin.split('-').pop().trim();
                return pin;
            }).filter(p => p);
            cleanPincode = targetPincodes.join(', ');
        }

        // If no direct pincodes but specific venueId provided, find that venue's pincode
        if (targetPincodes.length === 0 && venueId && venueId !== 'BROADCAST') {
            try {
                const venue = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId);
                if (venue.pincode) {
                    targetPincodes.push(venue.pincode.toString().trim());
                    cleanPincode = venue.pincode.toString().trim();
                }
            } catch (e) {
                console.warn(`Pincode lookup failed for venue ${venueId}`);
            }
        }

        let venuesToNotify = [];
        if (targetPincodes.length > 0) {
            // Find all venues in these pincodes
            // Note: Since Appwrite doesn't support OR across multiple values well for strings, 
            // and pincode might be a single string in DB, we fetch all active venues in the city/general area 
            // or just iterate pincodes if count is small.
            
            const venueResult = await databases.listDocuments(
                DATABASE_ID,
                VENUES_COLLECTION_ID,
                [
                    Query.equal('isVerified', true),
                    Query.equal('status', 'active'),
                    Query.limit(1000)
                ]
            );

            const allVenues = venueResult.documents;
            
            // Filter by pincode matching AND guest capacity AND active subscription
            venuesToNotify = allVenues.filter(v => {
                // 1. Subscription Check (Paid vendors only)
                const hasActiveSubscription = v.subscriptionPlan && v.subscriptionPlan !== 'free';
                if (!hasActiveSubscription) return false;

                // 2. Pincode Match
                const venuePincodes = (v.pincode || "").toString().split(',').map(p => p.trim()).filter(p => p);
                const isPincodeMatch = targetPincodes.some(p => venuePincodes.includes(p));
                if (!isPincodeMatch) return false;

                // 3. PAX Bucket Capacity Check
                // A venue is eligible if its capacity bucket >= the lead's required bucket.
                // E.g., Lead "100-200" → venues in 100-200, 200-500, 500-1000 etc. are eligible.
                //        Venues in 0-50 or 50-100 are NOT eligible.
                const eligible = isVenueEligible(v.capacity, guestCapStr);
                if (!eligible) {
                    console.log(`  ❌ ${v.venueName}: Capacity ${v.capacity} (${getBucketLabel(v.capacity)}) too small for ${guestCapStr} guests`);
                }
                return eligible;
            });

            // --- 📩 CENTRAL EMAIL NOTIFICATION ---
            // Send email alert to Admin for EVERY new lead
            if (process.env.ADMIN_EMAIL) {
                sendLeadNotificationEmail(process.env.ADMIN_EMAIL, {
                    name,
                    phone,
                    email,
                    eventType,
                    guests,
                    pincode: cleanPincode,
                    eventDate: eventDate || '',
                    notes
                }).catch(err => console.error('Failed to send admin lead email:', err.message));
            }

            // If no venues matched PAX bucket + pincode criteria, venuesToNotify stays empty.
            // The BROADCAST fallback below (line 344+) handles this gracefully by saving
            // the lead for admin review without forcing a mismatch.
            if (venuesToNotify.length === 0) {
                console.log(`⚠️ No eligible venues for pincode ${cleanPincode} with PAX "${guestCapStr}". Routing to BROADCAST.`);
            }
        } else if (venueId && venueId !== 'BROADCAST') {
            // Fallback to specific venue if no pincode found
            try {
                const v = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId);
                // Even if specific venue requested, it must be paid
                if (v.subscriptionPlan && v.subscriptionPlan !== 'free') {
                    venuesToNotify = [v];
                }
            } catch (e) {}
        }

        // If no venues found (rare or none paid), still save a single lead for global tracking
        // This ensures the customer request isn't lost, even if no vendor is immediately eligible
        if (venuesToNotify.length === 0) {
            const lead = await databases.createDocument(
                DATABASE_ID,
                LEADS_COLLECTION_ID,
                ID.unique(),
                {
                    venueId: venueId || 'BROADCAST',
                    name,
                    phone,
                    email: email || '',
                    eventType,
                    guests: safeGuests,
                    notes: (notes || '') + (eventDate ? ` | Event Date: ${eventDate}` : '') + (cleanPincode ? ` | Pincode: ${cleanPincode}` : '') + (cleanPincode && !venuesToNotify.length ? ' (No Paid Venues Found)' : ''),
                    status: 'New',
                    createdAt: new Date().toISOString()
                }
            );
            return res.status(201).json({ status: 'success', data: lead });
        }

        // Create distributed leads for all relevant venues
        const leadPromises = venuesToNotify.map(async (v) => {
            const leadInstance = await databases.createDocument(
                DATABASE_ID,
                LEADS_COLLECTION_ID,
                ID.unique(),
                {
                    venueId: v.$id,
                    name,
                    phone,
                    email: email || '',
                    eventType,
                    guests: safeGuests,
                    notes: (notes || '') + (eventDate ? ` | Event Date: ${eventDate}` : '') + (cleanPincode ? ` | Pincode: ${cleanPincode}` : ''),
                    status: 'New',
                    createdAt: new Date().toISOString()
                }
            );

            /* 
            // RELIABLE COUNT: SYNC DISABLED DUE TO SCHEME LIMITS
            try {
                const leadCountRes = await databases.listDocuments(
                    DATABASE_ID,
                    LEADS_COLLECTION_ID,
                    [Query.equal('venueId', v.$id), Query.limit(1)]
                );
                
                await databases.updateDocument(
                    DATABASE_ID,
                    VENUES_COLLECTION_ID,
                    v.$id,
                    {
                        totalLeads: leadCountRes.total
                    }
                );
                console.log(`[SYNC] Updated venue ${v.$id} leads count to ${leadCountRes.total}`);
            } catch (err) {
                console.error(`Failed to sync lead count for venue ${v.$id}:`, err.message);
            }
            */

            // Send push notification to this venue
            if (v.expoPushToken) {
                try {
                    await sendPushNotification(
                        v.expoPushToken,
                        'New Local Lead! 🎊',
                        `Inquiry from ${name} for ${eventType} in your area.`,
                        { leadId: leadInstance.$id, type: 'NEW_LEAD' },
                        `Guests: ${guests}`
                    );
                } catch (pe) {}
            }

            return leadInstance;
        });

        const results = await Promise.all(leadPromises);

        return res.status(201).json({
            status: 'success',
            message: `Lead distributed to ${results.length} venues successfully`,
            data: results[0]
        });

    } catch (error) {
        console.error('Error submitting distributed lead:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while submitting lead'
        });
    }
};

// Get leads for a specific venue (for vendor dashboard)
exports.getVenueLeads = async (req, res) => {
    try {
        const { venueId } = req.params;

        // Fetch venue to get its creation date and authoritative subscription status
        const venue = await databases.getDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            venueId
        );

        // Security Check: Use authoritative subscription eligibility check
        const { checkSubscriptionEligibility } = require('../services/leadDistributionService');
        const eligibility = checkSubscriptionEligibility(venue);
        if (!eligibility.isEligible) {
            return res.status(200).json({
                status: 'success',
                results: 0,
                data: [],
                message: `Leads are only accessible to venues with an active paid subscription plan. (${eligibility.reason})`
            });
        }

        const registrationDate = venue.createdAt || venue.$createdAt;

        // Fetch leads strictly assigned to this venue (avoid broadcast leaks to unauthorized partners)
        const leads = await databases.listDocuments(
            DATABASE_ID,
            LEADS_COLLECTION_ID,
            [
                Query.equal('venueId', venueId),
                Query.greaterThan('$createdAt', registrationDate),
                Query.orderDesc('$createdAt'),
                Query.limit(1000)
            ]
        );

        const mappedLeads = leads.documents.map(doc => {
            const isLost = doc.status === 'Lost' || doc.status === 'Lost Leads';
            return {
                ...doc,
                isLost
            };
        });

        return res.status(200).json({
            status: 'success',
            results: leads.total,
            data: mappedLeads
        });
    } catch (error) {
        console.error('Error fetching leads:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while fetching leads'
        });
    }
};

// --- REVIEWS SECTION ---

// Submit a review
exports.submitReview = async (req, res) => {
    try {
        const { venueId, userName, userEmail, rating, comment } = req.body;

        if (!venueId || !userName || !rating || !comment) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide all required fields: venueId, userName, rating, comment'
            });
        }

        const parsedRating = parseInt(String(rating), 10);
        if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).json({
                status: 'error',
                message: 'Rating must be an integer between 1 and 5'
            });
        }

        let review;
        if (userEmail) {
            const existingReviews = await databases.listDocuments(
                DATABASE_ID,
                REVIEWS_COLLECTION_ID,
                [Query.equal('venueId', venueId), Query.equal('userEmail', userEmail)]
            );
            
            if (existingReviews.documents.length > 0) {
                review = await databases.updateDocument(
                    DATABASE_ID,
                    REVIEWS_COLLECTION_ID,
                    existingReviews.documents[0].$id,
                    { rating: parsedRating, comment }
                );
            }
        }

        if (!review) {
            review = await databases.createDocument(
                DATABASE_ID,
                REVIEWS_COLLECTION_ID,
                ID.unique(),
                {
                    venueId,
                    userName,
                    userEmail: userEmail || '',
                    rating: parsedRating,
                    comment,
                    vendorReply: ''
                }
            );
        }

        // --- UPDATE VENUE RATING ---
        try {
            // Fetch all reviews for this venue
            const allReviews = await databases.listDocuments(
                DATABASE_ID,
                REVIEWS_COLLECTION_ID,
                [Query.equal('venueId', venueId), Query.limit(1000)]
            );
            
            const totalReviews = allReviews.documents.length;
            const avgRating = totalReviews > 0 
                ? allReviews.documents.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / totalReviews 
                : 0;

            // Update venue document
            await databases.updateDocument(
                DATABASE_ID,
                VENUES_COLLECTION_ID,
                venueId,
                {
                    rating: parseFloat(avgRating.toFixed(1)),
                    totalReviews: totalReviews
                }
            );
        } catch (updateErr) {
            console.error('Failed to update venue rating:', updateErr);
            // Non-blocking error, so we continue to return success for the review
        }

        venueReviewsCache.delete(venueId);
        venueByIdCache.delete(venueId);

        return res.status(201).json({
            status: 'success',
            message: 'Review submitted successfully',
            data: review
        });
    } catch (error) {
        console.error('Error submitting review:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while submitting review'
        });
    }
};

// Get reviews for a specific venue
exports.getVenueReviews = async (req, res) => {
    try {
        const { venueId } = req.params;
        const cached = venueReviewsCache.get(venueId);
        if (cached && cached.expiresAt > Date.now()) {
            return res.status(200).json({
                status: 'success',
                results: cached.total,
                data: cached.data
            });
        }

        const reviews = await databases.listDocuments(
            DATABASE_ID,
            REVIEWS_COLLECTION_ID,
            [
                Query.equal('venueId', venueId),
                Query.orderDesc('$createdAt'),
                Query.limit(1000)
            ]
        );

        venueReviewsCache.set(venueId, {
            total: reviews.total,
            data: reviews.documents,
            expiresAt: Date.now() + VENUES_CACHE_TTL_MS
        });

        return res.status(200).json({
            status: 'success',
            results: reviews.total,
            data: reviews.documents
        });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while fetching reviews'
        });
    }
};

// Reply to a review (Vendor)
exports.replyToReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { reply } = req.body;

        if (!reply) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide a reply message'
            });
        }

        const review = await databases.updateDocument(
            DATABASE_ID,
            REVIEWS_COLLECTION_ID,
            reviewId,
            {
                vendorReply: reply
            }
        );
        if (review && review.venueId) venueReviewsCache.delete(review.venueId);

        return res.status(200).json({
            status: 'success',
            message: 'Reply updated successfully',
            data: review
        });
    } catch (error) {
        console.error('Error updating review reply:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while updating reply'
        });
    }
};
// Delete a review
exports.deleteReview = async (req, res) => {
    try {
        const { reviewId } = req.params;

        // Fetch review first to get the venueId
        const review = await databases.getDocument(
            DATABASE_ID,
            REVIEWS_COLLECTION_ID,
            reviewId
        );
        const venueId = review.venueId;

        // Delete the review
        await databases.deleteDocument(
            DATABASE_ID,
            REVIEWS_COLLECTION_ID,
            reviewId
        );
        venueReviewsCache.delete(venueId);
        venueByIdCache.delete(venueId);

        // --- UPDATE VENUE RATING ---
        try {
            const allReviews = await databases.listDocuments(
                DATABASE_ID,
                REVIEWS_COLLECTION_ID,
                [Query.equal('venueId', venueId), Query.limit(1000)]
            );
            
            const totalReviews = allReviews.documents.length;
            const avgRating = totalReviews > 0 
                ? allReviews.documents.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / totalReviews 
                : 0;

            await databases.updateDocument(
                DATABASE_ID,
                VENUES_COLLECTION_ID,
                venueId,
                {
                    rating: parseFloat(avgRating.toFixed(1)),
                    totalReviews: totalReviews
                }
            );
        } catch (updateErr) {
            console.error('Failed to update venue rating after deletion:', updateErr);
        }

        return res.status(200).json({
            status: 'success',
            message: 'Review deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting review:', error);
        return res.status(500).json({
            status: 'error',
            message: error.message || 'Error occurred while deleting review'
        });
    }
};

// Proxy image from Appwrite storage (bypasses CORS/Permissions blocks)
exports.proxyImage = async (req, res) => {
    try {
        const { bucketId, fileId } = req.params;
        const { storage, STORAGE_BUCKET_ID } = require('../config/appwrite');

        const allowedBuckets = new Set([STORAGE_BUCKET_ID, 'venues_photos'].filter(Boolean));
        const activeBucketId = (bucketId && bucketId !== 'undefined' && bucketId !== 'null') ? bucketId : STORAGE_BUCKET_ID;
        if (!allowedBuckets.has(activeBucketId)) {
            return res.status(403).send('Access denied for requested storage bucket');
        }

        // 1. Get the file preview/view content
        // In node-appwrite, this usually returns a Uint8Array/Buffer
        const result = await storage.getFileView(activeBucketId, fileId);
        
        // 2. Fetch metadata for the correct Content-Type
        let contentType = 'image/jpeg';
        try {
            const file = await storage.getFile(activeBucketId, fileId);
            contentType = file.mimeType || 'image/jpeg';
        } catch (e) {
            // Non-blocking metadata failure
        }

        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

        // Handle both Buffer and string (URL) results
        if (typeof result === 'string') {
            console.log(`[PROXY] Bucket: ${activeBucketId}, File: ${fileId} - Result is a URL, redirecting.`);
            return res.redirect(result);
        }

        return res.send(Buffer.from(result));
    } catch (error) {
        console.error(`[PROXY ERROR] Bucket: ${req.params.bucketId}, File: ${req.params.fileId}:`, error.message);
        
        // Fallback: If specific bucket fails, try default bucket
        const { STORAGE_BUCKET_ID, storage } = require('../config/appwrite');
        if (req.params.bucketId !== STORAGE_BUCKET_ID) {
            try {
                const retryResult = await storage.getFileView(STORAGE_BUCKET_ID, req.params.fileId);
                res.setHeader('Content-Type', 'image/jpeg');
                return res.send(Buffer.from(retryResult));
            } catch (e) {}
        }
        
        return res.status(404).send('Image not found');
    }
};

// POST notify document submission
exports.notifyDocSubmission = async (req, res) => {
    try {
        const { venueId } = req.body;
        if (!venueId) {
            return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
        }

        const venue = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId);
        
        const { sendDocVerificationEmail } = require('../utils/emailService');
        if (venue.contactEmail) {
            await sendDocVerificationEmail(venue.contactEmail, venue.ownerName || venue.venueName);
        }

        return res.status(200).json({
            status: 'success',
            message: 'Document submission notification email sent'
        });
    } catch (error) {
        console.error('Error in notifyDocSubmission:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// POST notify onboarding completion (Day 0 Reminder)
exports.notifyOnboardingComplete = async (req, res) => {
    try {
        const { venueId } = req.body;
        if (!venueId) {
            return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
        }

        const venue = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId);
        
        /* 
        // Note: Removed immediate reminder here to satisfy "Only one time" requirement.
        // The consolidated reminder now fires 30 minutes after registration instead.
        if (!hasActiveSubscription && venue.contactEmail) {
            const { sendPaymentReminderEmail } = require('../utils/emailService');
            await sendPaymentReminderEmail(venue.contactEmail, venue.ownerName || venue.venueName);
            console.log(`Day 0 Payment reminder sent to ${venue.contactEmail}`);
        }
        */

        return res.status(200).json({
            status: 'success',
            message: 'Onboarding completion notification processed'
        });
    } catch (error) {
        console.error('Error in notifyOnboardingComplete:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.createVenue = async (req, res) => {
  try {
    const venueData = req.body;
    if (!venueData || Object.keys(venueData).length === 0) {
      return res.status(400).json({ status: 'error', message: 'Venue data is required' });
    }

    let authUserId = null;
    const email = venueData.contactEmail?.trim();
    const password = venueData.password;
    const vendorName = venueData.ownerName || venueData.venueName || 'Vendor Partner';

    // If an email and password were provided during venue creation, create or link Appwrite Auth user
    if (email && password) {
      try {
        const existingUsers = await users.list([Query.equal('email', email)]);
        if (existingUsers.total > 0) {
          const existingUser = existingUsers.users[0];
          authUserId = existingUser.$id;
          // Ensure vendor label is assigned
          const currentLabels = existingUser.labels || [];
          if (!currentLabels.includes('vendor')) {
            await users.updateLabels(authUserId, [...currentLabels, 'vendor']);
          }
        } else {
          // Create new user in Appwrite Auth
          const newUser = await users.create(ID.unique(), email, undefined, password, vendorName);
          authUserId = newUser.$id;
          try {
            await users.updateLabels(authUserId, ['vendor']);
          } catch (labelErr) {
            console.warn('Failed to assign vendor label:', labelErr.message);
          }
        }
      } catch (authErr) {
        console.error('Error creating/linking Appwrite Auth user in createVenue:', authErr);
        return res.status(400).json({
          status: 'error',
          message: `Failed to create vendor auth account: ${authErr.message}`
        });
      }
    }

    const assignedUserId = authUserId || venueData.vendorId || (venueData.claimStatus === 'Claimed' ? 'admin_claimed' : 'admin_import');
    const permissions = authUserId ? [
      Permission.read(Role.user(authUserId)),
      Permission.update(Role.user(authUserId)),
      Permission.delete(Role.user(authUserId)),
      Permission.read(Role.any())
    ] : [
      Permission.read(Role.any())
    ];

    // Add default timestamps and identifiers
    const documentId = ID.unique();
    const cleanVideos = Array.isArray(venueData.videos)
      ? venueData.videos.map((v) => String(v || '').trim()).filter(Boolean)
      : [];
    const packagesPayload = venueData.packages
      ? (typeof venueData.packages === 'string' ? venueData.packages : JSON.stringify(venueData.packages))
      : cleanVideos.length > 0
        ? JSON.stringify({ packages: [], halls: [], videos: cleanVideos })
        : undefined;

    const createPayload = {
        venueName: venueData.venueName || 'Unnamed Venue',
        venueType: venueData.category || 'Banquet Hall',
        city: venueData.city || 'Unknown',
        state: venueData.state || 'Unknown',
        pincode: venueData.pincode || '000000',
        landmark: venueData.address || '',
        description: venueData.description || 'No description provided.',
        capacity: venueData.capacity !== undefined ? parseInt(venueData.capacity) : 500,
        perPlateVeg: venueData.perPlateVeg || '0',
        perPlateNonVeg: venueData.perPlateNonVeg || '0',
        amenities: Array.isArray(venueData.amenities) ? JSON.stringify(venueData.amenities) : (venueData.amenities || ''),
        eventTypes: Array.isArray(venueData.eventTypes) ? JSON.stringify(venueData.eventTypes) : (venueData.eventTypes || ''),
        foodTypes: Array.isArray(venueData.foodTypes) ? JSON.stringify(venueData.foodTypes) : (venueData.foodTypes || ''),
        photos: Array.isArray(venueData.photos) ? JSON.stringify(venueData.photos) : (venueData.photos || ''),
        userId: assignedUserId,
        ownerName: venueData.ownerName || 'PartyDial Admin',
        contactNumber: venueData.phone || '0000000000',
        contactEmail: venueData.contactEmail || 'admin@partydial.com',
        status: venueData.listingStatus === 'Published' ? 'active' : 'draft',
        isVerified: true,
        profileStatus: 'active',
        onboardingComplete: false,
        accessLevel: 'basic',
        featuresAccess: '',
        rating: 0.0,
        totalReviews: 0,
        subscriptionPlan: 'free',
        subscriptionStatus: 'inactive'
    };
    if (packagesPayload) {
      createPayload.packages = packagesPayload;
    }

    const newVenue = await databases.createDocument(
      DATABASE_ID,
      VENUES_COLLECTION_ID,
      documentId,
      createPayload,
      permissions
    );
    invalidateVenuesCache();
    res.status(201).json({ status: 'success', data: newVenue, authUserId });

    // Best-effort automated credentials email when admin creates a venue directly with a partner email & password
    if (authUserId && email && password && email !== 'admin@partydial.com') {
      const vendorLoginUrl = process.env.VENDOR_LOGIN_URL || 'https://partner.partydial.com/login';
      sendPartnerVenueCredentialsEmail(
        email,
        vendorName,
        newVenue.venueName || venueData.venueName || 'Your Venue',
        email,
        password,
        vendorLoginUrl
      ).catch((err) => console.warn('Partner welcome email skipped in createVenue:', err.message));
    }
  } catch (error) {
    console.error('Error creating venue:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Delete venue
exports.deleteVenue = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
    }

    // Delete venue document from Appwrite
    await databases.deleteDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
    invalidateVenuesCache();

    return res.status(200).json({
      status: 'success',
      message: 'Venue deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting venue:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to delete venue'
    });
  }
};

/**
 * Assign Partner Login Credentials (Email + Password) to a Venue & Auto-Send Email
 * Converts a "Listed by PartyDial" venue into a Partner-managed ("Listed by Own" or "Paid Partner") venue.
 */
exports.grantPartnerAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      ownerName,
      email,
      password,
      autoGeneratePassword = false,
      grantSubscription = false,
      planName = '',
      days = 90,
      startDate,
      sendEmail = true,
    } = req.body || {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!id || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        status: 'error',
        message: 'A valid partner email ID is required.',
      });
    }

    const generateReadablePassword = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
      let code = 'PD@';
      for (let i = 0; i < 7; i += 1) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    };

    const rawPass = String(password || '').trim();
    const finalPassword = rawPass || (autoGeneratePassword ? generateReadablePassword() : '');
    if (!finalPassword || finalPassword.length < 8) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters (or enable auto-generate).',
      });
    }

    const venue = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
    const partnerDisplayName =
      String(ownerName || '').trim() ||
      (venue.ownerName && venue.ownerName !== 'PartyDial Admin' ? venue.ownerName : venue.venueName) ||
      'Partner';

    // 1. Create or update Appwrite Auth user with vendor label + new password
    let authUserId = null;
    try {
      const existingUsers = await users.list([Query.equal('email', cleanEmail)]);
      if (existingUsers.total > 0) {
        const existingUser = existingUsers.users[0];
        authUserId = existingUser.$id;
        const currentLabels = existingUser.labels || [];
        if (!currentLabels.includes('vendor')) {
          await users.updateLabels(authUserId, [...currentLabels, 'vendor']);
        }
        await users.updatePassword(authUserId, finalPassword);
        if (partnerDisplayName) {
          await users.updateName(authUserId, partnerDisplayName).catch(() => {});
        }
      } else {
        const createdUser = await users.create(
          ID.unique(),
          cleanEmail,
          undefined,
          finalPassword,
          partnerDisplayName
        );
        authUserId = createdUser.$id;
        await users.updateLabels(authUserId, ['vendor']).catch(() => {});
      }
    } catch (authErr) {
      console.error('grantPartnerAccess Auth Error:', authErr);
      return res.status(400).json({
        status: 'error',
        message: `Failed to configure partner login account: ${authErr.message}`,
      });
    }

    // 2. Transfer ownership & optionally activate Paid Partner plan on Venue document
    const updatePayload = {
      userId: authUserId,
      contactEmail: cleanEmail,
      ownerName: partnerDisplayName,
      isVerified: true,
      status: 'active',
      onboardingComplete: true,
    };

    if (!venue.capacity || Number(venue.capacity) < 1) {
      updatePayload.capacity = 1;
    }

    let activatedPlanLabel = '';
    if (grantSubscription && planName) {
      const start = new Date(startDate || new Date());
      const validityDays = Math.max(1, parseInt(days, 10) || 90);
      const expiry = new Date(start);
      expiry.setDate(start.getDate() + validityDays);

      let billingObj = {};
      try {
        billingObj =
          typeof venue.billingDetails === 'string'
            ? JSON.parse(venue.billingDetails)
            : venue.billingDetails || {};
      } catch {
        billingObj = {};
      }
      billingObj.paidSince = start.toISOString();

      updatePayload.subscriptionPlan = planName;
      updatePayload.subscriptionExpiry = expiry.toISOString();
      updatePayload.billingDetails = JSON.stringify(billingObj);
      activatedPlanLabel = `${planName} (${validityDays} Days, till ${expiry.toLocaleDateString('en-IN')})`;
    }

    const permissions = [
      Permission.read(Role.user(authUserId)),
      Permission.update(Role.user(authUserId)),
      Permission.delete(Role.user(authUserId)),
      Permission.read(Role.any()),
    ];

    let updatedVenue;
    try {
      updatedVenue = await databases.updateDocument(
        DATABASE_ID,
        VENUES_COLLECTION_ID,
        id,
        updatePayload,
        permissions
      );
    } catch (docErr) {
      if (docErr.message && docErr.message.includes('billingDetails')) {
        const safePayload = { ...updatePayload };
        delete safePayload.billingDetails;
        updatedVenue = await databases.updateDocument(
          DATABASE_ID,
          VENUES_COLLECTION_ID,
          id,
          safePayload,
          permissions
        );
      } else {
        throw docErr;
      }
    }

    // 3. Automatically send login ID & password email to partner
    let emailSent = false;
    let emailError = null;
    if (sendEmail) {
      try {
        const loginUrl = process.env.VENDOR_LOGIN_URL || 'https://partner.partydial.com/login';
        await sendPartnerVenueCredentialsEmail(
          cleanEmail,
          partnerDisplayName,
          venue.venueName || 'Your Venue',
          cleanEmail,
          finalPassword,
          loginUrl,
          activatedPlanLabel
        );
        emailSent = true;
      } catch (mailErr) {
        emailError = mailErr.message;
        console.warn('Partner credentials email failed:', mailErr.message);
      }
    }

    return res.status(200).json({
      status: 'success',
      message: emailSent
        ? `Partner access assigned & login email sent to ${cleanEmail}`
        : `Partner access assigned for ${cleanEmail}`,
      data: updatedVenue,
      credentials: {
        email: cleanEmail,
        password: finalPassword,
      },
      emailSent,
      emailError,
    });
  } catch (error) {
    console.error('grantPartnerAccess Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to grant partner access',
    });
  }
};

/**
 * List Paid Venues alongside their SEO & Call-Team Intake Status (Admin Only)
 */
exports.listPaidVenuesIntake = async (req, res) => {
  try {
    const result = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [
      Query.orderDesc('$createdAt'),
      Query.limit(1000),
    ]);

    const intakesMap = getAllVenueIntakes();
    const now = Date.now();

    const paidVenues = (result.documents || [])
      .filter((doc) => {
        const sub = String(doc.subscriptionPlan || '').trim();
        const subStatus = String(doc.subscriptionStatus || '').trim().toLowerCase();
        const expiryStr = doc.subscriptionExpiry || doc.subscriptionExpiryDate || null;
        if (!sub || sub === 'free' || sub === 'None') return false;
        if (subStatus === 'expired') return false;
        if (expiryStr) {
          const exp = new Date(expiryStr);
          if (!Number.isNaN(exp.getTime()) && now > exp.getTime()) return false;
        }
        return true;
      })
      .map((doc) => ({
        id: doc.$id,
        venueName: doc.venueName || doc.businessName || 'Unnamed Venue',
        venueType: doc.venueType || 'Banquet Hall',
        city: doc.city || '',
        state: doc.state || '',
        landmark: doc.landmark || '',
        contactNumber: doc.contactNumber || '',
        contactEmail: doc.contactEmail || doc.ownerEmail || '',
        ownerName: doc.ownerName || '',
        capacity: Number(doc.capacity || 0),
        subscriptionPlan: doc.subscriptionPlan || '',
        subscriptionExpiry: doc.subscriptionExpiry || null,
        intake: intakesMap[doc.$id] || null,
      }));

    return res.status(200).json({ status: 'success', data: paidVenues });
  } catch (error) {
    console.error('listPaidVenuesIntake Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to fetch paid venues intake data',
    });
  }
};

exports.getVenueIntakeById = async (req, res) => {
  try {
    const { id } = req.params;
    const intake = getVenueIntake(id);
    return res.status(200).json({ status: 'success', data: intake });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to get venue intake' });
  }
};

exports.saveVenueIntake = async (req, res) => {
  try {
    const { id } = req.params;
    const intakeData = req.body || {};
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
    }

    const saved = upsertVenueIntake(id, intakeData);

    // Also sync core searchable/SEO attributes onto the Appwrite venue doc best-effort
    try {
      const venuePatch = {};
      if (intakeData.basics?.venueName) venuePatch.venueName = intakeData.basics.venueName;
      if (intakeData.basics?.venueType) venuePatch.venueType = intakeData.basics.venueType;
      if (intakeData.basics?.city) venuePatch.city = intakeData.basics.city;
      if (intakeData.basics?.area || intakeData.basics?.landmark) {
        venuePatch.landmark = [intakeData.basics.area, intakeData.basics.landmark].filter(Boolean).join(', ');
      }
      if (intakeData.basics?.contactMobile) venuePatch.contactNumber = intakeData.basics.contactMobile;
      if (intakeData.basics?.contactName) venuePatch.ownerName = intakeData.basics.contactName;

      const allowedCats = intakeData.partyCategories?.allowedCategories;
      if (Array.isArray(allowedCats) && allowedCats.length > 0) {
        venuePatch.eventTypes = JSON.stringify(allowedCats);
      }

      const maxCap = Math.max(
        0,
        ...(Array.isArray(intakeData.spaces) ? intakeData.spaces.map((s) => Number(s.floatingMax || s.banquetMax || 0)) : [0])
      );
      if (maxCap > 0) venuePatch.capacity = maxCap;

      if (intakeData.pricingDisplay?.vegRate) {
        venuePatch.perPlateVeg = String(intakeData.pricingDisplay.vegRate);
      }
      if (intakeData.pricingDisplay?.nonVegRate) {
        venuePatch.perPlateNonVeg = String(intakeData.pricingDisplay.nonVegRate);
      }

      if (Object.keys(venuePatch).length > 0) {
        await databases.updateDocument(DATABASE_ID, VENUES_COLLECTION_ID, id, venuePatch).catch(() => {});
      }
    } catch (syncErr) {
      console.warn('Non-fatal Appwrite sync skipped during saveVenueIntake:', syncErr.message);
    }

    return res.status(200).json({ status: 'success', data: saved });
  } catch (error) {
    console.error('saveVenueIntake Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to save venue intake' });
  }
};

exports.getVenueBlockedDates = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
    }
    let venueDoc = null;
    try {
      venueDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
    } catch {}
    const details = extractBlockedDatesForVenue(venueDoc, getVenueIntake(id));
    return res.status(200).json({
      status: 'success',
      data: details,
      dates: details.map((d) => d.date),
    });
  } catch (error) {
    console.error('getVenueBlockedDates Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to fetch blocked dates' });
  }
};

exports.updateVenueBlockedDates = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ status: 'error', message: 'Venue ID is required' });
    }
    const rawList = Array.isArray(req.body?.blockedDates) ? req.body.blockedDates : [];
    const normalized = normalizeBlockedDates(rawList);

    // Save to local intake store immediately
    setVenueBlockedDates(id, normalized);

    // Also persist inside Appwrite venue document's packages JSON
    try {
      const currentDoc = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, id);
      const existingPkg = parseVenuePackagesObject(currentDoc?.packages);
      await databases.updateDocument(DATABASE_ID, VENUES_COLLECTION_ID, id, {
        packages: JSON.stringify({
          ...existingPkg,
          blockedDates: normalized,
        }),
      });
    } catch (syncErr) {
      console.warn('Appwrite packages sync for blockedDates failed:', syncErr.message);
    }

    invalidateVenuesCache();

    return res.status(200).json({
      status: 'success',
      message: 'Calendar blocked dates updated',
      data: normalized,
      dates: normalized.map((d) => d.date),
    });
  } catch (error) {
    console.error('updateVenueBlockedDates Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to update blocked dates' });
  }
};
