import crypto from 'node:crypto';
import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { sendPaymentConfirmationEmail } from '../utils/emailService';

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
    return c.json({ ...order, key_id: keyId }, 200);
  } catch (error) {
    return c.json({ error: error?.error?.description || error.message || 'Order creation failed' }, 500);
  }
};

export const verifyPayment = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const {
      razorpay_order_id,
      razorpay_subscription_id,
      razorpay_payment_id,
      razorpay_signature,
      venueId,
      venueName,
      ownerEmail,
      planId,
      planName,
      billingDuration,
      amount,
      billingDetails,
      couponUsed,
    } = body;

    if (!razorpay_payment_id || !razorpay_signature || (!razorpay_order_id && !razorpay_subscription_id)) {
      return c.json({ status: 'error', message: 'Missing Razorpay verification parameters.' }, 400);
    }

    const { keySecret, authHeader } = getRazorpayAuth(c.env);
    if (!keySecret) {
      return c.json({ status: 'error', message: 'Razorpay key secret not configured.' }, 500);
    }

    const sign = razorpay_subscription_id
      ? `${razorpay_payment_id}|${razorpay_subscription_id}`
      : `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSign = crypto
      .createHmac("sha256", keySecret)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature !== expectedSign) {
      return c.json({ status: 'error', message: "Invalid signature sent!" }, 400);
    }

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

    try {
      const existing = await databases.listDocuments(databaseId, PAYMENTS_COLLECTION_ID, [
        Query.equal('razorpayPaymentId', razorpay_payment_id),
        Query.limit(1),
      ]);
      if (existing.total > 0) {
        return c.json({ status: 'error', message: 'This payment has already been verified.' }, 409);
      }
    } catch {}

    let paymentDetails = {};
    if (authHeader) {
      const payRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`, {
        headers: { Authorization: authHeader },
      });
      if (!payRes.ok) {
        return c.json({ status: 'error', message: 'Could not verify payment with Razorpay.' }, 400);
      }
      paymentDetails = await payRes.json().catch(() => ({}));
      const rzpStatus = String(paymentDetails?.status || '').toLowerCase();
      if (!['captured', 'authorized'].includes(rzpStatus)) {
        return c.json({ status: 'error', message: `Payment not completed (status: ${rzpStatus || 'unknown'}).` }, 400);
      }
      if (razorpay_order_id && paymentDetails.order_id && paymentDetails.order_id !== razorpay_order_id) {
        return c.json({ status: 'error', message: 'Payment order ID mismatch.' }, 400);
      }
    }

    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    let parsedBill = {};
    try {
      parsedBill = typeof billingDetails === 'string' ? JSON.parse(billingDetails) : (billingDetails || {});
    } catch {
      parsedBill = {};
    }

    const totalInr = paymentDetails?.amount ? Number(paymentDetails.amount) / 100 : Number(amount || 0);
    const resolvedOwnerEmail = ownerEmail || parsedBill?.email || paymentDetails?.email || '';
    const resolvedVenueName = venueName || parsedBill?.name || '';

    await databases.createDocument(databaseId, PAYMENTS_COLLECTION_ID, ID.unique(), {
      razorpayOrderId: razorpay_order_id || razorpay_subscription_id || '',
      razorpayPaymentId: razorpay_payment_id,
      venueId: venueId && !['MANUAL', 'QUICK-QUOTE'].includes(String(venueId)) ? String(venueId) : '',
      venueName: resolvedVenueName,
      ownerEmail: resolvedOwnerEmail,
      planId: planId || '',
      planName: planName || '',
      amount: Math.round(totalInr),
      currency: paymentDetails.currency || 'INR',
      method: paymentDetails.method || 'razorpay',
      status: 'captured',
      paidAt: new Date().toISOString(),
      invoiceNumber,
      billingDetails: JSON.stringify(parsedBill),
      couponUsed: couponUsed || '',
      invoiceFileId: '',
    });

    let targetVenueId = venueId && !['MANUAL', 'QUICK-QUOTE'].includes(String(venueId)) ? String(venueId) : '';
    if (!targetVenueId && resolvedOwnerEmail) {
      try {
        const matched = await databases.listDocuments(databaseId, collections.venues, [
          Query.equal('contactEmail', resolvedOwnerEmail),
          Query.limit(1),
        ]);
        if (matched.documents?.length > 0) targetVenueId = matched.documents[0].$id;
      } catch {}
    }

    if (targetVenueId) {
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

      const updatedBilling = { ...parsedBill, paidSince: startDate.toISOString() };
      const venuePatch = {
        subscriptionPlan: planName || 'Standard',
        subscriptionExpiry: expiryDate.toISOString(),
        subscriptionStatus: 'active',
        billingDetails: JSON.stringify(updatedBilling),
      };
      try {
        await databases.updateDocument(databaseId, collections.venues, targetVenueId, venuePatch);
      } catch (updErr) {
        if (updErr?.message?.includes('billingDetails')) {
          const { billingDetails: _bd, ...safePatch } = venuePatch;
          await databases.updateDocument(databaseId, collections.venues, targetVenueId, safePatch);
        } else {
          throw updErr;
        }
      }
    }

    if (resolvedOwnerEmail) {
      sendPaymentConfirmationEmail(
        c.env,
        resolvedOwnerEmail,
        resolvedVenueName || 'Partner',
        planName || 'Membership Plan',
        totalInr,
        { invoiceNumber }
      ).catch(() => {});
    }

    return c.json({ status: 'success', message: "Payment verified successfully", invoiceNumber }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Verification failed' }, 500);
  }
};

export const getAllPayments = async (c) => {
  try {
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

    try {
      const result = await databases.listDocuments(databaseId, PAYMENTS_COLLECTION_ID, [Query.orderDesc('$createdAt'), Query.limit(100)]);
      const sanitized = (result.documents || []).map((p) => {
        let amt = Number(p.amount || 0);
        if (p.method !== 'quote' && amt > 50000 && amt % 100 === 0) {
          amt = amt / 100;
        }
        return { ...p, amount: amt };
      });
      return c.json({ status: 'success', data: sanitized, source: 'appwrite' }, 200);
    } catch {}

    const { authHeader } = getRazorpayAuth(c.env);
    if (!authHeader) {
      return c.json({ status: 'success', data: [], source: 'none' }, 200);
    }
    const from = Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;
    const payRes = await fetch(`https://api.razorpay.com/v1/payments?from=${from}&count=100`, {
      headers: { Authorization: authHeader },
    });
    const payments = payRes.ok ? await payRes.json() : { items: [] };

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

export const updateStatus = async (c) => {
  try {
    const docId = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const { status } = body;
    if (!status || !docId) {
      return c.json({ status: 'error', message: 'Missing parameters' }, 400);
    }
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
    const updated = await databases.updateDocument(databaseId, PAYMENTS_COLLECTION_ID, docId, { status });
    return c.json({ status: 'success', data: updated }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deletePayment = async (c) => {
  try {
    const docId = c.req.param('id');
    if (!docId) {
      return c.json({ status: 'error', message: 'Missing ID' }, 400);
    }
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
    await databases.deleteDocument(databaseId, PAYMENTS_COLLECTION_ID, docId);
    return c.json({ status: 'success', message: 'Deleted successfully' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
