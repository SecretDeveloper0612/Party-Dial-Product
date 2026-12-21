import { ID, Query, Permission, Role } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { isVenueEligible, getBucketLabel } from '../utils/paxMatcher';
import { readDoStore, writeDoStore } from '../utils/doStore';
import { sendEmail } from '../utils/emailService';

const VENUE_INTAKES_KEY = 'venue_intakes';

const parseVenuePackagesObject = (raw) => {
    if (!raw) return {};
    if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
    try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
};

const normalizeBlockedDates = (list) => {
    if (!Array.isArray(list)) return [];
    const seen = new Map();
    for (const item of list) {
        const dateStr = typeof item === 'string' ? item.trim() : String(item?.date || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
        const note = typeof item === 'object' && item !== null ? String(item.note || '').trim().slice(0, 120) : '';
        seen.set(dateStr, { date: dateStr, ...(note ? { note } : {}) });
    }
    return Array.from(seen.values()).sort((a, b) => a.date.localeCompare(b.date));
};

const extractBlockedDatesForVenue = (venueDoc, intake) => {
    const pkg = parseVenuePackagesObject(venueDoc?.packages);
    const fromPkg = normalizeBlockedDates(pkg.blockedDates);
    const fromIntake = normalizeBlockedDates(intake?.blockedDates);
    return normalizeBlockedDates([...fromPkg, ...fromIntake]);
};

export const getAllVenues = async (c) => {
    try {
        const verified = c.req.query('verified');
        const city = c.req.query('city');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);

        const queries = [
            Query.orderDesc('$createdAt'),
            Query.limit(5000)
        ];

        if (verified === 'true') {
            queries.push(Query.equal('isVerified', true));
            queries.push(Query.equal('status', 'active'));
        }

        if (city) queries.push(Query.equal('city', city));

        const [venues, intakesMap] = await Promise.all([
            databases.listDocuments(databaseId, collections.venues, queries),
            readDoStore(c.env, VENUE_INTAKES_KEY, {}).catch(() => ({}))
        ]);

        const enriched = (venues.documents || []).map((doc) => {
            const blockedDetails = extractBlockedDatesForVenue(doc, intakesMap?.[doc.$id] || null);
            return {
                ...doc,
                blockedDates: blockedDetails.map((b) => b.date),
                blockedDatesDetails: blockedDetails,
            };
        });

        return c.json({ status: 'success', results: enriched.length, data: enriched }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const approveVenue = async (c) => {
    try {
        const id = c.req.param('id');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        
        const currentDoc = await databases.getDocument(databaseId, collections.venues, id);
        const updatePayload = { isVerified: true, status: 'active' };
        
        if (currentDoc.capacity === undefined || currentDoc.capacity === null || currentDoc.capacity < 1) {
            updatePayload.capacity = 1;
        }

        const updated = await databases.updateDocument(databaseId, collections.venues, id, updatePayload);
        // Email logic can be hooked up here
        return c.json({ status: 'success', message: 'Venue approved', data: updated }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const rejectVenue = async (c) => {
    try {
        const id = c.req.param('id');
        const body = await c.req.json().catch(() => ({}));
        const { reason } = body;

        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const currentDoc = await databases.getDocument(databaseId, collections.venues, id);
        
        const updatePayload = { isVerified: false, status: 'rejected' };
        if (currentDoc.capacity === undefined || currentDoc.capacity === null || currentDoc.capacity < 1) {
            updatePayload.capacity = 1;
        }

        const updated = await databases.updateDocument(databaseId, collections.venues, id, updatePayload);
        return c.json({ status: 'success', message: 'Venue rejected', data: updated, reason: reason || '' }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const updateVenue = async (c) => {
    try {
        const id = c.req.param('id');
        const updateData = await c.req.json().catch(() => ({}));
        const { databases, databaseId, collections } = getAppwriteServices(c.env);

        const allowedFields = ['venueName', 'ownerName', 'description', 'address', 'landmark', 'city', 'state', 'pincode', 'amenities', 'eventTypes', 'photos', 'contactNumber', 'contactEmail', 'capacity', 'venueType', 'gstNumber', 'billingDetails', 'onboardingComplete'];
        const stringArrayFields = ['amenities', 'eventTypes', 'photos'];

        const payload = {};
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined) {
                if (field === 'capacity') {
                    payload[field] = parseInt(updateData[field]) || 0;
                } else if (stringArrayFields.includes(field)) {
                    const val = updateData[field];
                    if (Array.isArray(val)) {
                        payload[field] = JSON.stringify(val);
                    } else if (typeof val === 'string') {
                        payload[field] = val;
                    } else {
                        payload[field] = JSON.stringify([]);
                    }
                } else {
                    payload[field] = updateData[field];
                }
            }
        });

        if (updateData.vendorId) {
            payload.userId = updateData.vendorId;
        }

        const { users } = getAppwriteServices(c.env);
        let authUserId = null;
        const email = (updateData.contactEmail || payload.contactEmail)?.trim();
        const password = updateData.password;
        if (email && password && users) {
            try {
                const existingUsers = await users.list([Query.equal('email', email)]);
                if (existingUsers.total > 0) {
                    const existingUser = existingUsers.users[0];
                    authUserId = existingUser.$id;
                    const currentLabels = existingUser.labels || [];
                    if (!currentLabels.includes('vendor')) {
                        await users.updateLabels(authUserId, [...currentLabels, 'vendor']);
                    }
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
                console.error('Error creating/updating Appwrite Auth user in worker updateVenue:', authErr);
                return c.json({
                    status: 'error',
                    message: `Failed to set vendor auth account: ${authErr.message}`
                }, 400);
            }
        }

        const permissions = authUserId ? [
            Permission.read(Role.user(authUserId)),
            Permission.update(Role.user(authUserId)),
            Permission.delete(Role.user(authUserId)),
            Permission.read(Role.any())
        ] : undefined;

        const updated = await databases.updateDocument(databaseId, collections.venues, id, payload, permissions);
        return c.json({ status: 'success', message: 'Venue updated', data: updated, authUserId }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const getVenueById = async (c) => {
    try {
        const id = c.req.param('id');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const [venue, intakesMap] = await Promise.all([
            databases.getDocument(databaseId, collections.venues, id),
            readDoStore(c.env, VENUE_INTAKES_KEY, {}).catch(() => ({}))
        ]);
        const intake = intakesMap?.[id] || null;
        const blockedDetails = extractBlockedDatesForVenue(venue, intake);
        return c.json({
            status: 'success',
            data: {
                ...venue,
                blockedDates: blockedDetails.map((b) => b.date),
                blockedDatesDetails: blockedDetails,
            }
        }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const submitLead = async (c) => {
    try {
        const body = await c.req.json().catch(() => ({}));
        const { venueId, pincode: rawPincode, name, phone, email, eventType, guests, notes, eventDate } = body;

        if (!name || !phone || !eventType || (guests === undefined || guests === null || guests === '')) {
            return c.json({ status: 'error', message: 'Please provide required fields: name, phone, eventType, guests' }, 400);
        }

        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        
        try {
            const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
            const existingLeads = await databases.listDocuments(databaseId, collections.leads, [
                Query.equal('phone', phone), Query.greaterThan('$createdAt', twentyFourHoursAgo), Query.limit(1)
            ]);
            if (existingLeads.total > 0) {
                return c.json({ status: 'error', message: 'You have already submitted an inquiry. Please wait 24 hours.' }, 429);
            }
        } catch (e) {}

        const guestCapStr = String(guests || "0");
        let safeGuests = 0;
        if (guestCapStr.includes('-')) safeGuests = parseInt(guestCapStr.split('-').pop()) || 0;
        else if (guestCapStr.includes('+')) safeGuests = parseInt(guestCapStr.replace('+', '')) || 5000;
        else safeGuests = parseInt(guestCapStr) || 0;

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

        if (targetPincodes.length === 0 && venueId && venueId !== 'BROADCAST') {
            try {
                const venue = await databases.getDocument(databaseId, collections.venues, venueId);
                if (venue.pincode) {
                    targetPincodes.push(venue.pincode.toString().trim());
                    cleanPincode = venue.pincode.toString().trim();
                }
            } catch (e) {}
        }

        let venuesToNotify = [];
        if (targetPincodes.length > 0) {
            const venueResult = await databases.listDocuments(databaseId, collections.venues, [
                Query.equal('isVerified', true), Query.equal('status', 'active'), Query.limit(1000)
            ]);
            
            venuesToNotify = venueResult.documents.filter(v => {
                const hasActiveSubscription = v.subscriptionPlan && v.subscriptionPlan !== 'free';
                if (!hasActiveSubscription) return false;
                const venuePincodes = (v.pincode || "").toString().split(',').map(p => p.trim()).filter(p => p);
                const isPincodeMatch = targetPincodes.some(p => venuePincodes.includes(p));
                if (!isPincodeMatch) return false;
                return isVenueEligible(v.capacity, guestCapStr);
            });
        } else if (venueId && venueId !== 'BROADCAST') {
            try {
                const v = await databases.getDocument(databaseId, collections.venues, venueId);
                if (v.subscriptionPlan && v.subscriptionPlan !== 'free') venuesToNotify = [v];
            } catch (e) {}
        }

        if (venuesToNotify.length === 0) {
            const lead = await databases.createDocument(databaseId, collections.leads, ID.unique(), {
                venueId: venueId || 'BROADCAST', name, phone, email: email || '', eventType, guests: safeGuests,
                notes: (notes || '') + (eventDate ? ` | Event Date: ${eventDate}` : '') + (cleanPincode ? ` | Pincode: ${cleanPincode}` : ''),
                status: 'New', createdAt: new Date().toISOString()
            });
            return c.json({ status: 'success', data: lead }, 201);
        }

        const leadPromises = venuesToNotify.map(async (v) => {
            return await databases.createDocument(databaseId, collections.leads, ID.unique(), {
                venueId: v.$id, name, phone, email: email || '', eventType, guests: safeGuests,
                notes: (notes || '') + (eventDate ? ` | Event Date: ${eventDate}` : '') + (cleanPincode ? ` | Pincode: ${cleanPincode}` : ''),
                status: 'New', createdAt: new Date().toISOString()
            });
        });

        const results = await Promise.all(leadPromises);
        return c.json({ status: 'success', message: `Lead distributed to ${results.length} venues successfully`, data: results[0] }, 201);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const getVenueLeads = async (c) => {
    try {
        const venueId = c.req.param('venueId');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);

        const venue = await databases.getDocument(databaseId, collections.venues, venueId);
        if (!venue.subscriptionPlan || venue.subscriptionPlan === 'free') {
            return c.json({ status: 'success', results: 0, data: [], message: 'Leads are only visible to active subscriptions.' }, 200);
        }

        const registrationDate = venue.createdAt || venue.$createdAt;
        const leads = await databases.listDocuments(databaseId, collections.leads, [
            Query.or([Query.equal('venueId', venueId), Query.equal('venueId', 'BROADCAST')]),
            Query.greaterThan('$createdAt', registrationDate),
            Query.orderDesc('$createdAt')
        ]);

        const mappedLeads = leads.documents.map(doc => {
            const isLost = doc.status === 'Lost' || doc.status === 'Lost Leads';
            return { ...doc, isLost };
        });

        return c.json({ status: 'success', results: leads.total, data: mappedLeads }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

// Reviews Logic
export const submitReview = async (c) => {
    try {
        const body = await c.req.json().catch(() => ({}));
        const { venueId, userName, userEmail, rating, comment } = body;
        if (!venueId || !userName || !rating || !comment) return c.json({ status: 'error', message: 'Fields missing' }, 400);

        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const review = await databases.createDocument(databaseId, collections.reviews, ID.unique(), {
            venueId, userName, userEmail: userEmail || '', rating: parseInt(rating), comment, vendorReply: ''
        });
        return c.json({ status: 'success', data: review }, 201);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const getVenueReviews = async (c) => {
    try {
        const venueId = c.req.param('venueId');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const reviews = await databases.listDocuments(databaseId, collections.reviews, [
            Query.equal('venueId', venueId), Query.orderDesc('$createdAt')
        ]);
        return c.json({ status: 'success', results: reviews.total, data: reviews.documents }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const replyToReview = async (c) => {
    try {
        const reviewId = c.req.param('reviewId');
        const body = await c.req.json().catch(() => ({}));
        const { reply } = body;
        if (!reply) return c.json({ status: 'error', message: 'Reply missing' }, 400);

        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const review = await databases.updateDocument(databaseId, collections.reviews, reviewId, { vendorReply: reply });
        return c.json({ status: 'success', data: review }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

export const deleteReview = async (c) => {
    try {
        const reviewId = c.req.param('reviewId');
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        await databases.deleteDocument(databaseId, collections.reviews, reviewId);
        return c.json({ status: 'success', message: 'Deleted' }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message }, 500);
    }
};

// Proxy Image Logic
export const proxyImage = async (c) => {
    try {
        const bucketId = c.req.param('bucketId');
        const fileId = c.req.param('fileId');
        const { storage } = getAppwriteServices(c.env);
        const activeBucketId = (bucketId && bucketId !== 'undefined' && bucketId !== 'null') ? bucketId : c.env.STORAGE_BUCKET_ID;
        
        const result = await storage.getFileView(activeBucketId, fileId);
        
        // Hono handles array buffers natively with Response
        return new Response(result, {
            headers: {
                'Content-Type': 'image/jpeg',
                'Cache-Control': 'public, max-age=31536000, immutable'
            }
        });
    } catch (error) {
        return c.text('Image not found', 404);
    }
};

export const notifyDocSubmission = async (c) => {
    return c.json({ status: 'success', message: 'Document submission notification email sent' }, 200);
};

export const notifyOnboardingComplete = async (c) => {
    return c.json({ status: 'success', message: 'Onboarding completion notification processed' }, 200);
};

export const createVenue = async (c) => {
  try {
    const venueData = await c.req.json().catch(() => ({}));
    if (!venueData || Object.keys(venueData).length === 0) {
      return c.json({ status: 'error', message: 'Venue data is required' }, 400);
    }
    
    const { databases, databaseId, collections, users } = getAppwriteServices(c.env);

    let authUserId = null;
    const email = venueData.contactEmail?.trim();
    const password = venueData.password;
    const vendorName = venueData.ownerName || venueData.venueName || 'Vendor Partner';

    // If an email and password were provided during venue creation, create or link Appwrite Auth user
    if (email && password && users) {
      try {
        const existingUsers = await users.list([Query.equal('email', email)]);
        if (existingUsers.total > 0) {
          const existingUser = existingUsers.users[0];
          authUserId = existingUser.$id;
          const currentLabels = existingUser.labels || [];
          if (!currentLabels.includes('vendor')) {
            await users.updateLabels(authUserId, [...currentLabels, 'vendor']);
          }
        } else {
          const newUser = await users.create(ID.unique(), email, undefined, password, vendorName);
          authUserId = newUser.$id;
          try {
            await users.updateLabels(authUserId, ['vendor']);
          } catch (labelErr) {
            console.warn('Failed to assign vendor label:', labelErr.message);
          }
        }
      } catch (authErr) {
        console.error('Error creating/linking Appwrite Auth user in worker createVenue:', authErr);
        return c.json({
          status: 'error',
          message: `Failed to create vendor auth account: ${authErr.message}`
        }, 400);
      }
    }

    const assignedUserId = authUserId || venueData.vendorId || venueData.userId || (venueData.claimStatus === 'Claimed' ? 'admin_claimed' : 'admin_import');
    const permissions = authUserId ? [
      Permission.read(Role.user(authUserId)),
      Permission.update(Role.user(authUserId)),
      Permission.delete(Role.user(authUserId)),
      Permission.read(Role.any())
    ] : [
      Permission.read(Role.any())
    ];

    const documentId = ID.unique();
    
    const newVenue = await databases.createDocument(
      databaseId,
      collections.venues,
      documentId,
      {
        venueName: venueData.venueName || 'Unnamed Venue',
        venueType: venueData.category || venueData.venueType || 'Banquet Hall',
        city: venueData.city || 'Unknown',
        state: venueData.state || 'Unknown',
        pincode: venueData.pincode || '000000',
        landmark: venueData.address || venueData.landmark || '',
        description: venueData.description || 'No description provided.',
        capacity: venueData.capacity !== undefined ? parseInt(venueData.capacity) : 500,
        perPlateVeg: venueData.perPlateVeg || '0',
        perPlateNonVeg: venueData.perPlateNonVeg || '0',
        amenities: venueData.amenities || '',
        eventTypes: venueData.eventTypes || '',
        foodTypes: venueData.foodTypes || '',
        photos: venueData.photos || '',
        userId: assignedUserId,
        ownerName: venueData.ownerName || 'PartyDial Admin',
        contactNumber: venueData.phone || venueData.contactNumber || '0000000000',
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
      },
      permissions
    );
    return c.json({ status: 'success', data: newVenue, authUserId }, 201);
  } catch (error) {
    console.error('Error creating venue:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteVenue = async (c) => {
    try {
        const id = c.req.param('id');
        if (!id) {
            return c.json({ status: 'error', message: 'Venue ID is required' }, 400);
        }
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        await databases.deleteDocument(databaseId, collections.venues, id);
        return c.json({ status: 'success', message: 'Venue deleted successfully' }, 200);
    } catch (error) {
        console.error('Error deleting venue:', error);
        return c.json({ status: 'error', message: error.message || 'Failed to delete venue' }, 500);
    }
};

export const grantPartnerAccess = async (c) => {
    try {
        const id = c.req.param('id');
        const body = await c.req.json().catch(() => ({}));
        const {
            ownerName,
            email,
            password,
            autoGeneratePassword = false,
            grantSubscription = false,
            planName = '',
            days = 90,
            startDate,
            sendEmail: shouldSendEmail = true,
        } = body;

        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!id || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return c.json({ status: 'error', message: 'A valid partner email ID is required.' }, 400);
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
            return c.json({
                status: 'error',
                message: 'Password must be at least 8 characters (or enable auto-generate).',
            }, 400);
        }

        const { databases, users, databaseId, collections } = getAppwriteServices(c.env);
        const venue = await databases.getDocument(databaseId, collections.venues, id);
        const partnerDisplayName =
            String(ownerName || '').trim() ||
            (venue.ownerName && venue.ownerName !== 'PartyDial Admin' ? venue.ownerName : venue.venueName) ||
            'Partner';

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
            return c.json({
                status: 'error',
                message: `Failed to configure partner login account: ${authErr.message}`,
            }, 400);
        }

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
                databaseId,
                collections.venues,
                id,
                updatePayload,
                permissions
            );
        } catch (docErr) {
            if (docErr.message && docErr.message.includes('billingDetails')) {
                const safePayload = { ...updatePayload };
                delete safePayload.billingDetails;
                updatedVenue = await databases.updateDocument(
                    databaseId,
                    collections.venues,
                    id,
                    safePayload,
                    permissions
                );
            } else {
                throw docErr;
            }
        }

        let emailSent = false;
        let emailError = null;
        if (shouldSendEmail) {
            try {
                const loginUrl = c.env.VENDOR_LOGIN_URL || 'https://partner.partydial.com/login';
                const subject = `Your PartyDial Partner Dashboard Access for ${venue.venueName || 'Your Venue'}`;
                const html = `
                    <h2 style="margin-top:0;">Welcome to PartyDial Partner Portal</h2>
                    <p>Hi ${partnerDisplayName},</p>
                    <p>Your partner dashboard access for <strong>${venue.venueName || 'your venue'}</strong> is ready.</p>
                    <p><strong>Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a><br/>
                    <strong>Email:</strong> ${cleanEmail}<br/>
                    <strong>Password:</strong> ${finalPassword}</p>
                    ${activatedPlanLabel ? `<p><strong>Activated Plan:</strong> ${activatedPlanLabel}</p>` : ''}
                `;
                await sendEmail(c.env, cleanEmail, subject, html);
                emailSent = true;
            } catch (mailErr) {
                emailError = mailErr.message;
                console.warn('Partner credentials email failed:', mailErr.message);
            }
        }

        return c.json({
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
        }, 200);
    } catch (error) {
        console.error('grantPartnerAccess Error:', error);
        return c.json({
            status: 'error',
            message: error.message || 'Failed to grant partner access',
        }, 500);
    }
};

export const listPaidVenuesIntake = async (c) => {
    try {
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        const [result, intakesMap] = await Promise.all([
            databases.listDocuments(databaseId, collections.venues, [
                Query.orderDesc('$createdAt'),
                Query.limit(1000),
            ]),
            readDoStore(c.env, VENUE_INTAKES_KEY, {})
        ]);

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
                intake: intakesMap?.[doc.$id] || null,
            }));

        return c.json({ status: 'success', data: paidVenues }, 200);
    } catch (error) {
        console.error('listPaidVenuesIntake Error:', error);
        return c.json({
            status: 'error',
            message: error.message || 'Failed to fetch paid venues intake data',
        }, 500);
    }
};

export const getVenueIntakeById = async (c) => {
    try {
        const id = c.req.param('id');
        const intakesMap = await readDoStore(c.env, VENUE_INTAKES_KEY, {});
        return c.json({ status: 'success', data: intakesMap?.[id] || null }, 200);
    } catch (error) {
        return c.json({ status: 'error', message: error.message || 'Failed to get venue intake' }, 500);
    }
};

export const saveVenueIntake = async (c) => {
    try {
        const id = c.req.param('id');
        const intakeData = await c.req.json().catch(() => ({}));
        if (!id) {
            return c.json({ status: 'error', message: 'Venue ID is required' }, 400);
        }

        const intakesMap = await readDoStore(c.env, VENUE_INTAKES_KEY, {});
        const saved = {
            ...(intakesMap?.[id] || {}),
            ...intakeData,
            venueId: id,
            updatedAt: new Date().toISOString(),
        };
        intakesMap[id] = saved;
        await writeDoStore(c.env, VENUE_INTAKES_KEY, intakesMap);

        try {
            const { databases, databaseId, collections } = getAppwriteServices(c.env);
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
                await databases.updateDocument(databaseId, collections.venues, id, venuePatch).catch(() => {});
            }
        } catch (syncErr) {
            console.warn('Non-fatal Appwrite sync skipped during saveVenueIntake:', syncErr.message);
        }

        return c.json({ status: 'success', data: saved }, 200);
    } catch (error) {
        console.error('saveVenueIntake Error:', error);
        return c.json({ status: 'error', message: error.message || 'Failed to save venue intake' }, 500);
    }
};

export const getVenueBlockedDates = async (c) => {
    try {
        const id = c.req.param('id');
        if (!id) {
            return c.json({ status: 'error', message: 'Venue ID is required' }, 400);
        }
        const { databases, databaseId, collections } = getAppwriteServices(c.env);
        let venueDoc = null;
        try {
            venueDoc = await databases.getDocument(databaseId, collections.venues, id);
        } catch {}
        const intakesMap = await readDoStore(c.env, VENUE_INTAKES_KEY, {});
        const details = extractBlockedDatesForVenue(venueDoc, intakesMap?.[id] || null);
        return c.json({
            status: 'success',
            data: details,
            dates: details.map((d) => d.date),
        }, 200);
    } catch (error) {
        console.error('getVenueBlockedDates Error:', error);
        return c.json({ status: 'error', message: error.message || 'Failed to fetch blocked dates' }, 500);
    }
};

export const updateVenueBlockedDates = async (c) => {
    try {
        const id = c.req.param('id');
        if (!id) {
            return c.json({ status: 'error', message: 'Venue ID is required' }, 400);
        }
        const body = await c.req.json().catch(() => ({}));
        const rawList = Array.isArray(body?.blockedDates) ? body.blockedDates : [];
        const normalized = normalizeBlockedDates(rawList);

        const intakesMap = await readDoStore(c.env, VENUE_INTAKES_KEY, {});
        intakesMap[id] = {
            ...(intakesMap?.[id] || {}),
            venueId: id,
            blockedDates: normalized,
            updatedAt: new Date().toISOString(),
        };
        await writeDoStore(c.env, VENUE_INTAKES_KEY, intakesMap);

        try {
            const { databases, databaseId, collections } = getAppwriteServices(c.env);
            const currentDoc = await databases.getDocument(databaseId, collections.venues, id);
            const existingPkg = parseVenuePackagesObject(currentDoc?.packages);
            await databases.updateDocument(databaseId, collections.venues, id, {
                packages: JSON.stringify({
                    ...existingPkg,
                    blockedDates: normalized,
                }),
            });
        } catch (syncErr) {
            console.warn('Appwrite packages sync for blockedDates failed:', syncErr.message);
        }

        return c.json({
            status: 'success',
            message: 'Calendar blocked dates updated',
            data: normalized,
            dates: normalized.map((d) => d.date),
        }, 200);
    } catch (error) {
        console.error('updateVenueBlockedDates Error:', error);
        return c.json({ status: 'error', message: error.message || 'Failed to update blocked dates' }, 500);
    }
};
