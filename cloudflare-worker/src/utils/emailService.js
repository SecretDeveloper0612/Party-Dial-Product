const APP_NAME = 'PartyDial';
const BRAND_COLOR = '#8B5CF6'; // Violet-500
const SECONDARY_COLOR = '#EC4899'; // Pink-500

const getBaseTemplate = (content, previewText) => `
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
        .button { display: inline-block; padding: 12px 24px; background: ${BRAND_COLOR}; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="color: white !important;">${APP_NAME}</h1>
        </div>
        <div class="content">
            ${content}
        </div>
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} PARTYDIAL</p>
        </div>
    </div>
</body>
</html>
`;

export const sendEmail = async (env, to, subject, html, text, attachments = []) => {
    if (!to) return null;

    try {
        const fromEmail = env.EMAIL_FROM || "noreply@partydial.com";
        const resendApiKey = env.RESEND_API_KEY;
        
        if (!resendApiKey) {
            throw new Error("RESEND_API_KEY is missing! Hostinger SMTP blocks Cloudflare Workers, so you must use Resend to send emails. Please add your Resend API Key to Cloudflare secrets.");
        }

        const payload = {
            from: `PartyDial <${fromEmail}>`,
            to: [to],
            subject: subject,
            html: html,
            text: text || subject,
        };

        if (attachments && attachments.length > 0) {
            payload.attachments = attachments.map(att => ({
                filename: att.filename,
                content: att.content // Resend accepts Base64 natively
            }));
        }

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${resendApiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`Resend Error: ${response.status} ${JSON.stringify(errorData)}`);
        }

        console.log('✅ Email sent successfully via Resend!');
        return { status: 'success' };
    } catch (error) {
        console.error('❌ Mailer Error:', error.message);
        throw error;
    }
};

export const sendPasswordResetEmail = (env, to, resetLink) => {
    const html = getBaseTemplate(`
        <h2>Reset Your Password</h2>
        <p>We received a request to reset your password for your ${APP_NAME} account.</p>
        <p>Click the button below to choose a new password. This link will expire in 1 hour.</p>
        <a href="${resetLink}" class="button">Reset Password</a>
        <p>If you didn't request this, you can safely ignore this email.</p>
    `, "Use this link to reset your password.");

    return sendEmail(env, to, "Password Reset Request", html, "Reset your password.");
};

export const sendQuotationEmail = (env, to, venueName, planName, amount, checkoutLink, attachments = []) => {
    const html = getBaseTemplate(`
        <div style="text-align: center; margin-bottom: 30px;">
           <h2 style="margin: 0; color: #1e293b;">Executive Membership Proposal 📈</h2>
           <p style="color: #64748b; font-size: 14px; margin-top: 5px;">Prepared for ${venueName}</p>
        </div>

        <p>Hi ${venueName},</p>
        <p>We are excited to share our specialized growth proposal for your venue. Based on our latest analysis, the <strong>${planName}</strong> is perfectly suited to maximize your lead generation on PartyDial.</p>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 25px; margin: 25px 0;">
           <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; margin-bottom: 10px;">Investment Summary</p>
           <table width="100%">
              <tr>
                 <td style="font-size: 15px; font-weight: 700; color: #1e293b;">${planName}</td>
                 <td align="right" style="font-size: 18px; font-weight: 800; color: ${BRAND_COLOR};">₹${Number(amount).toLocaleString()}</td>
              </tr>
           </table>
           <p style="font-size: 11px; color: #64748b; margin-top: 10px; line-height: 1.4;">This proposal includes full visibility in your city, direct WhatsApp leads, and a priority placement badge for 1 year.</p>
        </div>

        <div style="text-align: center; margin-top: 35px;">
           <a href="${checkoutLink}" class="button" style="padding: 18px 35px !important; border-radius: 14px !important; font-size: 13px !important; letter-spacing: 0.5px !important; color: white !important;">
              Activate Membership Now
           </a>
           <p style="font-size: 10px; color: #94a3b8; margin-top: 15px;">Secure checkout processed via Razorpay</p>
        </div>

        <div style="border-top: 1px solid #f1f5f9; margin-top: 40px; padding-top: 30px; text-align: center;">
           <p style="font-size: 12px; color: #64748b;">Let's grow your business together!</p>
        </div>
    `, `Specialized Growth Proposal for ${venueName}.`);

    return sendEmail(env, to, `Exclusive Growth Proposal: ${venueName} x PartyDial 🎊`, html, `Proposal for ${planName} membership.`, attachments);
};

export const sendWelcomeEmail = (env, to, name) => {
    const html = getBaseTemplate(`
        <h2>Welcome to ${APP_NAME}, ${name || 'Partner'}!</h2>
        <p>Your partner account is active and ready. Complete your venue profile to start receiving verified event inquiries.</p>
        <a href="https://partner.partydial.com/login" class="button">Go to Partner Portal</a>
    `, `Welcome to ${APP_NAME}`);
    return sendEmail(env, to, `Welcome to ${APP_NAME}!`, html, `Welcome to ${APP_NAME}.`);
};

