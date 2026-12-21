import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { readDoStore, writeDoStore } from '../utils/doStore';
import { sendPartyTicketEmail } from '../utils/emailService';

const PARTY_STORE_KEY = 'party_store_v1';

async function getPartyStore(env) {
  const data = await readDoStore(env, PARTY_STORE_KEY, { parties: [], bookings: [] });
  return {
    parties: Array.isArray(data?.parties) ? data.parties : [],
    bookings: Array.isArray(data?.bookings) ? data.bookings : [],
  };
}

async function savePartyStore(env, store) {
  return writeDoStore(env, PARTY_STORE_KEY, {
    parties: Array.isArray(store?.parties) ? store.parties : [],
    bookings: Array.isArray(store?.bookings) ? store.bookings : [],
    updatedAt: new Date().toISOString(),
  });
}

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const listParties = async (c) => {
  try {
    const store = await getPartyStore(c.env);
    return c.json({ status: 'success', data: store.parties }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to list parties' }, 500);
  }
};

export const upsertParty = async (c) => {
  try {
    const party = await c.req.json().catch(() => null);
    if (!party || !party.id || !party.title) {
      return c.json({ status: 'error', message: 'Party id and title are required' }, 400);
    }
    const store = await getPartyStore(c.env);
    const now = new Date().toISOString();
    const idx = store.parties.findIndex((p) => p.id === party.id || (party.slug && p.slug === party.slug));
    if (idx >= 0) {
      const existing = store.parties[idx];
      if (existing.hostUserId && existing.hostUserId !== party.hostUserId) {
        return c.json({ status: 'error', message: 'Only the party creator can edit this party.' }, 403);
      }
    }
    const saved = idx >= 0
      ? { ...store.parties[idx], ...party, hostUserId: store.parties[idx].hostUserId || party.hostUserId, updatedAt: now }
      : { ...party, createdAt: party.createdAt || now, updatedAt: now };

    if (idx >= 0) store.parties[idx] = saved;
    else store.parties.unshift(saved);

    await savePartyStore(c.env, store);
    return c.json({ status: 'success', data: saved }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to save party' }, 500);
  }
};

export const updateParty = async (c) => {
  try {
    const id = c.req.param('id');
    const updates = await c.req.json().catch(() => ({}));
    const store = await getPartyStore(c.env);
    const idx = store.parties.findIndex((p) => p.id === id);
    if (idx === -1) {
      return c.json({ status: 'error', message: 'Party not found' }, 404);
    }
    const updated = { ...store.parties[idx], ...updates, updatedAt: new Date().toISOString() };
    store.parties[idx] = updated;
    await savePartyStore(c.env, store);
    return c.json({ status: 'success', data: updated }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to update party' }, 500);
  }
};

export const deleteParty = async (c) => {
  try {
    const id = c.req.param('id');
    const store = await getPartyStore(c.env);
    const before = store.parties.length;
    store.parties = store.parties.filter((p) => p.id !== id);
    if (store.parties.length === before) {
      return c.json({ status: 'error', message: 'Party not found' }, 404);
    }
    await savePartyStore(c.env, store);
    return c.json({ status: 'success', message: 'Party deleted' }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to delete party' }, 500);
  }
};

export const listBookings = async (c) => {
  try {
    const partyId = c.req.query('partyId');
    const store = await getPartyStore(c.env);
    let storedBookings = store.bookings;
    if (partyId && partyId !== 'ALL') {
      storedBookings = storedBookings.filter((b) => b.partyId === partyId);
    }

    const knownCodes = new Set(storedBookings.map((b) => b.bookingCode).filter(Boolean));
    const knownTxn = new Set(storedBookings.map((b) => b.transactionId).filter(Boolean));
    const partiesById = new Map(store.parties.map((p) => [p.id, p]));
    const appwriteExtras = [];

    try {
      const { databases, databaseId } = getAppwriteServices(c.env);
      const paymentsColl = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
      const resDocs = await databases.listDocuments(databaseId, paymentsColl, [
        Query.equal('planId', 'party_ticket'),
        Query.orderDesc('paidAt'),
        Query.limit(100),
      ]);
      for (const doc of resDocs.documents || []) {
        if (partyId && partyId !== 'ALL' && doc.venueId !== partyId) continue;
        let details = {};
        try {
          details = typeof doc.billingDetails === 'string' ? JSON.parse(doc.billingDetails) : doc.billingDetails || {};
        } catch {
          details = {};
        }
        if ((details.bookingCode && knownCodes.has(details.bookingCode)) || (doc.razorpayPaymentId && knownTxn.has(doc.razorpayPaymentId))) {
          continue;
        }
        const matchedParty = partiesById.get(doc.venueId);
        const totalPaid = Number(doc.amount || 0);
        const subtotal = totalPaid > 0 ? Math.round(totalPaid / 1.18) : 0;
        const gstAmount = Math.max(0, totalPaid - subtotal);
        const hostFee = Math.round(subtotal * 0.05);
        appwriteExtras.push({
          id: doc.$id,
          bookingCode: details.bookingCode || doc.invoiceNumber || doc.$id.slice(-8).toUpperCase(),
          partyId: doc.venueId || 'unknown',
          partySlug: matchedParty?.slug || '',
          partyTitle: doc.venueName || matchedParty?.title || 'Party Pass Booking',
          partyDateLabel: matchedParty?.dateLabel || '',
          partyTimeLabel: matchedParty?.timeLabel || '',
          city: matchedParty?.city || '',
          locality: matchedParty?.locality || '',
          hostName: matchedParty?.hostName || '',
          hostType: matchedParty?.hostType || 'venue',
          guestName: details.name || doc.ownerEmail || 'Guest',
          guestPhone: details.phone || '',
          guestEmail: details.email || doc.ownerEmail || '',
          items: [{ tierId: 'appwrite', tierName: doc.planName || 'Party Passes', qty: 1, unitPrice: subtotal }],
          ticketSubtotal: subtotal,
          platformFee: hostFee,
          gstAmount,
          discountAmount: 0,
          totalPaid,
          transactionId: doc.razorpayPaymentId || doc.razorpayOrderId || '',
          receiptNumber: doc.invoiceNumber || '',
          status: doc.status === 'refunded' ? 'cancelled' : 'confirmed',
          bookedAt: doc.paidAt || doc.$createdAt,
          tickets: [],
          source: 'appwrite_payment',
        });
      }
    } catch {
      // ignore if Appwrite payments collection lookup fails
    }

    const combined = [...storedBookings, ...appwriteExtras].sort(
      (a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime()
    );
    return c.json({ status: 'success', data: combined }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to list bookings' }, 500);
  }
};

export const cancelBooking = async (c) => {
  try {
    const id = c.req.param('id');
    const store = await getPartyStore(c.env);
    const idx = store.bookings.findIndex((b) => b.id === id || b.bookingCode === id);
    if (idx === -1) return c.json({ status: 'error', message: 'Booking not found' }, 404);
    store.bookings[idx] = {
      ...store.bookings[idx],
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    };
    await savePartyStore(c.env, store);
    return c.json({ status: 'success', data: store.bookings[idx] }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to cancel booking' }, 500);
  }
};

export const toggleCheckIn = async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const ticketId = body?.ticketId;
    if (!ticketId) return c.json({ status: 'error', message: 'ticketId is required' }, 400);

    const store = await getPartyStore(c.env);
    const idx = store.bookings.findIndex((b) => b.id === id || b.bookingCode === id);
    if (idx === -1) return c.json({ status: 'error', message: 'Booking not found' }, 404);

    const booking = store.bookings[idx];
    const tickets = Array.isArray(booking.tickets)
      ? booking.tickets.map((t) =>
          t.ticketId === ticketId
            ? {
                ...t,
                checkedIn: !t.checkedIn,
                checkedInAt: !t.checkedIn ? new Date().toISOString() : undefined,
              }
            : t
        )
      : [];

    store.bookings[idx] = { ...booking, tickets };
    await savePartyStore(c.env, store);
    return c.json({ status: 'success', data: store.bookings[idx] }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to toggle check-in' }, 500);
  }
};

export const createPartyOrder = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { amountInr, bookingCode, partyId, partyTitle, guestEmail, items } = body;
    const store = await getPartyStore(c.env);

    let verifiedInr = Number(amountInr || 0);
    if (partyId) {
      const party = store.parties.find((p) => p.id === partyId);
      if (!party) {
        return c.json({ status: 'error', message: 'Party not found or no longer active.' }, 404);
      }
      if (party.bookingStatus !== 'live') {
        return c.json({ status: 'error', message: 'Ticket bookings are currently closed for this party.' }, 400);
      }
      if (party.lastBookingDate) {
        const cutoff = /^\d{4}-\d{2}-\d{2}$/.test(String(party.lastBookingDate).trim())
          ? new Date(`${party.lastBookingDate}T23:59:59+05:30`)
          : new Date(party.lastBookingDate);
        if (!Number.isNaN(cutoff.getTime()) && cutoff.getTime() < Date.now()) {
          return c.json({ status: 'error', message: 'Booking deadline has passed for this party.' }, 400);
        }
      }
      if (Array.isArray(items) && items.length > 0 && Array.isArray(party.tiers)) {
        let computed = 0;
        for (const item of items) {
          const qty = Math.max(0, parseInt(String(item.qty || 0), 10) || 0);
          if (!qty) continue;
          const tier = party.tiers.find((t) => t.id === item.tierId || t.name === item.tierName);
          if (!tier) return c.json({ status: 'error', message: 'Invalid ticket tier selected.' }, 400);
          const remaining = Math.max(0, Number(tier.totalQty || 0) - Number(tier.soldQty || 0));
          if (qty > remaining) {
            return c.json({ status: 'error', message: `Only ${remaining} pass(es) left for "${tier.name}".` }, 400);
          }
          if (tier.maxPerBooking && qty > Number(tier.maxPerBooking)) {
            return c.json({ status: 'error', message: `Max ${tier.maxPerBooking} passes allowed per booking for "${tier.name}".` }, 400);
          }
          computed += Number(tier.price || 0) * qty;
        }
        verifiedInr = computed;
      }
    }

    const totalPaise = Math.round(verifiedInr * 100);
    if (!totalPaise || totalPaise < 100) {
      return c.json({ status: 'error', message: 'Minimum payable amount for online checkout is ₹1.' }, 400);
    }
    const cleanKeyId = String(c.env.RAZORPAY_KEY_ID || '').trim();
    const cleanKeySecret = String(c.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!cleanKeyId || !cleanKeySecret) {
      return c.json({ status: 'error', message: 'Razorpay credentials are not configured.' }, 500);
    }

    const authHeader = 'Basic ' + btoa(`${cleanKeyId}:${cleanKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: totalPaise,
        currency: 'INR',
        receipt: String(bookingCode || `pty_${Date.now()}`).slice(0, 40),
        notes: {
          type: 'party_ticket',
          partyId: String(partyId || ''),
          partyTitle: String(partyTitle || '').slice(0, 80),
          guestEmail: String(guestEmail || ''),
        },
      }),
    });

    const order = await rzpRes.json().catch(() => null);
    if (!rzpRes.ok || !order?.id) {
      const baseMsg =
        order?.error?.description ||
        order?.error?.reason ||
        order?.message ||
        `Razorpay order API returned ${rzpRes.status}`;
      const rzpErrMsg =
        rzpRes.status === 401
          ? `${baseMsg} (Worker Key ID: ${cleanKeyId.slice(0, 14)}...). Verify RAZORPAY_KEY_SECRET on partydial-worker matches this Key ID.`
          : baseMsg;
      return c.json({ status: 'error', message: rzpErrMsg }, rzpRes.status >= 400 && rzpRes.status < 600 ? rzpRes.status : 500);
    }

    return c.json({ status: 'success', order, key_id: cleanKeyId }, 200);
  } catch (err) {
    const msg =
      err?.error?.description ||
      err?.message ||
      (typeof err === 'string' ? err : 'Failed to create payment order');
    return c.json({ status: 'error', message: msg }, 500);
  }
};

export const verifyAndIssuePartyTickets = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { isFreeRsvp, razorpay_order_id, razorpay_payment_id, razorpay_signature, booking } = body;

    if (!booking || !booking.guestEmail || !Array.isArray(booking.tickets) || booking.tickets.length === 0) {
      return c.json({ status: 'error', message: 'Invalid booking payload.' }, 400);
    }

    const store = await getPartyStore(c.env);
    const partyIdx = store.parties.findIndex((p) => p.id === booking.partyId);
    const targetParty = partyIdx >= 0 ? store.parties[partyIdx] : null;

    let authoritativeTotal = Number(booking.totalPaid || 0);
    if (targetParty && Array.isArray(booking.items) && booking.items.length > 0 && Array.isArray(targetParty.tiers)) {
      if (targetParty.bookingStatus !== 'live') {
        return c.json({ status: 'error', message: 'Ticket bookings are currently closed for this party.' }, 400);
      }
      let computed = 0;
      for (const item of booking.items) {
        const qty = Math.max(0, parseInt(String(item.qty || 0), 10) || 0);
        if (!qty) continue;
        const tier = targetParty.tiers.find((t) => t.id === item.tierId || t.name === item.tierName);
        if (!tier) return c.json({ status: 'error', message: 'Invalid ticket tier selected.' }, 400);
        const remaining = Math.max(0, Number(tier.totalQty || 0) - Number(tier.soldQty || 0));
        if (qty > remaining) {
          return c.json({ status: 'error', message: `Only ${remaining} pass(es) left for "${tier.name}".` }, 400);
        }
        computed += Number(tier.price || 0) * qty;
      }
      authoritativeTotal = computed;
    }

    let transactionId = 'FREE_RSVP';

    if (authoritativeTotal > 0) {
      if (isFreeRsvp || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return c.json({ status: 'error', message: 'Missing Razorpay payment verification parameters.' }, 400);
      }
      const cleanKeyId = String(c.env.RAZORPAY_KEY_ID || '').trim();
      const cleanKeySecret = String(c.env.RAZORPAY_KEY_SECRET || '').trim();
      if (!cleanKeySecret) {
        return c.json({ status: 'error', message: 'Razorpay key secret missing.' }, 500);
      }
      const expectedSign = await hmacSha256Hex(
        cleanKeySecret,
        `${razorpay_order_id}|${razorpay_payment_id}`
      );
      if (razorpay_signature !== expectedSign) {
        return c.json({ status: 'error', message: 'Payment signature verification failed.' }, 400);
      }

      const duplicate = store.bookings.find((b) => b.transactionId === razorpay_payment_id);
      if (duplicate) {
        return c.json({ status: 'error', message: 'Payment has already been used for a booking.' }, 409);
      }

      if (cleanKeyId) {
        const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`, {
          headers: { Authorization: 'Basic ' + btoa(`${cleanKeyId}:${cleanKeySecret}`) },
        });
        if (!payRes.ok) {
          return c.json({ status: 'error', message: 'Unable to verify payment status with Razorpay.' }, 400);
        }
        const payJson = await payRes.json().catch(() => ({}));
        const payStatus = String(payJson?.status || '').toLowerCase();
        if (!['captured', 'authorized'].includes(payStatus)) {
          return c.json({ status: 'error', message: `Payment not completed (status: ${payStatus}).` }, 400);
        }
      }
      transactionId = razorpay_payment_id;
    }

    const receiptNumber = `PD-PTY-${Date.now().toString().slice(-6)}`;
    const signSecret = c.env.TICKET_SIGN_SECRET || c.env.RAZORPAY_KEY_SECRET || 'partydial_ticket_secret';

    const signedTickets = await Promise.all(
      booking.tickets.map(async (t) => {
        const sig = (await hmacSha256Hex(signSecret, `${booking.bookingCode}|${t.ticketId}|${booking.partyId}`))
          .slice(0, 12)
          .toUpperCase();
        return {
          ...t,
          qrPayload: JSON.stringify({
            v: 1,
            issuer: 'PartyDial',
            code: booking.bookingCode,
            tid: t.ticketId,
            pid: booking.partyId,
            tier: t.tierName,
            guest: booking.guestName,
            sig,
          }),
        };
      })
    );

    const enrichedBooking = {
      ...booking,
      totalPaid: authoritativeTotal,
      transactionId,
      receiptNumber,
      tickets: signedTickets,
      status: 'confirmed',
      bookedAt: booking.bookedAt || new Date().toISOString(),
    };

    const bIdx = store.bookings.findIndex(
      (b) => b.id === enrichedBooking.id || (enrichedBooking.bookingCode && b.bookingCode === enrichedBooking.bookingCode)
    );
    if (bIdx >= 0) store.bookings[bIdx] = { ...store.bookings[bIdx], ...enrichedBooking };
    else store.bookings.unshift(enrichedBooking);

    // Increment tier soldQty & interestedCount on stored party
    if (partyIdx >= 0 && Array.isArray(booking.items) && Array.isArray(store.parties[partyIdx].tiers)) {
      let addedCount = 0;
      store.parties[partyIdx].tiers = store.parties[partyIdx].tiers.map((tier) => {
        const matchedItem = booking.items.find((it) => it.tierId === tier.id || it.tierName === tier.name);
        const qty = Math.max(0, parseInt(String(matchedItem?.qty || 0), 10) || 0);
        addedCount += qty;
        return {
          ...tier,
          soldQty: Math.min(Number(tier.totalQty || 0), Number(tier.soldQty || 0) + qty),
        };
      });
      store.parties[partyIdx].interestedCount = Number(store.parties[partyIdx].interestedCount || 0) + addedCount;
    }

    await savePartyStore(c.env, store);

    if (authoritativeTotal > 0) {
      try {
        const { databases, databaseId } = getAppwriteServices(c.env);
        const paymentsColl = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
        await databases.createDocument(databaseId, paymentsColl, ID.unique(), {
          razorpayOrderId: razorpay_order_id || '',
          razorpayPaymentId: razorpay_payment_id || '',
          venueId: booking.partyId || '',
          venueName: booking.partyTitle || 'Party Ticket',
          ownerEmail: booking.guestEmail || '',
          planId: 'party_ticket',
          planName: `Party Passes (${signedTickets.length})`,
          amount: Math.round(authoritativeTotal),
          currency: 'INR',
          method: 'razorpay',
          status: 'captured',
          paidAt: new Date().toISOString(),
          invoiceNumber: receiptNumber,
          billingDetails: JSON.stringify({
            name: booking.guestName,
            email: booking.guestEmail,
            phone: booking.guestPhone,
            bookingCode: booking.bookingCode,
          }),
          couponUsed: booking.promoCode || '',
          invoiceFileId: '',
        });
      } catch {
        // non-fatal
      }
    }

    let emailSent = false;
    if (booking.guestEmail) {
      try {
        await sendPartyTicketEmail(c.env, booking.guestEmail, enrichedBooking);
        emailSent = true;
      } catch {}
    }

    return c.json({
      status: 'success',
      verified: true,
      transactionId,
      receiptNumber,
      emailSent,
      tickets: signedTickets,
    }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to verify booking' }, 500);
  }
};
