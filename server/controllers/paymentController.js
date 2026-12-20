const Razorpay = require('razorpay');
const crypto = require('crypto');
const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = require('../config/appwrite');
const { ID, Query } = require('node-appwrite');
const { sendPaymentConfirmationEmail } = require('../utils/emailService');


const PAYMENTS_COLLECTION_ID = process.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

exports.createOrder = async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(500).json({ status: 'error', message: 'Razorpay credentials are not configured on the server.' });
    }
    const { amount, currency = 'INR', receipt, venueId } = req.body;
    const amountVal = parseInt(String(amount), 10);
    if (!Number.isFinite(amountVal) || amountVal < 100) {
      return res.status(400).json({ status: 'error', message: 'Valid payment amount (in paise, >= 100) is required.' });
    }

    // Dynamic Plan Check (optional enhancement)
    let isPromotional = amountVal === 1100;
    
    // Check if promotional plans have been overridden in DB
    try {
      const plansResult = await databases.listDocuments(DATABASE_ID, 'plans', [Query.equal('price', 11), Query.equal('status', 'inactive')]);
      if (plansResult.total > 0 && isPromotional) {
         return res.status(403).json({ status: 'error', message: "This promotional plan has been deactivated by the administrator." });
      }
    } catch (e) { /* collection might not exist yet */ }

    // ── DUPLICATE PURCHASE CHECK ──
    // If it's a trial plan (1100 paise), check if venue already has it
    if (venueId && parseInt(String(amount)) === 1100) {
      try {
        const venue = await databases.getDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId);
        if (venue.subscriptionPlan) {
          return res.status(403).json({ 
            status: 'error', 
            message: "You already have an active subscription and cannot purchase the trial pack again." 
          });
        }
      } catch (e) {
        console.warn('Venue check failed during order creation:', e.message);
      }
    }

    const options = {
      amount: amount,
      currency,
      receipt,
    };

    // ── PROMOTIONAL DEADLINE CHECK ──
    // The ₹11 trial plan (1100 paise) is only valid until April 20th, 2026.
    if (parseInt(String(amount)) === 1100) {
        const deadline = new Date('2026-04-20T23:59:59');
        if (new Date() > deadline) {
            return res.status(403).json({ 
                status: 'error', 
                message: "The ₹11 promotional offer has expired. Please select a standard subscription plan." 
            });
        }
    }

    const order = await razorpay.orders.create(options);
    res.json({
      ...order,
      key_id: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Razorpay Order Error:', error);
    const msg = error?.error?.description || error?.message || 'Razorpay order creation failed';
    res.status(500).json({ error: msg, message: msg, details: error });
  }
};

// ── CREATE RECURRING SUBSCRIPTION (AUTO-DEBIT) ──
const cachedPlanIds = new Map();