export const sendRegistrationCredentialsEmail = (env, to, name, email, password) => {
    const html = getBaseTemplate(`
        <h2>Your ${APP_NAME} Partner Account is Ready</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>Thank you for listing your venue on ${APP_NAME}. Use these credentials to sign in to your Partner Dashboard:</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0;">
           <p style="margin: 4px 0;"><strong>Login URL:</strong> <a href="https://partner.partydial.com/login">https://partner.partydial.com/login</a></p>
           <p style="margin: 4px 0;"><strong>Email:</strong> ${email}</p>
           <p style="margin: 4px 0;"><strong>Temporary Password:</strong> ${password}</p>
        </div>
        <a href="https://partner.partydial.com/login" class="button">Sign In to Partner Portal</a>
    `, `Your PartyDial Partner login credentials`);
    return sendEmail(env, to, `Your ${APP_NAME} Partner Login Details`, html, `Login URL: https://partner.partydial.com/login | Email: ${email}`);
};

export const sendProfileReminder = (env, to, name) => {
    const html = getBaseTemplate(`
        <h2>Complete Your Venue Profile on ${APP_NAME}</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>Your venue listing is still incomplete. Add photos, capacity, and pricing so customers can discover and enquire with you.</p>
        <a href="https://partner.partydial.com/login" class="button">Complete Venue Profile</a>
    `, `Complete your PartyDial venue profile`);
    return sendEmail(env, to, `Action Required: Complete Your ${APP_NAME} Venue Listing`, html);
};

export const sendDocVerificationEmail = (env, to, name) => {
    const html = getBaseTemplate(`
        <h2>Verification Documents Received</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>Thank you for submitting your venue verification documents. Our team is reviewing them and will update your status shortly.</p>
    `, `Verification documents received`);
    return sendEmail(env, to, `Documents Received for ${APP_NAME} Verification`, html);
};

export const sendDocStatusEmail = (env, to, name, status, reason = '') => {
    const html = getBaseTemplate(`
        <h2>Document Verification Update: ${status}</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>Your verification status is now <strong>${status}</strong>.</p>
        ${reason ? `<p><strong>Notes:</strong> ${reason}</p>` : ''}
        <a href="https://partner.partydial.com/dashboard" class="button">Open Partner Dashboard</a>
    `, `Verification status updated`);
    return sendEmail(env, to, `${APP_NAME} Verification Update: ${status}`, html);
};

export const sendProfileStatusEmail = (env, to, name, approved, reason = '') => {
    const statusText = approved ? 'Approved & Live' : 'Needs Attention';
    const html = getBaseTemplate(`
        <h2>Venue Listing ${statusText}</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>${approved
            ? 'Great news! Your venue listing has been approved and is now live on PartyDial.'
            : `Your venue listing was not approved yet.${reason ? ` Reason: ${reason}` : ''}`}</p>
        <a href="https://partner.partydial.com/dashboard" class="button">View Dashboard</a>
    `, `Venue listing ${statusText}`);
    return sendEmail(env, to, `${APP_NAME} Venue Status: ${statusText}`, html);
};

export const sendPaymentConfirmationEmail = (env, to, name, planName, amount, invoiceInfo = null) => {
    const html = getBaseTemplate(`
        <h2>Membership Activated</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>We received your payment of <strong>₹${Number(amount || 0).toLocaleString('en-IN')}</strong> for <strong>${planName}</strong>.</p>
        ${invoiceInfo?.invoiceNumber ? `<p><strong>Reference:</strong> ${invoiceInfo.invoiceNumber}</p>` : ''}
        <a href="https://partner.partydial.com/dashboard" class="button">Go to Dashboard</a>
    `, `Payment confirmed for ${planName}`);
    return sendEmail(env, to, `${APP_NAME} Payment Confirmed: ${planName}`, html);
};

export const sendSubscriptionActivatedEmail = (env, to, name, planName, expiryDate) => {
    const html = getBaseTemplate(`
        <h2>Paid Partner Access Activated</h2>
        <p>Hi ${name || 'Partner'},</p>
        <p>Your plan <strong>${planName}</strong> is now active until <strong>${expiryDate}</strong>.</p>
        <a href="https://partner.partydial.com/dashboard" class="button">Open Partner Dashboard</a>
    `, `${planName} activated`);
    return sendEmail(env, to, `${APP_NAME} Subscription Activated: ${planName}`, html);
};

