import { ID } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { sendQuotationEmail, sendClientQuotationEmail } from '../utils/emailService';

export const sendQuotation = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const {
      email,
      venueId,
      venueName = 'Venue Partner',
      ownerName,
      city,
      planName = 'Membership Plan',
      billingDuration = 'quarterly',
      baseAmount,
      addons,
      discountAmount,
      amount,
      gstNumber,
      checkoutLink = '',
      pdfData,
      quoteNo,
      skipRecord,
    } = body;

    if (!email) {
      return c.json({ status: 'error', message: 'Recipient email is required' }, 400);
    }

    const resolvedQuoteNo =
      quoteNo || `PD/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`;
    const normalizedAmount = Math.round(Number(amount) || 0);
    const safeVenueSlug = String(venueName || 'Venue').replace(/\s+/g, '_');

    const attachments = pdfData
      ? [
          {
            filename: `Proposal_${safeVenueSlug}.pdf`,
            content: pdfData,
          },
        ]
      : [];

    await sendQuotationEmail(c.env, email, venueName, planName, normalizedAmount, checkoutLink, attachments);

    if (!skipRecord) {
      try {
        const { databases, databaseId } = getAppwriteServices(c.env);
        const PAYMENTS_COLLECTION_ID = c.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';
        const billingMeta = {
          email,
          name: venueName || 'Private Client',
          ownerName: ownerName || '',
          city: city || '',
          planName: planName || 'Custom Quotation',
          billingDuration: billingDuration || 'quarterly',
          baseAmount: Number(baseAmount) || normalizedAmount,
          addons: Array.isArray(addons) ? addons : [],
          discountAmount: Number(discountAmount) || 0,
          gstNumber: gstNumber || '',
          checkoutLink: checkoutLink || '',
          quoteNo: resolvedQuoteNo,
        };

        await databases.createDocument(databaseId, PAYMENTS_COLLECTION_ID, ID.unique(), {
          razorpayOrderId: resolvedQuoteNo,
          razorpayPaymentId: 'QUOTE_' + Date.now(),
          venueId: venueId && !['QUICK-QUOTE', 'MANUAL'].includes(String(venueId)) ? String(venueId) : '',
          venueName: venueName || 'Private Client',
          ownerEmail: email || '',
          planId: billingDuration
            ? `${String(planName || '').toLowerCase().includes('below 100') ? 'below100' : 'above100'}_${billingDuration}`
            : '',
          planName: planName || 'Custom Quotation',
          amount: normalizedAmount,
          currency: 'INR',
          method: 'quote',
          status: 'Sent',
          paidAt: new Date().toISOString(),
          invoiceNumber: resolvedQuoteNo,
          billingDetails: JSON.stringify(billingMeta).slice(0, 2000),
          couponUsed: '',
        });
      } catch (dbErr) {
        console.warn('Could not store quotation record in DB:', dbErr.message);
      }
    }

    return c.json({ status: 'success', message: 'Quotation sent to ' + email, quoteNo: resolvedQuoteNo }, 200);
  } catch (error) {
    console.error('Email send error:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const sendClientQuotation = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { clientEmail, pdfData, ...quotationData } = body;
    if (!clientEmail) {
      return c.json({ status: 'error', message: 'Client email is required' }, 400);
    }

    const attachments = pdfData
      ? [
          {
            filename: `Quotation_${String(quotationData.clientName || 'Event').replace(/\s+/g, '_')}.pdf`,
            content: pdfData,
          },
        ]
      : [];

    await sendClientQuotationEmail(c.env, clientEmail, quotationData, attachments);
    return c.json({ status: 'success', message: 'Quotation emailed to ' + clientEmail }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
