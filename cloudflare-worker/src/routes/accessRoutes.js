import { Hono } from 'hono';
import { Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { sendSubscriptionActivatedEmail } from '../utils/emailService';

const router = new Hono();

router.get('/', (c) => c.json({ status: 'success', message: 'Access route active' }));

router.get('/eligible-users', async (c) => {
  try {
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const result = await databases.listDocuments(databaseId, collections.venues, [
      Query.limit(100),
      Query.orderDesc('$createdAt'),
    ]);
    return c.json({ status: 'success', data: result.documents }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

router.post('/grant', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { venueId, days, startDate, planName = 'Manual Access' } = body;
    const parsedDays = parseInt(String(days || ''), 10);
    if (!venueId || !Number.isFinite(parsedDays) || parsedDays < 1) {
      return c.json({ status: 'error', message: 'Valid venueId and positive days are required.' }, 400);
    }

    const start = new Date(startDate || new Date());
    if (Number.isNaN(start.getTime())) {
      return c.json({ status: 'error', message: 'Invalid startDate provided.' }, 400);
    }
    const expiry = new Date(start);
    expiry.setDate(start.getDate() + parsedDays);

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    let billingDetails = '{}';
    let currentVenue = null;
    try {
      currentVenue = await databases.getDocument(databaseId, collections.venues, venueId);
      let billingObj = {};
      try {
        billingObj =
          typeof currentVenue.billingDetails === 'string'
            ? JSON.parse(currentVenue.billingDetails)
            : currentVenue.billingDetails || {};
      } catch {
        billingObj = {};
      }
      billingObj.paidSince = start.toISOString();
      billingDetails = JSON.stringify(billingObj);
    } catch {
      // non-fatal
    }

    const updatePayload = {
      subscriptionPlan: planName,
      subscriptionExpiry: expiry.toISOString(),
      subscriptionStatus: 'active',
      billingDetails,
      isVerified: true,
      status: 'active',
      onboardingComplete: true,
    };

    if (!currentVenue || !currentVenue.capacity || Number(currentVenue.capacity) < 1) {
      updatePayload.capacity = 1;
    }

    let updated;
    try {
      updated = await databases.updateDocument(databaseId, collections.venues, venueId, updatePayload);
    } catch (updateErr) {
      if (updateErr.message && updateErr.message.includes('billingDetails')) {
        const safePayload = { ...updatePayload };
        delete safePayload.billingDetails;
        updated = await databases.updateDocument(databaseId, collections.venues, venueId, safePayload);
      } else {
        throw updateErr;
      }
    }

    try {
      const emailTo = currentVenue?.contactEmail || currentVenue?.ownerEmail || currentVenue?.email;
      if (emailTo) {
        await sendSubscriptionActivatedEmail(
          c.env,
          emailTo,
          currentVenue?.venueName || 'Partner',
          planName,
          expiry.toLocaleDateString('en-IN')
        );
      }
    } catch {}

    return c.json({
      status: 'success',
      message: `Access granted for ${parsedDays} days until ${expiry.toLocaleDateString('en-IN')}`,
      data: updated,
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

router.post('/revoke', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { venueId } = body;
    if (!venueId) {
      return c.json({ status: 'error', message: 'venueId is required' }, 400);
    }
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const updated = await databases.updateDocument(databaseId, collections.venues, venueId, {
      subscriptionPlan: '',
      subscriptionExpiry: new Date(0).toISOString(),
      subscriptionStatus: 'expired',
      status: 'inactive',
    });

    return c.json({
      status: 'success',
      message: `Access revoked successfully for ${updated.venueName || 'this partner'}.`,
      data: updated,
    }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

export default router;
