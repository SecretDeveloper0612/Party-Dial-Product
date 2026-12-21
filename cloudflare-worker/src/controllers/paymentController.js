import crypto from 'node:crypto';
import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';

const getRazorpayAuth = (env) => {
  const keyId = String(env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();
  return {
    keyId,
    keySecret,
    authHeader: keyId && keySecret ? 'Basic ' + btoa(`${keyId}:${keySecret}`) : '',
  };
};

export const createOrder = async (c) => {
  try {
    const body = await c.req.json();
    const { amount, currency = 'INR', receipt, venueId } = body;
    const amountVal = parseInt(String(amount));
    let isPromotional = amountVal === 1100;

    const { databases, databaseId, collections } = getAppwriteServices(c.env);

    try {
      const plansResult = await databases.listDocuments(databaseId, 'plans', [Query.equal('price', 11), Query.equal('status', 'inactive')]);
      if (plansResult.total > 0 && isPromotional) {
         return c.json({ status: 'error', message: "This promotional plan has been deactivated by the administrator." }, 403);
      }
    } catch (e) { }

    if (venueId && amountVal === 1100) {
      try {
        const venue = await databases.getDocument(databaseId, collections.venues, venueId);
        if (venue.subscriptionPlan) {
          return c.json({ status: 'error', message: "You already have an active subscription and cannot purchase the trial pack again." }, 403);
        }
      } catch (e) {}
    }

    if (amountVal === 1100) {
        const deadline = new Date('2026-04-20T23:59:59');
        if (new Date() > deadline) {
            return c.json({ status: 'error', message: "The ₹11 promotional offer has expired." }, 403);
        }
    }

    const { authHeader, keyId } = getRazorpayAuth(c.env);
    if (!authHeader) {
      return c.json({ status: 'error', message: 'Razorpay credentials not configured.' }, 500);
    }

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amountVal, currency, receipt }),
    });
    const order = await rzpRes.json().catch(() => null);
    if (!rzpRes.ok || !order?.id) {
      const msg = order?.error?.description || order?.message || `Razorpay error ${rzpRes.status}`;
      return c.json({
        error: msg,
        message: rzpRes.status === 401 ? `${msg} (Key ID: ${keyId.slice(0, 14)}...)` : msg,
      }, rzpRes.status >= 400 && rzpRes.status < 600 ? rzpRes.status : 500);
    }
    return c.json(order, 200);
  } catch (error) {
    return c.json({ error: error?.error?.description || error.message || 'Order creation failed' }, 500);
  }
};

export const verifyPayment = async (c) => {
  try {
    const body = await c.req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, venueId, venueName, ownerEmail, planId, planName, billingDuration, amount, billingDetails, couponUsed } = body;

    const { keySecret, authHeader } = getRazorpayAuth(c.env);
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", keySecret)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature !== expectedSign) {
      return c.json({ status: 'error', message: "Invalid signature sent!" }, 400);
    }

    let paymentDetails = {};
    if (authHeader) {
      try {
        const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`, {
          headers: { Authorization: authHeader },
        });
        if (payRes.ok) paymentDetails = await payRes.json();
      } catch (e) {}
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
    let invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    
    // PDF Generation Logic (Stubbed for Cloudflare Workers limits)
    let invoiceFileId = null;

    try {
      await databases.createDocument(databaseId, PAYMENTS_COLLECTION_ID, ID.unique(), {
          razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id,
          venueId: venueId || '', venueName: venueName || billingDetails?.name || '',
          ownerEmail: ownerEmail || billingDetails?.email || '', planId: planId || '',
          planName: planName || '', amount: amount, currency: paymentDetails.currency || 'INR',
          method: paymentDetails.method || 'razorpay', status: 'captured', paidAt: new Date().toISOString(),
          invoiceNumber, billingDetails: JSON.stringify(billingDetails), couponUsed: couponUsed || '',
          invoiceFileId: invoiceFileId || ''
      });
    } catch (e) {}

    try {
      if (venueId) {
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

        let updatedBilling = typeof billingDetails === 'string' ? JSON.parse(billingDetails) : (billingDetails || {});
        updatedBilling.paidSince = startDate.toISOString();

        await databases.updateDocument(databaseId, collections.venues, venueId, {
            subscriptionPlan: planName || 'Standard',
            subscriptionExpiry: expiryDate.toISOString(),
            billingDetails: JSON.stringify(updatedBilling)
        });
      }
    } catch (e) {}

    return c.json({ status: 'success', message: "Payment verified successfully" }, 200);
  } catch (error) {
    return c.json({ status: 'error', error: error.message }, 500);
  }
};

export const getAllPayments = async (c) => {
  try {
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

    try {
      const result = await databases.listDocuments(databaseId, PAYMENTS_COLLECTION_ID, [Query.orderDesc('$createdAt'), Query.limit(100)]);
      return c.json({ status: 'success', data: result.documents, source: 'appwrite' }, 200);
    } catch (dbErr) {}

    const razorpay = getRazorpayInstance(c.env);
    const from = Math.floor(Date.now() / 1000) - (90 * 24 * 60 * 60);
    const payments = await razorpay.payments.all({ from, count: 100 });

    const mapped = (payments.items || []).map(p => ({
      $id: p.id, razorpayPaymentId: p.id, razorpayOrderId: p.order_id,
      venueName: p.description || '—', ownerEmail: p.email || '—', planName: p.description || '—',
      amount: p.amount / 100, currency: p.currency, method: p.method, status: p.status,
      paidAt: new Date(p.created_at * 1000).toISOString(),
    }));

    return c.json({ status: 'success', data: mapped, source: 'razorpay' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
