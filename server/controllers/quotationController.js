const { sendQuotationEmail, sendClientQuotationEmail } = require('../utils/emailService');
const { databases, DATABASE_ID, ID } = require('../config/appwrite');
const { Query } = require('node-appwrite');
const PAYMENTS_COLLECTION_ID = process.env.APPWRITE_PAYMENTS_COLLECTION_ID || 'payments';

exports.sendQuotationEmail = async (req, res) => {
  try {
    const {
      email,
      venueId,
      venueName,
      ownerName,
      city,
      planName,
      billingDuration,
      baseAmount,
      addons,
      discountAmount,
      amount,
      gstNumber,
      checkoutLink,
      quoteNo,
      skipRecord
    } = req.body;

    if (!email) {
      return res.status(400).json({ status: 'error', message: 'Recipient email is required' });
    }

    const resolvedQuoteNo = quoteNo || `PD/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`;
    const normalizedAmount = Math.round(Number(amount) || 0);

    await sendQuotationEmail(email, venueName || 'Venue Partner', planName || 'Membership Plan', normalizedAmount, checkoutLink || '', {
      quoteNo: resolvedQuoteNo,
      ownerName,
      city,
      billingDuration,
      baseAmount,
      addons: Array.isArray(addons) ? addons : [],
      discountAmount,
      gstNumber
    });

    if (!skipRecord) {
      try {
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
          quoteNo: resolvedQuoteNo
        };

        await databases.createDocument(
          DATABASE_ID,
          PAYMENTS_COLLECTION_ID,
          ID.unique(),
          {
            razorpayOrderId: resolvedQuoteNo,
            razorpayPaymentId: 'QUOTE_' + Date.now(),
            venueId: venueId && venueId !== 'QUICK-QUOTE' && venueId !== 'MANUAL' ? String(venueId) : '',
            venueName: venueName || 'Private Client',
            ownerEmail: email || '',
            planId: billingDuration ? `${String(planName || '').toLowerCase().includes('below 100') ? 'below100' : 'above100'}_${billingDuration}` : '',
            planName: planName || 'Custom Quotation',
            amount: normalizedAmount,
            currency: 'INR',
            method: 'quote',
            status: 'Sent',
            paidAt: new Date().toISOString(),
            invoiceNumber: resolvedQuoteNo,
            billingDetails: JSON.stringify(billingMeta).slice(0, 2000),
            couponUsed: ''
          }
        );
      } catch (dbErr) {
        console.warn('Could not store quotation record in DB:', dbErr.message);
      }
    }

    res.json({ status: 'success', message: 'Quotation sent to ' + email, quoteNo: resolvedQuoteNo });
  } catch (error) {
    console.error('Email send error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.sendClientQuotation = async (req, res) => {
  try {
    const { clientEmail, ...quotationData } = req.body;

    if (!clientEmail) {
      return res.status(400).json({ status: 'error', message: 'Client email is required' });
    }

    await sendClientQuotationEmail(clientEmail, quotationData, []);

    res.json({ status: 'success', message: 'Quotation emailed to ' + clientEmail });
  } catch (error) {
    console.error('Client email send error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.submitInquiry = async (req, res) => {
  try {
    const { venueId, venueName, vendorEmail, requestedPax } = req.body;
    
    if (!vendorEmail || !requestedPax) {
      return res.status(400).json({ status: 'error', message: 'Missing required fields' });
    }

    const doc = await databases.createDocument(
      DATABASE_ID,
      'subscription-inquiries',
      ID.unique(),
      {
        venueId: venueId || 'N/A',
        venueName: venueName || 'Unknown',
        vendorEmail,
        requestedPax,
        status: 'Pending'
      }
    );

    res.json({ status: 'success', data: doc });
  } catch (error) {
    console.error('Submit inquiry error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.getInquiries = async (req, res) => {
  try {
    const result = await databases.listDocuments(DATABASE_ID, 'subscription-inquiries', [Query.orderDesc('$createdAt'), Query.limit(500)]);
    res.json({ status: 'success', data: result.documents });
  } catch (error) {
    console.error('Get inquiries error:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};
