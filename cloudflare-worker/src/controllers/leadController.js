import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { isVenueEligible } from '../utils/paxMatcher';
import {
  parseGuestsValue,
  isWeddingCategoryLead,
  isBelow100Plan,
  checkSubscriptionEligibility,
  dispatchAutoLeadBatch,
  getAutoDistStore,
  fetchAllVenuesFromAppwrite,
} from '../utils/leadDistribution';
import { sendBulkLeadNotificationEmail, sendLeadNotificationEmail } from '../utils/emailService';

function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export const distributeLeads = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { leads, pincode, employeeId } = body;
    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return c.json({ status: 'error', message: 'No leads provided' }, 400);
    }

    const { users, databases, databaseId, collections } = getAppwriteServices(c.env);
    let targetEmployees = [];

    if (employeeId) {
      try {
        targetEmployees = [await users.get(employeeId)];
      } catch {
        return c.json({ status: 'error', message: 'Employee not found' }, 404);
      }
    } else {
      if (!pincode) return c.json({ status: 'error', message: 'Pincode is required' }, 400);
      const userList = await users.list([Query.limit(100)]);
      targetEmployees = userList.users.filter((user) => {
        const prefs = user.prefs || {};
        return ['BDE', 'Sales', 'Manager', 'BDM', 'Sales Head', 'Sales Manager', 'Sales Executive'].includes(prefs.role) &&
          prefs.pincode === pincode &&
          prefs.status === 'Active';
      });
    }

    if (targetEmployees.length === 0) {
      return c.json({ status: 'error', message: 'No active employees found' }, 404);
    }

    const distributedResults = [];
    for (let i = 0; i < leads.length; i += 1) {
      const leadData = leads[i];
      const targetEmployee = targetEmployees[i % targetEmployees.length];
      const guestsCount = parseGuestsValue(leadData.pax || leadData.guests || 0);
      const cleanPhone = String(leadData.phone || '').replace(/[^0-9+]/g, '').slice(0, 20);

      const doc = await databases.createDocument(databaseId, collections.leads, ID.unique(), {
        venueId: targetEmployee.$id,
        assignedToType: 'employee',
        employeeName: targetEmployee.name,
        name: leadData.name || '',
        phone: cleanPhone,
        email: leadData.email || '',
        eventType: leadData.eventType || 'Event',
        guests: guestsCount,
        eventDate: leadData.eventDate || '',
        pincode: pincode || '',
        notes: `${leadData.notes || ''} | Bulk Lead`,
        status: 'New',
        distributedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });

      distributedResults.push({ leadId: doc.$id, assignedTo: targetEmployee.name, status: doc.status });
    }
    return c.json({ status: 'success', data: distributedResults }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getDistributionLogs = async (c) => {
  try {
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const distColl = c.env.APPWRITE_LEAD_DISTRIBUTIONS_COLLECTION_ID || 'lead_distributions';
    try {
      const distRes = await databases.listDocuments(databaseId, distColl, [
        Query.orderDesc('$createdAt'),
        Query.limit(100),
      ]);
      if (distRes.documents && distRes.documents.length > 0) {
        return c.json({ status: 'success', data: distRes.documents }, 200);
      }
    } catch {}

    const result = await databases.listDocuments(databaseId, collections.leads, [
      Query.orderDesc('$createdAt'),
      Query.limit(150),
    ]);
    const logs = result.documents.filter((d) => d.isBulk || (d.notes && (d.notes.includes('Bulk Lead') || d.notes.includes('GSheet Sync'))));
    return c.json({ status: 'success', data: logs }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getLeadsForUser = async (c) => {
  try {
    const userId = c.req.param('userId');
    const { users, databases, databaseId, collections } = getAppwriteServices(c.env);

    let userEmail = '';
    let userPhoneDigits = '';
    try {
      const u = await users.get(userId);
      userEmail = String(u?.email || '').trim().toLowerCase();
      userPhoneDigits = String(u?.phone || '').replace(/\D/g, '').slice(-10);
    } catch {}

    const result = await databases.listDocuments(databaseId, collections.leads, [
      Query.orderDesc('$createdAt'),
      Query.limit(500),
    ]);

    const matched = (result.documents || []).filter((doc) => {
      if (doc.venueId === userId) return true;
      if (doc.notes && doc.notes.includes(`UserID: ${userId}`)) return true;
      if (userEmail && String(doc.email || '').trim().toLowerCase() === userEmail) return true;
      if (userPhoneDigits && String(doc.phone || '').replace(/\D/g, '').slice(-10) === userPhoneDigits) return true;
      return false;
    });

    return c.json({ status: 'success', data: matched, total: matched.length }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const distributeLeadsToVenues = async (c, overridePayload = null) => {
  try {
    const body = overridePayload || (await c.req.json().catch(() => ({})));
    const { leads, pincode: filterPincode } = body;
    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return c.json({ status: 'error', message: 'No leads provided' }, 400);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const allVenues = await fetchAllVenuesFromAppwrite(c.env);
    const activeVenues = allVenues.filter((v) => checkSubscriptionEligibility(v).isEligible);

    const results = [];
    let distributed = 0;

    for (const leadData of leads) {
      const leadPincode = String(leadData.pincode || filterPincode || '').trim();
      const guestsCount = parseGuestsValue(leadData.pax || leadData.guests || 0);
      if (!leadPincode) continue;

      const targetVenues = activeVenues.filter((v) => {
        if (isBelow100Plan(v) && (isWeddingCategoryLead(leadData.eventType) || guestsCount > 100)) {
          return false;
        }
        const venuePincodes = String(v.pincode || '').split(',').map((p) => p.trim()).filter(Boolean);
        if (!venuePincodes.includes(leadPincode)) return false;
        return isVenueEligible(v.capacity, leadData.pax || leadData.guests || guestsCount);
      });

      if (targetVenues.length > 0) {
        const targetVenue = targetVenues[distributed % targetVenues.length];
        await databases.createDocument(databaseId, collections.leads, ID.unique(), {
          venueId: targetVenue.$id,
          name: leadData.name || '',
          phone: String(leadData.phone || ''),
          email: leadData.email || '',
          eventType: leadData.eventType || 'Event',
          guests: guestsCount,
          pincode: leadPincode,
          notes: `GSheet Sync | Event Date: ${leadData.eventDate || 'N/A'} | Pin: ${leadPincode}`,
          status: 'New',
          createdAt: new Date().toISOString(),
        });
        distributed += 1;
        results.push({ lead: leadData.name, assignedTo: targetVenue.venueName });
      } else {
        await databases.createDocument(databaseId, collections.leads, ID.unique(), {
          venueId: 'BROADCAST',
          name: leadData.name || '',
          phone: String(leadData.phone || ''),
          email: leadData.email || '',
          eventType: leadData.eventType || 'Event',
          guests: guestsCount,
          pincode: leadPincode,
          notes: `GSheet Sync (Unmatched) | Event Date: ${leadData.eventDate || 'N/A'} | Pin: ${leadPincode}`,
          status: 'New',
          createdAt: new Date().toISOString(),
        });
      }
    }
    return c.json({ status: 'success', distributed, data: results }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const distributeLeadsManualVenues = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { leads, venueIds } = body;
    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return c.json({ status: 'error', message: 'No leads provided' }, 400);
    }
    if (!venueIds || !Array.isArray(venueIds) || venueIds.length === 0) {
      return c.json({ status: 'error', message: 'No venues selected' }, 400);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const targetVenues = [];
    for (const vId of venueIds) {
      try {
        const venueDoc = await databases.getDocument(databaseId, collections.venues, vId);
        if (venueDoc) targetVenues.push(venueDoc);
      } catch {}
    }

    if (targetVenues.length === 0) {
      return c.json({ status: 'error', message: 'None of the selected venues could be found' }, 404);
    }

    const stats = { distributed: 0, skipped: 0 };
    const results = [];
    const venueCounts = new Map();

    for (const leadData of leads) {
      const cleanPhone = String(leadData.phone || '').trim();
      if (!cleanPhone) {
        stats.skipped += 1;
        continue;
      }

      const guestsCount = parseGuestsValue(leadData.pax || leadData.guests || 0);
      for (const targetVenue of targetVenues) {
        try {
          const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
          const existing = await databases.listDocuments(databaseId, collections.leads, [
            Query.equal('venueId', targetVenue.$id),
            Query.equal('phone', cleanPhone),
            Query.greaterThan('$createdAt', yesterday),
            Query.limit(1),
          ]);
          if (existing.total > 0) continue;

          await databases.createDocument(databaseId, collections.leads, ID.unique(), {
            venueId: targetVenue.$id,
            name: leadData.name || '',
            phone: cleanPhone,
            email: leadData.email || '',
            eventType: leadData.eventType || 'Event',
            guests: guestsCount,
            pincode: String(leadData.pincode || ''),
            notes: `MANUAL DISTRIBUTION | Distributed to ${targetVenue.venueName} | Event Date: ${leadData.eventDate || 'N/A'} | City: ${leadData.city || 'N/A'} | Pin: ${leadData.pincode || 'N/A'} | ${leadData.notes || ''}`,
            status: 'New',
            createdAt: new Date().toISOString(),
          });
          stats.distributed += 1;
          results.push({ lead: leadData.name, venue: targetVenue.venueName });
          venueCounts.set(targetVenue.$id, {
            venue: targetVenue,
            count: (venueCounts.get(targetVenue.$id)?.count || 0) + 1,
          });
        } catch {}
      }
    }

    for (const { venue, count } of venueCounts.values()) {
      const emailTo = venue.contactEmail || venue.ownerEmail || venue.email;
      if (emailTo && count > 1) {
        sendBulkLeadNotificationEmail(c.env, emailTo, venue.venueName, count).catch(() => {});
      }
    }

    return c.json({
      status: 'success',
      message: `Distributed ${leads.length} leads to ${targetVenues.length} venues. (Total assignments: ${stats.distributed}, Skipped: ${stats.skipped})`,
      data: results,
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const syncGoogleSheetLeads = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { sheetUrl, pincodeFilter } = body;
    if (!sheetUrl) return c.json({ status: 'error', message: 'Sheet URL required' }, 400);

    let fetchUrl = sheetUrl.trim();
    if (fetchUrl.includes('docs.google.com/spreadsheets') && !fetchUrl.includes('/export')) {
      const sheetId = fetchUrl.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1];
      if (sheetId) fetchUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
    }

    const response = await fetch(fetchUrl);
    if (!response.ok) {
      return c.json({ status: 'error', message: `Failed to fetch Google Sheet (${response.status})` }, 400);
    }

    const csvData = await response.text();
    const lines = csvData.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length <= 1) return c.json({ status: 'success', data: [] }, 200);

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const leads = lines
      .slice(1)
      .map((line) => {
        const values = parseCsvLine(line);
        const lead = {};
        headers.forEach((h, i) => {
          const val = (values[i] || '').replace(/^"|"$/g, '').trim();
          if (h.includes('name')) lead.name = val;
          else if (h.includes('phone') || h.includes('mobile') || h.includes('contact')) lead.phone = val;
          else if (h.includes('email')) lead.email = val;
          else if (h.includes('pax') || h.includes('guest')) lead.pax = val;
          else if (h.includes('pincode') || h === 'pin') lead.pincode = val;
          else if (h.includes('event') && !h.includes('date')) lead.eventType = val;
          else if (h.includes('date')) lead.eventDate = val;
        });
        return lead;
      })
      .filter((l) => l.name && l.phone);

    const filteredLeads = pincodeFilter
      ? leads.filter((l) => String(l.pincode || '').trim() === String(pincodeFilter).trim())
      : leads;

    return distributeLeadsToVenues(c, { leads: filteredLeads, pincode: pincodeFilter });
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const processPublicInquiry = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const {
      name,
      email,
      number,
      phone,
      eventType,
      guestCapacity,
      guestCount,
      guests,
      pincode,
      pincodes,
      locations,
      eventDate,
      eventDetails,
      notes,
      leadSource: customLeadSource,
      city,
      location: customLocation,
      budget,
      estimatedBudget,
    } = body;

    const rawPhone = phone || number;
    const rawGuests =
      guests !== undefined && guests !== null && guests !== ''
        ? guests
        : guestCount !== undefined && guestCount !== null && guestCount !== ''
          ? guestCount
          : guestCapacity;

    const locArray = Array.isArray(locations) ? locations : locations ? [locations] : [];
    const pinArray = Array.isArray(pincodes) ? pincodes : pincodes ? [pincodes] : [];
    const rawLocation =
      customLocation ||
      pincode ||
      (locArray.length > 0 ? locArray.join(', ') : '') ||
      (pinArray.length > 0 ? pinArray.join(', ') : '');

    if (!name || !rawPhone || !eventType || rawGuests === undefined || rawGuests === null || rawGuests === '' || !rawLocation) {
      return c.json(
        { status: 'error', message: 'Missing required fields: name, phone/number, eventType, guests, and location/pincode' },
        400
      );
    }

    const locationInput = String(rawLocation).trim();
    const pinMatch = locationInput.match(/\b\d{6}\b/);
    const leadPincode = pinMatch ? pinMatch[0] : /^\d{6}$/.test(locationInput) ? locationInput : '';
    const cleanPhone = String(rawPhone).replace(/[^0-9]/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      return c.json({ status: 'error', message: 'Please provide a valid 10-digit mobile number' }, 400);
    }

    const requestedGuests = parseGuestsValue(rawGuests);
    const finalLeadSource = customLeadSource || 'Website Inquiry';
    const extraNotes = notes || eventDetails || '';
    const notesStr = `${finalLeadSource} | Event Date: ${eventDate || 'N/A'} | Location: ${locationInput} | Guests: ${requestedGuests}${extraNotes ? ` | ${extraNotes}` : ''}`;

    const distributionResult = await dispatchAutoLeadBatch(c.env, {
      name,
      phone: cleanPhone,
      email: email || '',
      eventType,
      guests: requestedGuests,
      eventDate: eventDate || '',
      budget: budget || estimatedBudget || '',
      city: city || '',
      location: locationInput,
      locations: locArray.length > 0 ? locArray : [locationInput],
      pincode: leadPincode,
      pincodes: pinArray.length > 0 ? pinArray : leadPincode ? [leadPincode] : [],
      notes: notesStr,
      leadSource: finalLeadSource,
    });

    if (c.env.ADMIN_EMAIL) {
      sendLeadNotificationEmail(c.env, c.env.ADMIN_EMAIL, {
        name,
        phone: cleanPhone,
        eventType,
        guests: requestedGuests,
        eventDate,
      }).catch(() => {});
    }

    if (distributionResult.status === 'unmatched') {
      return c.json({
        status: 'success',
        message: 'Inquiry received. We are matching you with our verified partners shortly.',
        matchCount: 0,
        inquiryId: distributionResult.inquiryId,
        distributionStatus: 'Unmatched',
      }, 200);
    }

    return c.json({
      status: 'success',
      message: `Lead distributed to ${distributionResult.matchCount} matching partner venue(s).`,
      matchCount: distributionResult.matchCount,
      eligibleVenues: distributionResult.eligibleVenues,
      inquiryId: distributionResult.inquiryId,
      distributionStatus: 'Distributed',
    }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Internal server failure' }, 500);
  }
};

export const checkLocationCapacity = async (c) => {
  try {
    const location = c.req.query('location') || '';
    const pincode = c.req.query('pincode') || '';
    const requestedGuests = parseInt(c.req.query('guests') || '0', 10) || 0;
    const locationQuery = (location || pincode || '').trim();

    if (!locationQuery && !requestedGuests) {
      return c.json({ status: 'success', maxCapacity: 7000, hasCapacity: true }, 200);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const venueResult = await databases.listDocuments(databaseId, collections.venues, [
      Query.equal('isVerified', true),
      Query.equal('status', 'active'),
      Query.limit(1000),
    ]);

    const allPins = locationQuery.match(/\b\d{6}\b/g) || [];
    if (pincode && /^\d{6}$/.test(pincode.trim())) allPins.push(pincode.trim());
    const pinSet = new Set(allPins);

    const terms = locationQuery
      .split(/[,;|]+/)
      .map((t) => t.replace(/\b\d{6}\b/g, '').replace(/[-–—]/g, ' ').trim().toLowerCase())
      .filter((t) => t.length >= 2);

    const matchedVenues = (venueResult.documents || []).filter((v) => {
      const vPin = String(v.pincode || '').trim();
      const vCity = String(v.city || '').toLowerCase();
      const vLandmark = String(v.landmark || '').toLowerCase();
      const vName = String(v.venueName || v.name || '').toLowerCase();
      if (vPin && pinSet.has(vPin)) return true;
      return terms.some((t) => vCity.includes(t) || vLandmark.includes(t) || vName.includes(t));
    });

    const pool = matchedVenues.length > 0 ? matchedVenues : venueResult.documents || [];
    const capacities = pool.map((v) => parseInt(v.capacity, 10) || 0).filter((n) => n > 0);
    const maxCap = capacities.length > 0 ? Math.max(...capacities) : 7000;
    const hasCapacity = requestedGuests <= maxCap;

    return c.json({
      status: 'success',
      location: locationQuery,
      isLocationSpecific: matchedVenues.length > 0,
      venuesCount: pool.length,
      maxCapacity: maxCap,
      requestedGuests,
      hasCapacity,
      message: hasCapacity
        ? 'Capacity available'
        : `Maximum available capacity in this location is ${maxCap.toLocaleString('en-IN')} guests.`,
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const submitGeneralInquiry = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const {
      userId,
      customerName,
      customerEmail = '',
      customerPhone,
      eventType,
      guestCapacity,
      eventDate,
      budget = '',
      selectedPincodes = [],
      requirementNotes = '',
    } = body;

    if (!userId || !customerName || !customerPhone || !eventType || !guestCapacity || !eventDate) {
      return c.json({ status: 'error', message: 'Missing required inquiry fields.' }, 400);
    }

    const validPincodes = Array.isArray(selectedPincodes)
      ? [...new Set(selectedPincodes.map((p) => String(p).trim()).filter((p) => /^\d{6}$/.test(p)))]
      : [];
    if (validPincodes.length === 0) {
      return c.json({ status: 'error', message: 'Please select at least one valid 6-digit pincode.' }, 400);
    }

    const inquiryId = `INQ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const createdAt = new Date().toISOString();
    const parsedGuests = parseGuestsValue(guestCapacity);
    const notesText = `InquiryID: ${inquiryId} | Type: general | UserID: ${userId} | Date: ${eventDate} | Budget: ${budget || 'Any'} | Pincodes: ${validPincodes.join(', ')}${requirementNotes ? ` | Notes: ${requirementNotes}` : ''}`;

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    await databases.createDocument(databaseId, collections.leads, ID.unique(), {
      venueId: 'general_inquiry',
      name: customerName,
      phone: customerPhone,
      email: customerEmail || '',
      eventType,
      guests: parsedGuests,
      notes: notesText,
      status: 'New',
      createdAt,
    });

    const store = await getAutoDistStore(c.env);
    let distributedCount = 0;
    let autoBatchId = '';
    let set1Venues = [];

    if (store.policy.autoModeEnabled !== false) {
      const batchRes = await dispatchAutoLeadBatch(c.env, {
        inquiryId,
        name: customerName,
        phone: customerPhone,
        email: customerEmail || '',
        eventType,
        guests: parsedGuests,
        eventDate,
        budget: budget || '',
        city: body.city || '',
        location: validPincodes.join(', '),
        locations: validPincodes,
        pincode: validPincodes[0] || '',
        pincodes: validPincodes,
        notes: notesText,
        leadSource: 'General Inquiry',
      });
      distributedCount = batchRes.matchCount || 0;
      autoBatchId = batchRes.batchId || '';
      set1Venues = batchRes.eligibleVenues || [];
    }

    return c.json({
      status: 'success',
      inquiryId,
      batchId: autoBatchId,
      inquiryType: 'general',
      matchedVenuesCount: distributedCount,
      set1Venues,
      eventType,
      guestCapacity,
      eventDate,
      budget,
      selectedPincodes: validPincodes,
      customerName,
      customerEmail,
      customerPhone,
      requirementNotes,
      createdAt,
    }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const submitDedicatedInquiry = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const {
      userId,
      targetVenueId,
      venueName = '',
      venueSlug = '',
      customerName,
      customerEmail = '',
      customerPhone,
      eventType,
      guestCount,
      eventDate,
      requirementNotes = '',
      sourceUrl = '',
    } = body;

    if (!userId || !targetVenueId || !customerName || !customerPhone || !eventType || !guestCount || !eventDate) {
      return c.json({ status: 'error', message: 'Missing required dedicated inquiry fields.' }, 400);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    let resolvedVenueName = venueName;
    let venuePincode = '';
    try {
      const venueDoc = await databases.getDocument(databaseId, collections.venues, targetVenueId);
      const eligibility = checkSubscriptionEligibility(venueDoc);
      if (!eligibility.isEligible) {
        return c.json({
          status: 'error',
          message: 'This venue is not currently eligible to receive direct leads. Please submit a General Inquiry instead.',
        }, 403);
      }
      resolvedVenueName = venueDoc.name || venueDoc.venueName || venueName;
      venuePincode = venueDoc.pincode || '';
    } catch (venueErr) {
      return c.json(
        { status: 'error', message: 'Target venue could not be found.' },
        venueErr?.code === 404 ? 404 : 400
      );
    }

    const inquiryId = `VEN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const createdAt = new Date().toISOString();

    await databases.createDocument(databaseId, collections.leads, ID.unique(), {
      venueId: targetVenueId,
      name: customerName,
      phone: customerPhone,
      email: customerEmail || '',
      eventType,
      guests: parseInt(String(guestCount), 10) || 0,
      notes: `InquiryID: ${inquiryId} | Type: venue_specific | UserID: ${userId} | Venue: ${resolvedVenueName} | Date: ${eventDate}${venuePincode ? ` | Pincode: ${venuePincode}` : ''}${requirementNotes ? ` | Notes: ${requirementNotes}` : ''}`,
      status: 'New',
      createdAt,
    });

    return c.json({
      status: 'success',
      inquiryId,
      inquiryType: 'venue_specific',
      targetVenueId,
      venueName: resolvedVenueName,
      venueSlug,
      eventType,
      guestCount,
      eventDate,
      customerName,
      customerEmail,
      customerPhone,
      requirementNotes,
      sourceUrl,
      createdAt,
    }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updateLeadStatus = async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const { status, name, email, phone, eventType, notes, priority, city, venueId } = body;
    if (!id) return c.json({ status: 'error', message: 'Lead ID is required.' }, 400);

    const patch = {};
    if (status !== undefined) patch.status = String(status);
    if (name !== undefined) patch.name = String(name);
    if (email !== undefined) patch.email = String(email);
    if (phone !== undefined) patch.phone = String(phone);
    if (eventType !== undefined) patch.eventType = String(eventType);
    if (notes !== undefined) patch.notes = String(notes);
    if (priority !== undefined) patch.priority = String(priority);
    if (city !== undefined) patch.city = String(city);
    if (venueId !== undefined) patch.venueId = String(venueId);

    if (Object.keys(patch).length === 0) {
      return c.json({ status: 'error', message: 'No fields provided to update.' }, 400);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const updated = await databases.updateDocument(databaseId, collections.leads, id, patch);
    return c.json({ status: 'success', data: updated }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, error.code && error.code < 600 ? error.code : 500);
  }
};

export const savePartnerEnquiry = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const { name, phone, email, plan, venueName, city, pincode, guestCapacity } = body;

    const result = await databases.createDocument(databaseId, collections.leads, ID.unique(), {
      venueId: 'PARTNER_ENQUIRY',
      name: name || '',
      phone: phone || '',
      email: email || '',
      eventType: 'Partner Onboarding',
      guests: parseInt(guestCapacity, 10) || 0,
      notes: `Plan: ${plan || 'N/A'} | Venue: ${venueName || 'N/A'} | City: ${city || 'N/A'} | Pin: ${pincode || 'N/A'} | Source: Price Page Lead`,
      status: 'New',
      createdAt: new Date().toISOString(),
    });
    return c.json({ status: 'success', data: result }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getPriceLeads = async (c) => {
  try {
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const result = await databases.listDocuments(databaseId, collections.leads, [
      Query.orderDesc('$createdAt'),
      Query.limit(200),
    ]);
    const partnerLeads = (result.documents || []).filter(
      (d) =>
        d.venueId === 'PARTNER_ENQUIRY' ||
        d.source === 'Price Page Lead' ||
        (d.notes && d.notes.includes('Source: Price Page Lead'))
    );
    return c.json({ status: 'success', results: partnerLeads.length, data: partnerLeads }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getVenueLeadsForAdmin = async (c) => {
  try {
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const [result, venuesResult] = await Promise.all([
      databases.listDocuments(databaseId, collections.leads, [Query.orderDesc('$createdAt'), Query.limit(500)]),
      databases.listDocuments(databaseId, collections.venues, [Query.limit(1000)]),
    ]);

    const venueMap = {};
    (venuesResult.documents || []).forEach((v) => {
      venueMap[v.$id] = v.venueName || v.name || 'Unnamed Venue';
    });

    const mappedLeads = (result.documents || [])
      .filter((l) => l.venueId !== 'PARTNER_ENQUIRY')
      .map((l) => {
        let extractedDate = l.eventDate;
        let extractedPin = l.pincode;
        if (l.notes) {
          if (!extractedDate) {
            const dateMatch = l.notes.match(/Event Date:\s*([^|]+)/i);
            if (dateMatch) extractedDate = dateMatch[1].trim();
          }
          if (!extractedPin) {
            const pinMatch = l.notes.match(/(?:Pin|Pincode):\s*(\d{6})/i) || l.notes.match(/\| (\d{6}) \|/);
            if (pinMatch) extractedPin = pinMatch[1];
          }
        }
        return {
          ...l,
          eventDate: extractedDate,
          pincode: extractedPin,
          assignedVenue: venueMap[l.venueId] || (l.venueId === 'BROADCAST' ? 'Broadcast' : 'Unknown Venue'),
        };
      });

    return c.json({ status: 'success', results: mappedLeads.length, data: mappedLeads }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const redistributeOldLeads = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const dryRun = body?.dryRun === true || c.req.query('dryRun') === 'true';

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const [leadsResult, allVenues] = await Promise.all([
      databases.listDocuments(databaseId, collections.leads, [Query.orderDesc('$createdAt'), Query.limit(500)]),
      fetchAllVenuesFromAppwrite(c.env),
    ]);

    const candidateLeads = (leadsResult.documents || []).filter((l) => !l.venueId || l.venueId === 'BROADCAST');
    const activeVenues = allVenues.filter((v) => checkSubscriptionEligibility(v).isEligible);

    const stats = { evaluated: 0, matched: 0, skipped: 0, noVenue: 0, dryRun };
    const results = [];

    for (const lead of candidateLeads) {
      stats.evaluated += 1;
      let leadPincode = String(lead.pincode || '').trim();
      if (!leadPincode && lead.notes) {
        const m = lead.notes.match(/Pin[code]*[:\s]+(\d{5,6})/i);
        if (m) leadPincode = m[1].trim();
      }
      const guestsNum = parseInt(lead.guests, 10) || 0;
      if (!leadPincode || guestsNum === 0) {
        stats.skipped += 1;
        continue;
      }

      const matchingVenues = activeVenues.filter((v) => {
        if (isBelow100Plan(v) && (isWeddingCategoryLead(lead.eventType) || guestsNum > 100)) return false;
        const venuePincodes = String(v.pincode || '').split(',').map((p) => p.trim()).filter(Boolean);
        return venuePincodes.includes(leadPincode) && isVenueEligible(v.capacity, String(guestsNum));
      });

      if (matchingVenues.length === 0) {
        stats.noVenue += 1;
        continue;
      }

      const finalVenues = matchingVenues.slice(0, 5);
      const assignedNames = [];
      if (!dryRun) {
        for (const v of finalVenues) {
          try {
            await databases.createDocument(databaseId, collections.leads, ID.unique(), {
              venueId: v.$id,
              name: lead.name || '',
              phone: lead.phone || '',
              email: lead.email || '',
              eventType: lead.eventType || 'Event',
              guests: guestsNum,
              pincode: leadPincode,
              notes: `${lead.notes || ''} | Redistributed to ${v.venueName || v.$id}`,
              status: 'New',
              createdAt: new Date().toISOString(),
            });
            assignedNames.push(v.venueName || v.$id);
          } catch {}
        }
      } else {
        finalVenues.forEach((v) => assignedNames.push(v.venueName || v.$id));
      }
      stats.matched += 1;
      results.push({ leadId: lead.$id, name: lead.name, assignedTo: assignedNames });
    }

    return c.json({ status: 'success', message: 'Redistribution complete', stats, data: results }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
