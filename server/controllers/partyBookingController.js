const Razorpay = require('razorpay');
const crypto = require('crypto');
const { databases, DATABASE_ID } = require('../config/appwrite');
const { ID, Query } = require('node-appwrite');
const { generatePartyTicketArtifacts } = require('../utils/partyTicketGenerator');
const { sendPartyTicketEmail } = require('../utils/emailService');
const partyStore = require('../utils/partyStore');

const PAYMENTS_COLLECTION_ID = process.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

/**
 * Create a Razorpay order for party ticket checkout.
 */
exports.createPartyOrder = async (req, res) => {
  try {
    const { amountInr, bookingCode, partyId, partyTitle, guestEmail, items } = req.body;

    let verifiedInr = Number(amountInr || 0);
    if (partyId) {
      const party = partyStore.listParties().find((p) => p.id === partyId);
      if (!party) {
        return res.status(404).json({ status: 'error', message: 'Party not found.' });
      }
      if (party.bookingStatus !== 'live') {
        return res.status(400).json({ status: 'error', message: 'Ticket bookings are currently closed for this party.' });
      }
      if (party.lastBookingDate && new Date(party.lastBookingDate).getTime() < Date.now()) {
        return res.status(400).json({ status: 'error', message: 'Booking deadline has passed for this party.' });
      }
      if (Array.isArray(items) && items.length > 0 && Array.isArray(party.tiers)) {
        let computed = 0;
        for (const item of items) {
          const qty = Math.max(0, parseInt(String(item.qty || 0), 10) || 0);
          if (!qty) continue;
          const tier = party.tiers.find((t) => t.id === item.tierId || t.name === item.tierName);
          if (!tier) {
            return res.status(400).json({ status: 'error', message: `Invalid ticket tier selected.` });
          }
          const remaining = Math.max(0, Number(tier.totalQty || 0) - Number(tier.soldQty || 0));
          if (qty > remaining) {
            return res.status(400).json({ status: 'error', message: `Only ${remaining} passes left in ${tier.name}.` });
          }
          if (tier.maxPerBooking && qty > Number(tier.maxPerBooking)) {
            return res.status(400).json({ status: 'error', message: `Maximum ${tier.maxPerBooking} passes allowed per booking for ${tier.name}.` });
          }
          computed += Number(tier.price || 0) * qty;
        }
        const gstAmount = computed > 0 ? Math.round(computed * 0.18) : 0;
        verifiedInr = computed + gstAmount;
      }
    }

    const totalPaise = Math.round(verifiedInr * 100);

    if (!totalPaise || totalPaise < 100) {
      return res.status(400).json({
        status: 'error',
        message: 'Minimum payable amount for online checkout is ₹1.',
      });
    }

    if (!razorpay) {
      return res.status(500).json({
        status: 'error',
        message: 'Razorpay credentials are not configured on the server.',
      });
    }

    const order = await razorpay.orders.create({
      amount: totalPaise,
      currency: 'INR',
      receipt: (bookingCode || `pty_${Date.now()}`).slice(0, 40),
      notes: {
        type: 'party_ticket',
        partyId: String(partyId || ''),
        partyTitle: String(partyTitle || '').slice(0, 80),
        guestEmail: String(guestEmail || ''),
      },
    });

    return res.status(200).json({
      status: 'success',
      order,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Create Party Razorpay Order Error:', error);
    const msg = error?.error?.description || error?.message || 'Failed to create payment order';
    return res.status(500).json({ status: 'error', message: msg });
  }
};

/**
 * Verify Razorpay signature (or accept free RSVP), sign genuine QR tokens,
 * generate PDF ticket + receipt, and email it with inline QR codes + PDF attachment.
 */
exports.verifyAndIssuePartyTickets = async (req, res) => {
  try {
    const {
      isFreeRsvp,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      booking,
    } = req.body;

    if (!booking || !booking.guestEmail || !Array.isArray(booking.tickets) || booking.tickets.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid booking payload. Attendee email and tickets are required.',
      });
    }

    // Server-side party, tier pricing, capacity & deadline verification
    let serverExpectedTotal = Number(booking.totalPaid || 0);
    if (booking.partyId) {
      const party = partyStore.listParties().find((p) => p.id === booking.partyId);
      if (!party) {
        return res.status(404).json({ status: 'error', message: 'Party listing not found.' });
      }
      if (party.bookingStatus !== 'live') {
        return res.status(400).json({ status: 'error', message: 'Bookings are closed for this event.' });
      }
      if (party.lastBookingDate && new Date(party.lastBookingDate).getTime() < Date.now()) {
        return res.status(400).json({ status: 'error', message: 'Booking deadline has passed for this event.' });
      }

      if (Array.isArray(party.tiers) && party.tiers.length > 0) {
        const qtyByTier = {};
        if (Array.isArray(booking.items) && booking.items.length > 0) {
          for (const item of booking.items) {
            const q = Math.max(0, parseInt(String(item.qty || 0), 10) || 0);
            if (!q) continue;
            const tier = party.tiers.find((t) => t.id === item.tierId || t.name === item.tierName);
            if (!tier) {
              return res.status(400).json({ status: 'error', message: 'Selected ticket tier does not exist.' });
            }
            qtyByTier[tier.id] = (qtyByTier[tier.id] || 0) + q;
          }
        } else {
          for (const tkt of booking.tickets) {
            const tier = party.tiers.find((t) => t.id === tkt.tierId || t.name === tkt.tierName);
            if (!tier) {
              return res.status(400).json({ status: 'error', message: 'Selected ticket tier does not exist.' });
            }
            qtyByTier[tier.id] = (qtyByTier[tier.id] || 0) + 1;
          }
        }

        let computedTotal = 0;
        for (const [tierId, qty] of Object.entries(qtyByTier)) {
          const tier = party.tiers.find((t) => t.id === tierId);
          const remaining = Math.max(0, Number(tier.totalQty || 0) - Number(tier.soldQty || 0));
          if (qty > remaining) {
            return res.status(400).json({ status: 'error', message: `Not enough passes available for ${tier.name}.` });
          }
          if (tier.maxPerBooking && qty > Number(tier.maxPerBooking)) {
            return res.status(400).json({ status: 'error', message: `Exceeds per-booking limit for ${tier.name}.` });
          }
          computedTotal += Number(tier.price || 0) * Number(qty);
        }
        serverExpectedTotal = computedTotal;
      }
    }

    const totalPaid = serverExpectedTotal;
    let transactionId = 'FREE_RSVP';

    if (totalPaid > 0) {
      if (isFreeRsvp) {
        return res.status(400).json({
          status: 'error',
          message: 'Free RSVP is not permitted for paid ticket tiers.',
        });
      }
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
          status: 'error',
          message: 'Missing Razorpay payment verification parameters.',
        });
      }

      if (!process.env.RAZORPAY_KEY_SECRET || !razorpay) {
        return res.status(500).json({
          status: 'error',
          message: 'Razorpay key secret is not configured on the server.',
        });
      }

      const expectedSign = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (razorpay_signature !== expectedSign) {
        return res.status(400).json({
          status: 'error',
          message: 'Payment signature verification failed.',
        });
      }

      // Replay check in local booking store
      const alreadyUsed = partyStore
        .listBookings()
        .some((b) => b.transactionId && b.transactionId === razorpay_payment_id);
      if (alreadyUsed) {
        return res.status(409).json({
          status: 'error',
          message: 'This payment has already been used for a booking.',
        });
      }

      const paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
      if (
        !paymentDetails ||
        !['captured', 'authorized'].includes(String(paymentDetails.status || '').toLowerCase()) ||
        (paymentDetails.order_id && paymentDetails.order_id !== razorpay_order_id) ||
        Number(paymentDetails.amount || 0) < Math.round(totalPaid * 100)
      ) {
        return res.status(400).json({
          status: 'error',
          message: 'Razorpay payment status or amount verification failed.',
        });
      }

      transactionId = razorpay_payment_id;
    }

    const receiptNumber = `PD-PTY-${Date.now().toString().slice(-6)}`;
    const signSecret = process.env.TICKET_SIGN_SECRET || process.env.RAZORPAY_KEY_SECRET || crypto.randomBytes(16).toString('hex');

    // Upgrade each ticket payload into a cryptographically signed genuine QR payload
    const signedTickets = booking.tickets.map((t) => {
      const sig = crypto
        .createHmac('sha256', signSecret)
        .update(`${booking.bookingCode}|${t.ticketId}|${booking.partyId}`)
        .digest('hex')
        .slice(0, 12)
        .toUpperCase();

      const verifiedPayload = JSON.stringify({
        v: 1,
        issuer: 'PartyDial',
        code: booking.bookingCode,
        tid: t.ticketId,
        pid: booking.partyId,
        tier: t.tierName,
        guest: booking.guestName,
        sig,
      });

      return {
        ...t,
        qrPayload: verifiedPayload,
      };
    });

    const enrichedBooking = {
      ...booking,
      transactionId,
      receiptNumber,
      tickets: signedTickets,
    };

    // Generate genuine QR PNG buffers + PDF receipt/ticket
    const { pdfBuffer, qrBuffers } = await generatePartyTicketArtifacts(enrichedBooking);

    // Log payment in Appwrite payments collection (best effort)
    if (totalPaid > 0) {
      try {
        await databases.createDocument(DATABASE_ID, PAYMENTS_COLLECTION_ID, ID.unique(), {
          razorpayOrderId: razorpay_order_id || '',
          razorpayPaymentId: razorpay_payment_id || '',
          venueId: booking.partyId || '',
          venueName: booking.partyTitle || 'Party Ticket',
          ownerEmail: booking.guestEmail || '',
          planId: 'party_ticket',
          planName: `Party Passes (${signedTickets.length})`,
          amount: Math.round(totalPaid),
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
      } catch (dbErr) {
        console.warn('Party payment DB log skipped:', dbErr.message);
      }
    }

    // Send email with inline genuine QR PNGs + PDF receipt attachment
    let emailSent = false;
    let emailError = null;
    try {
      const attachments = [
        {
          filename: `PartyDial_Ticket_${booking.bookingCode}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
        ...qrBuffers.map((buf, idx) => ({
          filename: `pass-qr-${idx + 1}.png`,
          content: buf,
          cid: `ticket-qr-${idx}`,
          contentType: 'image/png',
        })),
      ];

      await sendPartyTicketEmail(booking.guestEmail, enrichedBooking, attachments);
      emailSent = true;
    } catch (mailErr) {
      emailError = mailErr.message;
      console.error('Failed to email party ticket & receipt:', mailErr.message);
    }

    // Persist confirmed booking so Admin & Host views can inspect it party-wise
    try {
      partyStore.upsertBooking({
        ...enrichedBooking,
        emailSent,
        status: 'confirmed',
        bookedAt: enrichedBooking.bookedAt || new Date().toISOString(),
      });
    } catch (storeErr) {
      console.warn('Could not persist party booking in store:', storeErr.message);
    }

    return res.status(200).json({
      status: 'success',
      verified: true,
      transactionId,
      receiptNumber,
      emailSent,
      emailError,
      tickets: signedTickets,
      pdfBase64: pdfBuffer.toString('base64'),
    });
  } catch (error) {
    console.error('Verify & Issue Party Tickets Error:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || 'Failed to verify booking and issue tickets',
    });
  }
};

exports.listParties = async (req, res) => {
  try {
    const parties = partyStore.listParties();
    return res.json({ status: 'success', data: parties });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to list parties' });
  }
};

exports.upsertParty = async (req, res) => {
  try {
    const party = req.body;
    if (!party || !party.id || !party.title) {
      return res.status(400).json({ status: 'error', message: 'Party id and title are required' });
    }
    const saved = partyStore.upsertParty(party);
    return res.status(200).json({ status: 'success', data: saved });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to save party' });
  }
};

exports.updateParty = async (req, res) => {
  try {
    const { id } = req.params;
    const updated = partyStore.updateParty(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ status: 'error', message: 'Party not found' });
    }
    return res.json({ status: 'success', data: updated });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to update party' });
  }
};

exports.deleteParty = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = partyStore.deleteParty(id);
    if (!removed) {
      return res.status(404).json({ status: 'error', message: 'Party not found' });
    }
    return res.json({ status: 'success', message: 'Party deleted' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to delete party' });
  }
};

exports.listBookings = async (req, res) => {
  try {
    const { partyId, userId } = req.query;
    const storedBookings = partyStore.listBookings(partyId).filter((b) => {
      if (!userId) return true;
      return b.guestUserId === userId || b.userId === userId;
    });
    const knownCodes = new Set(storedBookings.map((b) => b.bookingCode).filter(Boolean));
    const knownTxn = new Set(storedBookings.map((b) => b.transactionId).filter(Boolean));

    // Also pull historical Razorpay party_ticket rows from Appwrite payments collection if missing
    const partiesById = new Map(partyStore.listParties().map((p) => [p.id, p]));
    const appwriteExtras = [];
    try {
      const queries = [Query.equal('planId', 'party_ticket'), Query.orderDesc('paidAt'), Query.limit(100)];
      const resDocs = await databases.listDocuments(DATABASE_ID, PAYMENTS_COLLECTION_ID, queries);
      for (const doc of resDocs.documents || []) {
        if (partyId && partyId !== 'ALL' && doc.venueId !== partyId) continue;
        let details = {};
        try {
          details = typeof doc.billingDetails === 'string' ? JSON.parse(doc.billingDetails) : doc.billingDetails || {};
        } catch {
          details = {};
        }
        if (userId && details.guestUserId !== userId && doc.userId !== userId) {
          continue;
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
    } catch (awErr) {
      console.warn('Appwrite party payment lookup skipped:', awErr.message);
    }

    const combined = [...storedBookings, ...appwriteExtras].sort(
      (a, b) => new Date(b.bookedAt || 0).getTime() - new Date(a.bookedAt || 0).getTime()
    );

    return res.json({ status: 'success', data: combined });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to list party bookings' });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const cancelled = partyStore.cancelBooking(id);
    if (!cancelled) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }
    return res.json({ status: 'success', data: cancelled });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to cancel booking' });
  }
};

exports.toggleCheckIn = async (req, res) => {
  try {
    const { id } = req.params;
    const { ticketId } = req.body || {};
    if (!ticketId) {
      return res.status(400).json({ status: 'error', message: 'ticketId is required' });
    }
    const updated = partyStore.toggleCheckIn(id, ticketId);
    if (!updated) {
      return res.status(404).json({ status: 'error', message: 'Booking not found' });
    }
    return res.json({ status: 'success', data: updated });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to update check-in' });
  }
};