exports.createSubscription = async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(500).json({ status: 'error', message: 'Razorpay credentials are not configured on the server.' });
    }
    const { amount, planName = 'Partner Pro Monthly Plan', totalCycles = 12 } = req.body;
    const amountVal = parseInt(String(amount), 10); // amount in paise, e.g. 707900
    if (!Number.isFinite(amountVal) || amountVal < 100) {
      return res.status(400).json({ status: 'error', message: 'Valid subscription amount in paise is required.' });
    }

    const cacheKey = `${amountVal}_${planName}`;
    let planIdForAmount = cachedPlanIds.get(cacheKey) || null;

    if (!planIdForAmount) {
      const plan = await razorpay.plans.create({
        period: 'monthly',
        interval: 1,
        item: {
          name: `PartyDial ${planName}`,
          amount: amountVal,
          currency: 'INR',
          description: 'Monthly recurring auto-debit subscription for PartyDial venue listing'
        }
      });
      planIdForAmount = plan.id;
      cachedPlanIds.set(cacheKey, planIdForAmount);
    }

    // Create Subscription
    const subscription = await razorpay.subscriptions.create({
      plan_id: planIdForAmount,
      total_count: parseInt(String(totalCycles), 10) || 12,
      quantity: 1,
      customer_notify: 1
    });

    res.json({
      status: 'success',
      isSubscription: true,
      subscription_id: subscription.id,
      plan_id: planIdForAmount,
      amount: amountVal,
      currency: 'INR',
      short_url: subscription.short_url,
      key_id: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Razorpay Subscription Error:', error);
    const msg = error?.error?.description || error?.message || 'Failed to create recurring subscription';
    res.status(500).json({ error: msg, message: msg, details: error });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      razorpay_subscription_id,
      venueId,
      venueName,
      ownerEmail,
      planId,
      planName,
      billingDuration,
      amount
    } = req.body;

    let isValid = false;
    if (razorpay_subscription_id) {
      // Signature for subscriptions: razorpay_payment_id + '|' + razorpay_subscription_id
      const subSign = razorpay_payment_id + "|" + razorpay_subscription_id;
      const expectedSubSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(subSign.toString())
        .digest("hex");
      isValid = (razorpay_signature === expectedSubSign);
    } else if (razorpay_order_id) {
      // Signature for one-time orders: razorpay_order_id + '|' + razorpay_payment_id
      const sign = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSign = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(sign.toString())
        .digest("hex");
      isValid = (razorpay_signature === expectedSign);
    }

    if (!isValid) {
      return res.status(400).json({ status: 'error', message: "Invalid signature sent!" });
    }

    // Prevent payment replay
    if (razorpay_payment_id) {
      try {
        const existingPayments = await databases.listDocuments(
          DATABASE_ID,
          PAYMENTS_COLLECTION_ID,
          [Query.equal('razorpayPaymentId', razorpay_payment_id), Query.limit(1)]
        );
        if (existingPayments.total > 0) {
          return res.status(409).json({ status: 'error', message: 'This payment has already been verified.' });
        }
      } catch (dupErr) {
        console.warn('Replay check note:', dupErr.message);
      }
    }

    // Fetch and verify payment details directly from Razorpay
    if (!razorpay) {
      return res.status(500).json({ status: 'error', message: 'Razorpay credentials are not configured on the server.' });
    }
    let paymentDetails = null;
    try {
      paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
    } catch (e) {
      return res.status(400).json({ status: 'error', message: 'Could not verify payment with Razorpay.' });
    }
    const rzpStatus = String(paymentDetails?.status || '').toLowerCase();
    if (!['captured', 'authorized'].includes(rzpStatus)) {
      return res.status(400).json({ status: 'error', message: `Payment not completed (status: ${rzpStatus || 'unknown'}).` });
    }
    if (razorpay_order_id && paymentDetails.order_id && paymentDetails.order_id !== razorpay_order_id) {
      return res.status(400).json({ status: 'error', message: 'Payment order ID mismatch.' });
    }

    // ── BILLING DETAILS & DATES ──
    const billingDetails = req.body.billingDetails;
    let parsedBill = {};
    try {
      parsedBill = typeof billingDetails === 'string' ? JSON.parse(billingDetails) : (billingDetails || {});
    } catch (e) { parsedBill = {}; }

    const couponUsed = req.body.couponUsed;
    
    // Authoritative INR amount from Razorpay (paise -> INR), fallback to req.body.amount in INR if missing
    const totalInr = paymentDetails?.amount
      ? Number(paymentDetails.amount) / 100
      : Number(amount || 0);

    // Dates & Duration
    const startDate = new Date();
    const durationMonths =
      billingDuration === 'monthly'
        ? 1
        : billingDuration === 'quarterly'
        ? 3
        : billingDuration === 'halfYearly' || billingDuration === 'halfyear'
        ? 6
        : 12;
    const expiryDate = new Date(startDate);
    expiryDate.setMonth(expiryDate.getMonth() + durationMonths);

    // Store the payment record in Appwrite (store amount in INR; tax invoices are shared manually)
    try {
      await databases.createDocument(
        DATABASE_ID,
        PAYMENTS_COLLECTION_ID,
        ID.unique(),
        {
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          venueId: venueId || '',
          venueName: venueName || billingDetails?.name || '',
          ownerEmail: ownerEmail || billingDetails?.email || '',
          planId: planId || '',
          planName: planName || '',
          amount: Math.round(totalInr),
          currency: paymentDetails.currency || 'INR',
          method: paymentDetails.method || 'razorpay',
          status: 'captured',
          paidAt: new Date().toISOString(),
          invoiceNumber: '',
          billingDetails: JSON.stringify(billingDetails),
          couponUsed: couponUsed || '',
          invoiceFileId: ''
        }
      );
    } catch (dbErr) {
      console.warn('Could not store payment record:', dbErr.message);
    }

    // ── IDENTIFY TARGET VENUE FOR ACCESS GRANTING ──
    let targetVenueId = venueId;

    if (!targetVenueId && req.body.userId) {
      try {
        const vRes = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [
          Query.equal('userId', req.body.userId),
          Query.limit(1)
        ]);
        if (vRes.documents.length > 0) {
          targetVenueId = vRes.documents[0].$id;
        }
      } catch (e) {
        console.warn('Could not find venue by userId:', e.message);
      }
    }

    if (!targetVenueId && (ownerEmail || billingDetails?.email)) {
      const emailToMatch = ownerEmail || billingDetails?.email;
      try {
        const vRes = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [
          Query.equal('contactEmail', emailToMatch),
          Query.limit(1)
        ]);
        if (vRes.documents.length > 0) {
          targetVenueId = vRes.documents[0].$id;
        }
      } catch (e) {
        console.warn('Could not find venue by contactEmail:', e.message);
      }
    }

    // ── UPDATE VENUE SUBSCRIPTION STATUS & GRANT ACCESS ──
    try {
      if (targetVenueId) {
        let updatedBilling = {};
        try {
          updatedBilling = typeof billingDetails === 'string' ? JSON.parse(billingDetails) : (billingDetails || {});
        } catch(e) { updatedBilling = {}; }
        
        updatedBilling.paidSince = startDate.toISOString();
        if (planId) updatedBilling.planId = planId;

        const updatePayload = {
          subscriptionPlan: planName || 'Partner Pro',
          subscriptionExpiry: expiryDate.toISOString(),
          onboardingComplete: true,
          billingDetails: JSON.stringify(updatedBilling)
        };

        try {
          await databases.updateDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            targetVenueId,
            updatePayload
          );
          console.log(`Successfully granted subscription to venue: ${targetVenueId} (${planName}) until ${expiryDate.toISOString()}`);
        } catch (updateErr) {
          // If billingDetails attribute is missing in Appwrite schema, update without it
          if (updateErr.message && updateErr.message.includes('billingDetails')) {
            delete updatePayload.billingDetails;
            await databases.updateDocument(
              DATABASE_ID,
              VENUES_COLLECTION_ID,
              targetVenueId,
              updatePayload
            );
            console.log(`Successfully granted subscription (without billingDetails) to venue: ${targetVenueId}`);
          } else {
            throw updateErr;
          }
        }
      } else {
        console.warn('Could not find a venue to grant subscription access to.');
      }
    } catch (venueErr) {
      console.error('Failed to update venue subscription:', venueErr.message);
    }

    // Send payment confirmation email (without auto tax invoice PDF; tax invoices are shared manually)
    if (ownerEmail || parsedBill?.email) {
      const emailTo = ownerEmail || parsedBill?.email;

      sendPaymentConfirmationEmail(
        emailTo,
        venueName || parsedBill?.name || 'Partner',
        planName || 'Subscription Plan',
        totalInr,
        {
          paymentId: razorpay_payment_id,
          billingDetails: parsedBill,
          date: new Date().toLocaleDateString('en-IN'),
          addons: req.body.addons || [],
          discount: req.body.discount || 0,
          basePrice: totalInr
        }
      )
      .then(() => console.log(`Payment confirmation email sent to ${emailTo}`))
      .catch(err => console.error(`Failed to send payment confirmation email:`, err.message));
    }

    return res.status(200).json({ status: 'success', message: "Payment verified successfully" });
  } catch (error) {
    console.error('Razorpay Verify Error:', error);
    res.status(500).json({ status: 'error', error: error.message });
  }
};