export const sendClientQuotationEmail = (env, to, data = {}, attachments = []) => {
    const clientName = data.clientName || 'Guest';
    const venueName = data.venueName || 'PartyDial Venue';
    const total = Number(data.totalAmount || data.amount || 0);
    const html = getBaseTemplate(`
        <h2>Event Quotation from ${venueName}</h2>
        <p>Hi ${clientName},</p>
        <p>Please find attached your event quotation${total > 0 ? ` for <strong>₹${total.toLocaleString('en-IN')}</strong>` : ''}.</p>
        ${data.eventDate ? `<p><strong>Event Date:</strong> ${data.eventDate}</p>` : ''}
        ${data.guests ? `<p><strong>Guests:</strong> ${data.guests}</p>` : ''}
        ${data.notes ? `<p>${data.notes}</p>` : ''}
    `, `Quotation from ${venueName}`);
    return sendEmail(env, to, `Event Quotation from ${venueName} - ${APP_NAME}`, html, `Quotation from ${venueName}`, attachments);
};

export const sendLeadNotificationEmail = (env, to, leadData = {}) => {
    const html = getBaseTemplate(`
        <h2>New Customer Inquiry Received</h2>
        <p><strong>Name:</strong> ${leadData.name || 'Guest'}</p>
        <p><strong>Phone:</strong> ${leadData.phone || 'Provided in Dashboard'}</p>
        <p><strong>Event:</strong> ${leadData.eventType || 'Event'} (${leadData.guests || '-'} guests)</p>
        ${leadData.eventDate ? `<p><strong>Date:</strong> ${leadData.eventDate}</p>` : ''}
        <a href="https://partner.partydial.com/dashboard" class="button">View Lead in Dashboard</a>
    `, `New customer inquiry on ${APP_NAME}`);
    return sendEmail(env, to, `New Inquiry: ${leadData.eventType || 'Event'} (${leadData.guests || '-'} Guests)`, html);
};

export const sendBulkLeadNotificationEmail = (env, to, venueName, count) => {
    const html = getBaseTemplate(`
        <h2>${count} New Leads Assigned to ${venueName || 'Your Venue'}</h2>
        <p>Log in to your Partner Dashboard to review and contact these event leads immediately.</p>
        <a href="https://partner.partydial.com/dashboard" class="button">View Leads</a>
    `, `${count} new leads available`);
    return sendEmail(env, to, `${count} New Event Leads Assigned on ${APP_NAME}`, html);
};

export const sendPartyTicketEmail = (env, to, booking = {}, attachments = []) => {
    const tickets = Array.isArray(booking.tickets) ? booking.tickets : [];
    const html = getBaseTemplate(`
        <h2>Your Party Pass is Confirmed!</h2>
        <p>Hi ${booking.guestName || 'Guest'},</p>
        <p>Your booking for <strong>${booking.partyTitle || 'Party'}</strong> is confirmed.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin: 20px 0;">
           <p style="margin: 4px 0;"><strong>Booking Code:</strong> ${booking.bookingCode || '-'}</p>
           <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${booking.partyDateLabel || ''} ${booking.partyTimeLabel ? `• ${booking.partyTimeLabel}` : ''}</p>
           <p style="margin: 4px 0;"><strong>Location:</strong> ${booking.revealedAddress || `${booking.locality || ''}, ${booking.city || ''}`}</p>
           <p style="margin: 4px 0;"><strong>Passes:</strong> ${tickets.length}</p>
        </div>
        <a href="https://www.partydial.com/my-tickets" class="button">Open QR Passes in My Tickets</a>
    `, `Booking confirmed: ${booking.partyTitle || 'Party Pass'}`);
    return sendEmail(env, to, `Booking Confirmed (${booking.bookingCode || 'Pass'}): ${booking.partyTitle || APP_NAME}`, html, `Your booking ${booking.bookingCode || ''} is confirmed.`, attachments);
};

export const sendPartnerVenueCredentialsEmail = (
    env,
    to,
    ownerName,
    venueName,
    loginEmail,
    password,
    loginUrl = 'https://partner.partydial.com/login',
    activatedPlanLabel = ''
) => {
    const html = getBaseTemplate(`
        <h2>Your Partner Dashboard Access is Ready</h2>
        <p>Hi ${ownerName || 'Partner'},</p>
        <p>Your partner dashboard for <strong>${venueName || 'your venue'}</strong> is ready.</p>
        <p><strong>Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a><br/>
        <strong>Email:</strong> ${loginEmail}<br/>
        <strong>Password:</strong> ${password}</p>
        ${activatedPlanLabel ? `<p><strong>Activated Plan:</strong> ${activatedPlanLabel}</p>` : ''}
        <a href="${loginUrl}" class="button">Open Partner Portal</a>
    `, `Partner portal access for ${venueName}`);
    return sendEmail(env, to, `Partner Access for ${venueName || 'Your Venue'} - ${APP_NAME}`, html);
};
