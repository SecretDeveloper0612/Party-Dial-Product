const nodemailer = require('nodemailer');

console.log('[DEBUG] Email Service Init - User:', process.env.EMAIL_USER ? 'FOUND' : 'MISSING');
console.log('[DEBUG] Email Service Init - Host:', process.env.EMAIL_HOST);

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    // Add timeout and retries for robustness
    connectionTimeout: 10000, 
    greetingTimeout: 10000,
});

const APP_NAME = 'PartyDial';
const BRAND_COLOR = '#8B5CF6'; // Violet-500
const SECONDARY_COLOR = '#EC4899'; // Pink-500
const BG_COLOR = '#0F172A'; // Slate-900

/**
 * Base Email Template Wrapper
 */
const getBaseTemplate = (content, previewText, { showVendorLogin = true } = {}) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${APP_NAME}</title>
    <style>
        body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #000000; background-color: #f8fafc; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05); }
        .header { background: linear-gradient(135deg, ${BRAND_COLOR}, ${SECONDARY_COLOR}); padding: 40px 20px; text-align: center; }
        .header h1 { margin: 0; color: white; font-size: 28px; font-weight: 800; letter-spacing: -0.025em; }
        .content { padding: 40px 30px; color: #000000; }
        .footer { padding: 30px 20px; text-align: center; color: #64748b; font-size: 12px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
        .button { display: inline-block; padding: 12px 24px; background: ${BRAND_COLOR}; color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
        .highlight { color: ${BRAND_COLOR}; font-weight: 700; }
        p { margin-bottom: 20px; color: #334155; }
        .card { background: #f8fafc; padding: 20px; border-radius: 12px; margin: 20px 0; border: 1px solid #e2e8f0; color: #000000; }
        .status-badge { display: inline-block; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
        .status-success { background: #dcfce7; color: #166534; }
        .status-error { background: #fee2e2; color: #991b1b; }
        ul { color: #334155; }
        li { margin-bottom: 8px; }
    </style>
</head>
<body>
    <div style="display: none; max-height: 0px; overflow: hidden;">
        ${previewText}
    </div>
    <div class="container">
        <div class="header">
            <h1 style="color: white !important;">${APP_NAME}</h1>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            ${showVendorLogin ? `<div style="margin-bottom: 25px;">
                <a href="https://partner.partydial.com/login" class="button" style="background-color: ${BG_COLOR} !important; color: white !important; margin-top: 0; font-size: 13px;">Vendor Login</a>
            </div>` : ''}
            <p style="margin-bottom: 10px; color: #64748b;">&copy; ${new Date().getFullYear()} PARTYDIAL</p>
            <p style="margin-bottom: 5px; color: #64748b;">A Platform by Preet Tech</p>
            <p style="font-size: 10px; opacity: 0.8; color: #94a3b8;">All billing and operations managed exclusively by Preet Tech</p>
        </div>
    </div>
</body>
</html>
`;

/**
 * Send Email Generic Helper
 */
const sendEmail = async (to, subject, html, text, attachments = []) => {
    if (!to) {
        console.error('Email Error: No recipient address provided');
        return null;
    }

    try {
        // Authenticated user (required for Gmail/Outlook/etc)
        const authenticatedUser = process.env.EMAIL_USER;
        // Preferred 'from' address (might be overridden by some SMTP providers)
        const fromEmail = process.env.EMAIL_FROM || authenticatedUser;
        
        console.log(`Attempting to send email to: ${to} (Subject: ${subject})`);

        const info = await transporter.sendMail({
            from: `"${APP_NAME}" <${fromEmail}>`,
            to,
            subject,
            text: text || 'This email contains important information about your PartyDial account.',
            html,
            attachments,
        });

        console.log('✅ Email sent successfully!');
        return info;
    } catch (error) {
        console.error('❌ Nodemailer Error:', error.message);
        throw error;
    }
};

/**
 * 1. Welcome Email
 */
exports.sendWelcomeEmail = (to, name) => {
    const html = getBaseTemplate(`
        <h2>Welcome to the Party, ${name}! 🎊</h2>
        <p>We're thrilled to have you join <strong>${APP_NAME}</strong>, your destination for discovering extraordinary venues, booking live parties, and planning unforgettable celebrations.</p>
        <div class="card">
            <p><strong>What you can do on PartyDial:</strong></p>
            <ul>
                <li>Discover verified venues &amp; get direct quotes</li>
                <li>Book passes to live DJ nights, rooftop mixers &amp; house parties</li>
                <li>Manage your tickets &amp; event inquiries in one place</li>
            </ul>
        </div>
        <a href="https://www.partydial.com" class="button">Explore PartyDial</a>
    `, "Welcome to PartyDial! Discover verified venues and live parties.", { showVendorLogin: false });

    return sendEmail(to, `Welcome to ${APP_NAME}! 🎊`, html, `Welcome to ${APP_NAME}, ${name}!`);
};

/**
 * 1.b Registration Credentials Email (For Free Listings)
 */
exports.sendRegistrationCredentialsEmail = (to, name, email, password) => {
    const html = getBaseTemplate(`
        <h2>Welcome to PartyDial, ${name}! 🎊</h2>
        <p>Your free venue listing has been successfully created. We've automatically generated an account for you so you can manage your listing anytime.</p>
        
        <div class="card" style="background: #fdf2f8; border: 1px solid #fbcfe8;">
            <p style="margin-bottom: 10px; font-weight: 800; color: #db2777; text-transform: uppercase; font-size: 11px; letter-spacing: 0.1em;">Your Login Credentials</p>
            <p style="margin: 5px 0;"><strong>Login ID:</strong> ${email}</p>
            <p style="margin: 5px 0;"><strong>Password:</strong> <code style="background: #ffffff; padding: 2px 6px; border-radius: 4px; font-weight: 800;">${password}</code></p>
        </div>

        <p><strong>What you can do now:</strong></p>
        <ul>
            <li>Login to the partner portal details</li>
            <li>Complete your venue profile details</li>
            <li>Wait for admin approval to go live</li>
        </ul>
        
        <p style="margin-top: 30px; font-size: 11px; color: #64748b; font-style: italic;">Note: For security reasons, we recommend changing your password after your first login.</p>
    `, "Welcome to PartyDial! Your login credentials are included inside.");

    return sendEmail(to, `Your PartyDial Partner Credentials 🔐`, html, `Welcome to PartyDial, ${name}! Your login: ${email}, Password: ${password}`);
};

/**
 * 2. Profile Incomplete Reminder
 */
exports.sendProfileReminder = (to, name) => {
    const html = getBaseTemplate(`
        <h2>Almost there, ${name}! 🚀</h2>
        <p>Your registration is successful, but your venue profile is not yet visible to potential customers.</p>
        <div class="card" style="border-left: 4px solid #f59e0b; background-color: #fffbeb;">
            <p><strong>⚠️ Visibility Alert:</strong> Incomplete profiles will not be visible on PartyDial until all required information is completed.</p>
        </div>
        <p>Completed profiles get <strong>5x more inquiries</strong> than incomplete ones. Make sure to complete your profile to start receiving leads!</p>
        <div class="card">
            <p><strong>Missing details often include:</strong></p>
            <ul>
                <li>High-quality Gallery Photos</li>
                <li>Clear Pricing & Package Details</li>
                <li>Detailed Venue Description</li>
            </ul>
        </div>
        <p>Jump back in and finish your setup now!</p>
        <a href="https://partner.partydial.com/dashboard/onboarding" class="button">Complete My Profile</a>
    `, "Incomplete profiles will not be visible on PartyDial until completed.");

    return sendEmail(to, "Action Required: Complete your profile to go live 🚀", html, "Your profile is incomplete and not yet visible on PartyDial.");
};

/**
 * 3. Document Submission Received
 */
exports.sendDocVerificationEmail = (to, name) => {
    const html = getBaseTemplate(`
        <h2>Documents Received! 📄</h2>
        <p>Hi ${name}, we've received your business documents for verification.</p>
        <div class="card">
            <p>Our team is currently reviewing them. This process usually takes <strong>24-48 hours</strong>.</p>
            <p>Verification Status: <span class="status-badge" style="background: #e0e7ff; color: #4338ca;">Pending Review</span></p>
        </div>
        <p>Once verified, your venue will gain the <span class="highlight">"Verified Vendor"</span> badge, boosting your trust among customers.</p>
    `, "We've received your documents and they are under review.");

    return sendEmail(to, "Verification Documents Received 📄", html, "Your documents are under review.");
};

/**
 * 4. Document Status Update (Approved/Rejected)
 */
exports.sendDocStatusEmail = (to, name, status, reason = '') => {
    const isApproved = status === 'approved' || status === 'verified';
    const statusText = isApproved ? 'Verified' : 'Action Required';
    const badgeClass = isApproved ? 'status-success' : 'status-error';

    const html = getBaseTemplate(`
        <h2>Verification Update: ${statusText}</h2>
        <p>Hi ${name}, we have an update regarding your document verification.</p>
        <div class="card">
            <p>Status: <span class="status-badge ${badgeClass}">${statusText}</span></p>
            ${isApproved ? 
                '<p>Congratulations! Your venue is now verified. Your listing is live and visible to all users.</p>' : 
                `<p>Unfortunately, we couldn't verify your documents at this time.</p><p><strong>Reason:</strong> ${reason}</p>`
            }
        </div>
        ${!isApproved ? '<a href="https://partner.partydial.com/dashboard/onboarding" class="button">Re-upload Documents</a>' : ''}
    `, `Your verification status has been updated to ${statusText}.`);

    return sendEmail(to, `Verification Update: ${statusText}`, html, `Your verification status: ${statusText}`);
};

/**
 * 5. Forgot Password
 */
exports.sendPasswordResetEmail = (to, resetLink) => {
    const html = getBaseTemplate(`
        <h2>Reset Your Password</h2>
        <p>We received a request to reset your password for your ${APP_NAME} account.</p>
        <p>Click the button below to choose a new password. This link will expire in 1 hour.</p>
        <a href="${resetLink}" class="button">Reset Password</a>
        <p>If you didn't request this, you can safely ignore this email.</p>
    `, "Use this link to reset your PartyDial password.", { showVendorLogin: false });

    return sendEmail(to, "Password Reset Request", html, "Reset your password.");
};

/**
 * 6. Payment Successful Confirmation (Tax invoices are shared manually)
 */
exports.sendPaymentConfirmationEmail = (to, name, planName, amount, invoiceInfo = null) => {
    const isDetailed = !!invoiceInfo;
    const inv = invoiceInfo || {};
    const billing = inv.billingDetails || {};
    const addons = inv.addons || [];
    const discount = inv.discount || 0;
    const basePrice = inv.basePrice || amount;
    const referenceId = inv.paymentId || inv.invoiceNumber || 'PAID';
    const paymentDate = inv.date || new Date().toLocaleDateString('en-IN');

    const html = getBaseTemplate(`
        <div style="text-align: center; margin-bottom: 24px;">
           <h2 style="margin: 0; color: #0f172a; font-size: 22px; font-weight: 600;">Payment Successful</h2>
           <p style="color: #64748b; font-size: 14px; margin-top: 6px;">Thank you for your subscription, ${name}</p>
        </div>

        ${isDetailed ? `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 22px;">
           <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                 <td width="55%" align="left" valign="top">
                    <p style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin: 0 0 6px;">Partner Details</p>
                    <p style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0;">${billing.businessName || billing.name || name}</p>
                    ${billing.address ? `<p style="font-size: 12px; color: #475569; margin: 3px 0 0;">${billing.address}</p>` : ''}
                    ${(billing.city || billing.state || billing.pincode) ? `<p style="font-size: 12px; color: #475569; margin: 2px 0 0;">${[billing.city, billing.state, billing.pincode].filter(Boolean).join(', ')}</p>` : ''}
                    ${billing.gstNumber ? `<p style="font-size: 12px; font-weight: 600; color: #0f172a; margin: 6px 0 0;">GSTIN: ${billing.gstNumber}</p>` : ''}
                 </td>
                 <td width="45%" align="right" valign="top">
                    <p style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin: 0 0 6px;">Payment Summary</p>
                    <p style="font-size: 12px; font-weight: 600; color: #0f172a; margin: 0;">Ref: ${referenceId}</p>
                    <p style="font-size: 12px; color: #475569; margin: 3px 0 0;">${paymentDate}</p>
                    <p style="font-size: 12px; color: #059669; font-weight: 600; margin: 6px 0 0;">Status: Paid</p>
                 </td>
              </tr>
           </table>
        </div>

        <div style="margin-bottom: 18px;">
           <table width="100%" cellpadding="10" cellspacing="0" style="border-collapse: collapse;">
              <thead>
                 <tr style="border-bottom: 1px solid #e2e8f0;">
                    <th align="left" style="font-size: 11px; text-transform: uppercase; color: #64748b;">Description</th>
                    <th align="right" style="font-size: 11px; text-transform: uppercase; color: #64748b;">Amount</th>
                 </tr>
              </thead>
              <tbody>
                 <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td align="left">
                       <p style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0;">${planName}</p>
                       <p style="font-size: 11px; color: #64748b; margin: 2px 0 0;">Partner Membership Plan</p>
                    </td>
                    <td align="right" style="font-size: 13px; font-weight: 600; color: #0f172a;">₹${Number(basePrice).toLocaleString('en-IN')}</td>
                 </tr>
                 ${addons.map(addon => `
                 <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td align="left">
                       <p style="font-size: 13px; font-weight: 600; color: #0f172a; margin: 0;">${addon.name}</p>
                       <p style="font-size: 11px; color: #64748b; margin: 2px 0 0;">Service Add-on</p>
                    </td>
                    <td align="right" style="font-size: 13px; font-weight: 600; color: #0f172a;">₹${Number(addon.price || 0).toLocaleString('en-IN')}</td>
                 </tr>
                 `).join('')}
                 ${discount > 0 ? `
                 <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td align="left">
                       <p style="font-size: 13px; font-weight: 600; color: #059669; margin: 0;">Discount Applied</p>
                    </td>
                    <td align="right" style="font-size: 13px; font-weight: 600; color: #059669;">-₹${Number(discount).toLocaleString('en-IN')}</td>
                 </tr>
                 ` : ''}
              </tbody>
           </table>
        </div>

        <div style="border-top: 2px solid ${BRAND_COLOR}; padding-top: 14px;">
           <table width="100%">
              <tr>
                 <td align="right" style="font-size: 15px; font-weight: 700; color: #0f172a;">Total Paid (GST Included):</td>
                 <td width="130" align="right" style="font-size: 18px; font-weight: 700; color: ${BRAND_COLOR};">₹${Number(amount).toLocaleString('en-IN')}</td>
              </tr>
           </table>
        </div>
        ` : `
        <div class="card">
            <p><strong>Order Details:</strong></p>
            <p>Plan: <span class="highlight">${planName}</span></p>
            <p>Amount Paid: <span class="highlight">₹${Number(amount).toLocaleString('en-IN')}</span></p>
            <p>Date: ${paymentDate}</p>
        </div>
        <p>Your subscription is now active. You can access all features of ${planName}.</p>
        `}
        <div style="text-align: center; margin-top: 26px;">
           <p style="color: #64748b; font-size: 12px; margin-bottom: 18px;">
             Your membership is now active. GST tax invoices are shared manually by our billing team on request.
           </p>
           <a href="https://partner.partydial.com/dashboard" class="button" style="color: white !important;">Open Partner Dashboard</a>
        </div>
    `, `Payment confirmation for ₹${Number(amount).toLocaleString('en-IN')} - ${planName}`);

    return sendEmail(to, `Payment Confirmed: ${planName} - PartyDial`, html, `Your payment of INR ${Number(amount).toLocaleString('en-IN')} for ${planName} was successful. GST tax invoices are shared manually on request.`);
};

/**
 * 7 & 8. Admin Profile Approval/Rejection
 */
exports.sendProfileStatusEmail = (to, name, approved, reason = '') => {
    const statusText = approved ? 'Approved' : 'Rejected';
    const badgeClass = approved ? 'status-success' : 'status-error';

    const html = getBaseTemplate(`
        <h2>Profile Listing: ${statusText}</h2>
        <p>Hi ${name},</p>
        <p>The admin team has reviewed your venue listing.</p>
        <div class="card">
            <p>Status: <span class="status-badge ${badgeClass}">${statusText}</span></p>
            ${approved ? 
                '<p>Your venue listing has been approved and is now live on PartyDial!</p>' : 
                `<p>Your venue listing was not approved at this time.</p><p><strong>Reason:</strong> ${reason}</p>`
            }
        </div>
        ${!approved ? '<a href="https://partner.partydial.com/dashboard/profile" class="button">Update Profile</a>' : ''}
    `, `Your venue profile has been ${statusText}.`);

    return sendEmail(to, `Venue Profile ${statusText}`, html, `Your venue profile status: ${statusText}`);
};

/**
 * 9. Payment Reminder (Automated)
 */
exports.sendPaymentReminderEmail = (to, name) => {
    const html = getBaseTemplate(`
        <h2>Don't Miss Out on Your Next Booking! 📈</h2>
        <p>Hi ${name},</p>
        <p>Your venue profile is ready, but you're currently missing out on business. To start receiving direct leads and appearing in customer searches, you need to active your subscription.</p>
        <div class="card">
            <p><strong>Standard Benefits:</strong></p>
            <ul>
                <li>Direct leads on WhatsApp/Phone</li>
                <li>Visibility to 1000+ monthly visitors</li>
                <li>"Verified Partner" badge upon approval</li>
                <li>Full control over pricing & packages</li>
            </ul>
        </div>
        <p>Upgrade now and start growing your venue business today.</p>
        <a href="https://partner.partydial.com/dashboard/pricing" class="button">Activate My Plan</a>
    `, "Active your subscription to start receiving leads and growing your business.");

    return sendEmail(to, "Action Required: Active Your Venue Subscription 📈", html, "Active your subscription on PartyDial to start receiving leads.");
};

/**
 * 10. New Lead Notification (Central Admin/Leads Email)
 */
exports.sendLeadNotificationEmail = (to, leadData) => {
    const html = getBaseTemplate(`
        <h2>New Lead Received! 🎊</h2>
        <p>A new inquiry has been submitted on PartyDial. Here are the details:</p>
        <div class="card">
            <p><strong>Customer Details:</strong></p>
            <ul>
                <li><strong>Name:</strong> ${leadData.name}</li>
                <li><strong>Phone:</strong> ${leadData.phone || leadData.number}</li>
                <li><strong>Email:</strong> ${leadData.email || 'N/A'}</li>
            </ul>
        </div>
        <div class="card" style="border-left: 4px solid ${BRAND_COLOR}">
            <p><strong>Event Requirements:</strong></p>
            <ul>
                <li><strong>Event Type:</strong> ${leadData.eventType}</li>
                <li><strong>Guests:</strong> ${leadData.guests || leadData.pax || leadData.guestCapacity}</li>
                <li><strong>Date:</strong> ${leadData.eventDate || leadData.date || 'N/A'}</li>
                <li><strong>Pincode:</strong> ${leadData.pincode || 'N/A'}</li>
            </ul>
        </div>
        ${leadData.notes || leadData.eventDetails ? `
        <div class="card">
            <p><strong>Additional Notes:</strong></p>
            <p>${leadData.notes || leadData.eventDetails}</p>
        </div>` : ''}
        <p>This lead has been recorded in the database and is ready for matching.</p>
        <a href="https://admin.partydial.com/leads" class="button">View All Leads</a>
    `, `New ${leadData.eventType} inquiry from ${leadData.name} (${leadData.guests} guests).`);

    return sendEmail(to, `New Lead Alert: ${leadData.eventType} in ${leadData.pincode || 'Location'} 🎊`, html, `New lead from ${leadData.name}`);
};

/**
 * 10b. Bulk Lead Notification (For Venues)
 */
exports.sendBulkLeadNotificationEmail = (to, venueName, count) => {
    const html = getBaseTemplate(`
        <h2>Great News, ${venueName}! 🎊</h2>
        <p>You have just received <strong>${count} new leads</strong> on PartyDial.</p>
        <p>These leads have been matched to your venue based on your location and capacity.</p>
        <div class="card" style="border-left: 4px solid ${BRAND_COLOR}">
            <p><strong>Action Required:</strong></p>
            <p>Log in to your partner dashboard immediately to view the contact details and connect with these potential customers before other venues do.</p>
        </div>
        <a href="https://partner.partydial.com/dashboard" class="button" style="color: #ffffff !important;">Login in Dashboard</a>
    `, `You have received ${count} new leads on PartyDial.`);

    return sendEmail(to, `🚀 ${count} New Leads Assigned to ${venueName}!`, html, `You have received ${count} new leads.`);
};

/**
 * 11. Membership Quotation/Proposal
 */
exports.sendQuotationEmail = (to, venueName, planName, amount, checkoutLink, detailsOrAttachments = {}) => {
    const details = Array.isArray(detailsOrAttachments) ? {} : (detailsOrAttachments || {});
    const durationMap = {
        quarterly: 'Quarterly (3 Months)',
        halfYearly: 'Half-Yearly (6 Months)',
        annually: 'Annual (12 Months)'
    };
    const durationLabel = durationMap[details.billingDuration] || 'Membership Plan';
    const quoteNo = details.quoteNo || '';
    const recipientGreeting = details.ownerName ? `${details.ownerName} (${venueName})` : venueName;
    const baseAmount = Number(details.baseAmount || 0);
    const discountAmount = Number(details.discountAmount || 0);
    const addonsList = Array.isArray(details.addons) ? details.addons : [];
    const safeCheckoutLink = checkoutLink || 'https://partner.partydial.com/checkout';
    const dateLabel = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    const addonsHtml = addonsList.map((a) => `
        <tr>
            <td style="padding: 8px 0; font-size: 13px; color: #475569; border-bottom: 1px solid #e2e8f0;">Add-on: ${a.name}</td>
            <td align="right" style="padding: 8px 0; font-size: 13px; font-weight: 600; color: #1e293b; border-bottom: 1px solid #e2e8f0;">₹${Number(a.price || 0).toLocaleString('en-IN')}</td>
        </tr>
    `).join('');

    const html = getBaseTemplate(`
        <div style="text-align: center; margin-bottom: 24px;">
           <h2 style="margin: 0; color: #0f172a; font-size: 22px; font-weight: 600;">Membership Proposal</h2>
           <p style="color: #64748b; font-size: 13px; margin: 6px 0 0;">Prepared for ${venueName}${details.city ? ` • ${details.city}` : ''}</p>
        </div>

        <p style="margin: 0 0 12px; color: #334155; font-size: 14px; line-height: 1.6;">Hi ${recipientGreeting},</p>
        <p style="margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.6;">
           Thank you for connecting with PartyDial. Here is your tailored membership quotation designed to maximize direct client inquiries and bookings for your venue.
        </p>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin-bottom: 18px;">
           <table width="100%" cellpadding="0" cellspacing="0">
              ${quoteNo ? `<tr><td style="font-size: 12px; color: #64748b; padding: 3px 0;">Quotation No</td><td align="right" style="font-size: 12px; font-weight: 600; color: #0f172a;">${quoteNo}</td></tr>` : ''}
              <tr><td style="font-size: 12px; color: #64748b; padding: 3px 0;">Issue Date</td><td align="right" style="font-size: 12px; font-weight: 600; color: #0f172a;">${dateLabel}</td></tr>
              <tr><td style="font-size: 12px; color: #64748b; padding: 3px 0;">Billing Cycle</td><td align="right" style="font-size: 12px; font-weight: 600; color: #0f172a;">${durationLabel}</td></tr>
              ${details.gstNumber ? `<tr><td style="font-size: 12px; color: #64748b; padding: 3px 0;">Partner GSTIN</td><td align="right" style="font-size: 12px; font-weight: 600; color: #0f172a;">${details.gstNumber}</td></tr>` : ''}
           </table>
        </div>

        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 22px;">
           <p style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin: 0 0 12px;">Investment Summary</p>
           <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                 <td style="padding: 8px 0; font-size: 14px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #e2e8f0;">${planName}</td>
                 <td align="right" style="padding: 8px 0; font-size: 14px; font-weight: 600; color: #0f172a; border-bottom: 1px solid #e2e8f0;">₹${(baseAmount > 0 ? baseAmount : Number(amount)).toLocaleString('en-IN')}</td>
              </tr>
              ${addonsHtml}
              ${discountAmount > 0 ? `
              <tr>
                 <td style="padding: 8px 0; font-size: 13px; color: #059669; border-bottom: 1px solid #e2e8f0;">Special Discount</td>
                 <td align="right" style="padding: 8px 0; font-size: 13px; font-weight: 600; color: #059669; border-bottom: 1px solid #e2e8f0;">-₹${discountAmount.toLocaleString('en-IN')}</td>
              </tr>` : ''}
              <tr>
                 <td style="padding: 12px 0 0; font-size: 15px; font-weight: 700; color: #0f172a;">Total Payable (GST Included)</td>
                 <td align="right" style="padding: 12px 0 0; font-size: 18px; font-weight: 700; color: ${BRAND_COLOR};">₹${Number(amount).toLocaleString('en-IN')}</td>
              </tr>
           </table>
           <p style="font-size: 12px; color: #64748b; margin: 14px 0 0; line-height: 1.5;">
              Includes priority search placement in your city, matched lead set distribution, WhatsApp &amp; phone lead notifications, and Partner Dashboard access.
           </p>
        </div>

        <div style="text-align: center; margin: 28px 0 18px;">
           <a href="${safeCheckoutLink}" class="button" style="padding: 15px 32px !important; border-radius: 12px !important; font-size: 14px !important; font-weight: 600 !important; color: white !important; text-decoration: none;">
              Activate Membership Now
           </a>
           <p style="font-size: 11px; color: #94a3b8; margin: 12px 0 4px;">Secure checkout powered by Razorpay • Valid for 15 days</p>
           <p style="font-size: 11px; color: #94a3b8; word-break: break-all; margin: 0;">Direct link: ${safeCheckoutLink}</p>
        </div>

        <div style="border-top: 1px solid #f1f5f9; margin-top: 24px; padding-top: 18px; text-align: center;">
           <p style="font-size: 12px; color: #64748b; margin: 0;">Need assistance? Reply to this email or contact support@partydial.com.</p>
        </div>
    `, `Membership Proposal for ${venueName}`);

    return sendEmail(to, `Membership Proposal: ${venueName} - PartyDial`, html, `Proposal for ${planName} (Total: INR ${Number(amount).toLocaleString('en-IN')}). Activate here: ${safeCheckoutLink}`);
};

/**
 * 12. Client-Facing Event Quotation Email (sent from Vendor to Client)
 */
exports.sendClientQuotationEmail = (to, data, attachments = []) => {
    const { clientName, venueName, venueEmail, eventType, eventDate, guestCount, lineItems = [], subtotal, gstRate, gstAmount, total, specialRequests, signatory } = data;

    const lineItemsHtml = lineItems.filter(i => i.label && i.amount > 0).map(item => `
        <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 10px 0; font-size: 13px; color: #334155;">${item.label}</td>
            <td align="right" style="padding: 10px 0; font-size: 13px; font-weight: 700; color: #1e293b;">₹${Number(item.amount).toLocaleString('en-IN')}</td>
        </tr>
    `).join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quotation from ${venueName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #8B5CF6, #EC4899); padding: 40px 30px; text-align: center;">
            <h1 style="margin: 0; color: white; font-size: 26px; font-weight: 800; letter-spacing: -0.025em;">${venueName}</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0; font-size: 14px;">Event Quotation & Proposal</p>
        </div>

        <!-- Content -->
        <div style="padding: 40px 35px;">
            <h2 style="color: #1e293b; font-size: 20px; margin: 0 0 8px;">Dear ${clientName},</h2>
            <p style="color: #64748b; font-size: 14px; margin: 0 0 30px; line-height: 1.6;">Thank you for your interest! Please find below your personalized event proposal and cost breakdown for your upcoming event.</p>

            <!-- Event Details -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
                <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.1em; margin: 0 0 15px;">Event Details</p>
                <table width="100%" cellpadding="0" cellspacing="0">
                    ${eventType ? `<tr><td style="font-size: 12px; color: #64748b; padding: 4px 0;">Event Type</td><td align="right" style="font-size: 12px; font-weight: 700; color: #1e293b;">${eventType}</td></tr>` : ''}
                    ${eventDate ? `<tr><td style="font-size: 12px; color: #64748b; padding: 4px 0;">Event Date</td><td align="right" style="font-size: 12px; font-weight: 700; color: #1e293b;">${eventDate}</td></tr>` : ''}
                    ${guestCount ? `<tr><td style="font-size: 12px; color: #64748b; padding: 4px 0;">Guest Count</td><td align="right" style="font-size: 12px; font-weight: 700; color: #1e293b;">${guestCount} Pax</td></tr>` : ''}
                </table>
            </div>

            <!-- Line Items -->
            ${lineItemsHtml ? `
            <div style="margin-bottom: 25px;">
                <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.1em; margin: 0 0 12px;">Services Included</p>
                <table width="100%" cellpadding="0" cellspacing="0">
                    ${lineItemsHtml}
                </table>
            </div>` : ''}

            <!-- Financial Summary -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
                <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.1em; margin: 0 0 15px;">Financial Summary</p>
                <table width="100%" cellpadding="0" cellspacing="0">
                    <tr><td style="font-size: 13px; color: #64748b; padding: 4px 0;">Subtotal</td><td align="right" style="font-size: 13px; color: #1e293b;">₹${Number(subtotal).toLocaleString('en-IN')}</td></tr>
                    ${gstRate > 0 ? `<tr><td style="font-size: 13px; color: #64748b; padding: 4px 0;">GST (${gstRate}%)</td><td align="right" style="font-size: 13px; color: #1e293b;">₹${Number(gstAmount).toLocaleString('en-IN')}</td></tr>` : ''}
                    <tr><td colspan="2"><div style="border-top: 1px solid #e2e8f0; margin: 10px 0;"></div></td></tr>
                    <tr><td style="font-size: 15px; font-weight: 800; color: #1e293b; padding: 4px 0;">Grand Total</td><td align="right" style="font-size: 18px; font-weight: 800; color: #8B5CF6;">₹${Number(total).toLocaleString('en-IN')}</td></tr>
                </table>
            </div>

            ${specialRequests ? `
            <div style="background: #fffbeb; border: 1px solid #fef08a; border-radius: 12px; padding: 15px; margin-bottom: 25px;">
                <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #a16207; letter-spacing: 0.1em; margin: 0 0 8px;">Special Notes</p>
                <p style="font-size: 13px; color: #713f12; margin: 0; line-height: 1.5;">${specialRequests}</p>
            </div>` : ''}

            <p style="color: #64748b; font-size: 13px; line-height: 1.6;">To confirm your booking or for any questions, simply reply to this email or contact us directly. We look forward to making your event truly special!</p>

            <!-- Signatory -->
            <div style="margin-top: 35px; padding-top: 25px; border-top: 1px solid #e2e8f0;">
                <div style="width: 140px; border-top: 2px solid #94a3b8; padding-top: 10px;">
                    <p style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 0;">${signatory || venueName}</p>
                    <p style="font-size: 11px; color: #64748b; margin: 3px 0 0;">Authorized Signatory</p>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div style="padding: 25px 30px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
            <p style="color: #64748b; font-size: 12px; margin: 0;">This quotation was sent via <strong>Party Dial</strong> on behalf of ${venueName}</p>
            ${venueEmail ? `<p style="color: #94a3b8; font-size: 11px; margin: 5px 0 0;">Sent from: ${venueEmail}</p>` : ''}
        </div>
    </div>
</body>
</html>`;

    return sendEmail(to, `Event Proposal from ${venueName} 🎊`, html, `Dear ${clientName}, please find your event quotation from ${venueName} attached.`, attachments);
};

exports.sendSubscriptionActivatedEmail = (to, name, planName, expiryDate) => {
    const html = getBaseTemplate(`
        <div style="text-align: center; margin-bottom: 30px;">
           <h2 style="margin: 0;">Subscription Activated! 🎉</h2>
           <p style="color: #64748b; font-size: 14px;">Congratulations, ${name}!</p>
        </div>
        <p>Your venue has been successfully granted a subscription on PartyDial.</p>
        <div class="card">
           <p style="margin: 0; font-size: 14px;"><strong>Plan:</strong> ${planName}</p>
           <p style="margin: 5px 0 0; font-size: 14px;"><strong>Valid Until:</strong> ${expiryDate}</p>
        </div>
        <p>You can now log in to your partner dashboard to view and manage leads corresponding to your new access level.</p>
        <div style="text-align: center;">
            <a href="https://partner.partydial.com/login" class="button">Go to Dashboard</a>
        </div>
    `, 'Your PartyDial subscription has been activated!');
    
    return sendEmail(to, 'Your Subscription is Active!', html);
};

/**
 * 9. Party Booking Confirmation, Receipt & Genuine QR Ticket Passes
 */
exports.sendPartyTicketEmail = (to, booking, attachments = []) => {
    const tickets = Array.isArray(booking.tickets) ? booking.tickets : [];
    const items = Array.isArray(booking.items) ? booking.items : [];

    const ticketsHtml = tickets
        .map(
            (t, idx) => `
            <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 14px; text-align: center;">
                <p style="margin: 0 0 6px; font-size: 11px; font-weight: 800; color: #e11d48; text-transform: uppercase;">Pass ${idx + 1} of ${tickets.length} • ${t.tierName}</p>
                <img src="cid:ticket-qr-${idx}" alt="QR Code for ${t.ticketId}" width="160" height="160" style="display: block; margin: 10px auto; border-radius: 8px; background: #ffffff; padding: 6px; border: 1px solid #e2e8f0;" />
                <p style="margin: 6px 0 0; font-family: monospace; font-size: 12px; font-weight: 700; color: #0f172a;">${t.ticketId}</p>
            </div>
        `
        )
        .join('');

    const html = getBaseTemplate(
        `
        <div style="text-align: center; margin-bottom: 24px;">
            <span class="status-badge status-success">${booking.totalPaid === 0 ? 'RSVP Confirmed' : 'Payment Successful'}</span>
            <h2 style="margin: 12px 0 6px; color: #0f172a;">Your Party Pass &amp; Receipt</h2>
            <p style="color: #64748b; font-size: 14px; margin: 0;">Booking ID: <strong>${booking.bookingCode}</strong></p>
        </div>

        <div class="card">
            <p style="margin: 0 0 6px; font-size: 16px; font-weight: 800; color: #0f172a;">${booking.partyTitle}</p>
            <p style="margin: 0 0 6px; font-size: 13px; color: #475569;"><strong>Date &amp; Time:</strong> ${booking.partyDateLabel} • ${booking.partyTimeLabel}</p>
            <p style="margin: 0 0 6px; font-size: 13px; color: #475569;"><strong>Host:</strong> ${booking.hostName}</p>
            <p style="margin: 0; font-size: 13px; color: #047857;"><strong>Unlocked Venue Address:</strong> ${booking.revealedAddress}</p>
        </div>

        <h3 style="font-size: 14px; color: #0f172a; margin: 22px 0 10px;">Your Gate Entry QR Passes</h3>
        ${ticketsHtml}

        <div class="card" style="background: #ffffff;">
            <p style="margin: 0 0 10px; font-size: 13px; font-weight: 800; color: #0f172a; text-transform: uppercase;">Payment Receipt</p>
            <p style="margin: 0 0 6px; font-size: 12px; color: #64748b;">Receipt No: <strong>${booking.receiptNumber || booking.bookingCode}</strong> • Txn: <strong>${booking.transactionId || 'FREE_RSVP'}</strong></p>
            <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse: collapse; font-size: 13px; margin-top: 8px;">
                ${items
                    .map(
                        (item) => `
                    <tr style="border-bottom: 1px solid #f1f5f9;">
                        <td align="left" style="color: #334155;">${item.qty} × ${item.tierName}</td>
                        <td align="right" style="font-weight: 700; color: #0f172a;">${item.unitPrice === 0 ? 'FREE' : `₹${(item.qty * item.unitPrice).toLocaleString('en-IN')}`}</td>
                    </tr>`
                    )
                    .join('')}
                <tr>
                    <td align="left" style="color: #64748b;">Tax (18% GST)</td>
                    <td align="right" style="color: #334155;">₹${Number(booking.gstAmount || 0).toLocaleString('en-IN')}</td>
                </tr>
                ${Number(booking.discountAmount || 0) > 0 ? `
                <tr>
                    <td align="left" style="color: #e11d48;">Promo Discount</td>
                    <td align="right" style="color: #e11d48; font-weight: 700;">-₹${Number(booking.discountAmount).toLocaleString('en-IN')}</td>
                </tr>` : ''}
                <tr style="border-top: 2px solid #e2e8f0;">
                    <td align="left" style="font-size: 15px; font-weight: 800; color: #0f172a; padding-top: 10px;">Total Paid</td>
                    <td align="right" style="font-size: 16px; font-weight: 800; color: #e11d48; padding-top: 10px;">${booking.totalPaid === 0 ? 'FREE' : `₹${Number(booking.totalPaid).toLocaleString('en-IN')}`}</td>
                </tr>
            </table>
        </div>

        <p style="font-size: 12px; color: #64748b; text-align: center;">Your PDF ticket &amp; receipt is attached to this email.</p>
    `,
        `Your PartyDial ticket & receipt for ${booking.partyTitle} (${booking.bookingCode})`,
        { showVendorLogin: false }
    );

    return sendEmail(
        to,
        `Your Party Pass & Receipt: ${booking.partyTitle} (${booking.bookingCode})`,
        html,
        `Booking confirmed (${booking.bookingCode}) for ${booking.partyTitle}. Attached is your PDF ticket and payment receipt.`,
        attachments
    );
};

/**
 * 8. Partner Venue Handover & Login Credentials Email (Admin -> Partner)
 */
exports.sendPartnerVenueCredentialsEmail = (
    to,
    ownerName,
    venueName,
    loginEmail,
    password,
    loginUrl = 'https://partner.partydial.com/login',
    planLabel = ''
) => {
    const recipientName = ownerName || venueName || 'Partner';
    const planBlock = planLabel
        ? `<p style="margin: 8px 0 0; font-size: 13px; color: #047857; font-weight: 700;">Active Plan: ${planLabel}</p>`
        : `<p style="margin: 8px 0 0; font-size: 13px; color: #475569;">Access Level: Venue Owner Portal Access</p>`;

    const html = getBaseTemplate(`
        <h2>Welcome to ${APP_NAME} Partner Portal!</h2>
        <p>Hi <strong>${recipientName}</strong>,</p>
        <p>Your venue listing <strong>${venueName}</strong> is now live on ${APP_NAME} and partner dashboard access has been assigned to your email account.</p>

        <div class="card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px; margin: 20px 0;">
            <p style="margin: 0 0 10px; font-weight: 700; color: #e11d48; text-transform: uppercase; font-size: 11px; letter-spacing: 0.08em;">
                Partner Portal Login Details
            </p>
            <p style="margin: 6px 0; font-size: 14px;"><strong>Login ID (Email):</strong> ${loginEmail}</p>
            <p style="margin: 6px 0; font-size: 14px;"><strong>Password:</strong> <code style="background: #ffffff; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 6px; font-weight: 700; color: #0f172a;">${password}</code></p>
            ${planBlock}
        </div>

        <p style="font-size: 14px; color: #334155;">Sign in to manage your photos, pricing, event inquiries, and subscription plan anytime:</p>
        <a href="${loginUrl}" class="button" style="display: inline-block; margin: 12px 0; padding: 12px 24px; background: #e11d48; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 700;">
            Login to Partner Portal
        </a>

        <p style="margin-top: 24px; font-size: 12px; color: #64748b;">
            For security, please update your password from your account settings after your first login.
        </p>
    `, `Your PartyDial Partner access for ${venueName} is ready.`);

    return sendEmail(
        to,
        `Your PartyDial Partner Access for ${venueName}`,
        html,
        `Hi ${recipientName}, your venue "${venueName}" is assigned to your PartyDial Partner account. Login at ${loginUrl} with ID: ${loginEmail} and Password: ${password}`
    );
};