// GET all subscription payments — for admin billing
exports.getAllPayments = async (req, res) => {
  try {
    // Try to fetch from our Appwrite payments collection
    try {
      const result = await databases.listDocuments(
        DATABASE_ID,
        PAYMENTS_COLLECTION_ID,
        [Query.orderDesc('$createdAt'), Query.limit(100)]
      );
      const sanitized = (result.documents || []).map(p => {
        let amt = Number(p.amount || 0);
        if (p.method !== 'quote' && amt > 50000 && amt % 100 === 0) {
          amt = amt / 100;
        }
        return { ...p, amount: amt };
      });
      return res.status(200).json({ status: 'success', data: sanitized, source: 'appwrite' });
    } catch (dbErr) {
      // If the collection doesn't exist, fall back to Razorpay API
      console.warn('Appwrite payments collection not available, falling back to Razorpay API');
    }

    // Fallback: fetch payments directly from Razorpay
    const from = Math.floor(Date.now() / 1000) - (90 * 24 * 60 * 60); // last 90 days
    const payments = await razorpay.payments.all({ from, count: 100 });

    const mapped = (payments.items || []).map(p => ({
      $id: p.id,
      razorpayPaymentId: p.id,
      razorpayOrderId: p.order_id,
      venueName: p.description || '—',
      ownerEmail: p.email || '—',
      planName: p.description || '—',
      amount: p.amount / 100,
      currency: p.currency,
      method: p.method,
      status: p.status,
      paidAt: new Date(p.created_at * 1000).toISOString(),
    }));

    return res.status(200).json({ status: 'success', data: mapped, source: 'razorpay' });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const docId = req.params.id;
    if (!status || !docId) {
      return res.status(400).json({ status: 'error', message: 'Missing parameters' });
    }
    const updated = await databases.updateDocument(DATABASE_ID, PAYMENTS_COLLECTION_ID, docId, { status });
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deletePayment = async (req, res) => {
  try {
    const docId = req.params.id;
    if (!docId) {
      return res.status(400).json({ status: 'error', message: 'Missing ID' });
    }
    await databases.deleteDocument(DATABASE_ID, PAYMENTS_COLLECTION_ID, docId);
    return res.status(200).json({ status: 'success', message: 'Deleted successfully' });
  } catch (error) {
    console.error('Delete payment error:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};
