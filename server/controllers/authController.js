const { Client, users, account, databases, client, DATABASE_ID, VENUES_COLLECTION_ID } = require('../config/appwrite');
const { sendWelcomeEmail, sendRegistrationCredentialsEmail } = require('../utils/emailService');
const dns = require('dns').promises;



const { ID, Query, Account, Permission, Role } = require('node-appwrite');


// Check if phone number already exists
exports.checkPhone = async (req, res) => {
    try {
        const { phone } = req.body;
        if (!phone) {
            return res.status(400).json({ status: 'error', message: 'Phone number is required' });
        }

        // Clean phone number (ensure +91 format if missing)
        let cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length === 10) {
            cleanPhone = '+91' + cleanPhone;
        } else if (!phone.startsWith('+')) {
            cleanPhone = '+' + cleanPhone;
        } else {
            cleanPhone = phone;
        }

        const userList = await users.list([Query.equal('phone', cleanPhone)]);
        
        if (userList.total > 0) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'This number is already in use, use a different one' 
            });
        }

        return res.status(200).json({ status: 'success', message: 'Phone number is available' });
    } catch (error) {
        console.error('Error checking phone:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};


// Register a new user
exports.register = async (req, res) => {
    try {
        const { email, password, name } = req.body;
        
        if (!email || !password || !name) {
            return res.status(400).json({ status: 'error', message: 'Email, password, and name are required' });
        }

        // --- Advanced Domain Validation: Block Disposable & Verify MX ---
        const disposableDomains = [
            'mailinator.com', 'yopmail.com', 'temp-mail.org', 'tempmail.com', 
            'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 
            'dispostable.com', 'getnada.com', 'throwawaymail.com', 'mailcatch.com',
            'trashmail.com', 'mail-temp.com', 't-mail.com', 'maildrop.cc', 
            'disposable.com', 'spam4.me', 'anonymbox.com', 'tempmail.net',
            'disposablemail.com', 'mintemail.com', 'meltmail.com', 'zetmail.com',
            'fakeinbox.com', 'mytrashmail.com', 'pookmail.com', 'spambox.us',
            'tempemail.co', 'tempmailaddress.com', 'disposable-email.net'
        ];
        
        const emailLower = email.toLowerCase();
        const domain = emailLower.split('@')[1];

        // 1. Check against blocklist
        if (disposableDomains.includes(domain)) {
            return res.status(403).json({ 
                status: 'error', 
                message: 'Temporary/Disposable email detected. Please use a permanent business email.' 
            });
        }
        
        // 2. Block common "fake" prefixes
        const fakePatterns = ['test@', 'admin@', 'example@', 'abc@', '123@', 'noreply@', 'user@', 'asdf@', 'qwerty@'];
        if (fakePatterns.some(p => emailLower.startsWith(p))) {
            return res.status(403).json({ 
                status: 'error', 
                message: 'Standard fake email patterns are restricted. Please provide a legal business email.' 
            });
        }

        // 3. DNS Verification: Check for valid MX records (ensures domain is real & can receive mail)
        try {
            const mxRecords = await dns.resolveMx(domain);
            if (!mxRecords || mxRecords.length === 0) {
                throw new Error('No MX records');
            }
        } catch (dnsError) {
            console.warn(`DNS check failed for ${domain}:`, dnsError.message);
            return res.status(400).json({ 
                status: 'error', 
                message: 'The email domain provided is invalid or cannot receive mail. Please use a legal, active email.' 
            });
        }
        // ------------------------------------------------------------------

        // Create the user in Appwrite using the admin Users service
        const newUser = await users.create(ID.unique(), email, undefined, password, name);
        
        // --- Added: Add 'vendor' label to distinguish from regular clients ---
        try {
            await users.updateLabels(newUser.$id, ['vendor']);
        } catch (labelError) {
            console.warn('Failed to apply vendor label:', labelError.message);
        }
        
        // --- Added: Create Venue Profile in Database ---
        try {
            if (DATABASE_ID && VENUES_COLLECTION_ID) {
                        // Create the document with required defaults per schema and user permissions
                        await databases.createDocument(
                            DATABASE_ID, 
                            VENUES_COLLECTION_ID, 
                            ID.unique(), 
                            {
                                userId: newUser.$id,
                                venueName: req.body.venueName || req.body.businessName || 'Unnamed Venue',
                                ownerName: req.body.ownerName || name,
                                contactEmail: email,
                                contactNumber: req.body.phone || '',
                                city: req.body.city || '',
                                state: req.body.state || '',
                                pincode: req.body.pincode || '',
                                venueType: req.body.venueType || 'Banquet Hall',
                                capacity: (() => {
                                    let cap = String(req.body.capacity || '0');
                                    // Robust parsing for ranges like '1000-2000' or '5000+'
                                    if (cap.includes('-')) {
                                        cap = cap.split('-').pop().trim();
                                    } else if (cap.includes('+')) {
                                        cap = cap.replace('+', '').trim();
                                    }
                                    const parsed = parseInt(cap);
                                    return !isNaN(parsed) ? Math.max(1, Math.min(10000, parsed)) : 1;
                                })(),
                                onboardingComplete: false,
                                isVerified: false,
                                status: 'active',
                                subscriptionPlan: req.body.subscriptionPlan || 'None'
                            },
                            [
                                Permission.read(Role.user(newUser.$id)),
                                Permission.update(Role.user(newUser.$id)),
                                Permission.delete(Role.user(newUser.$id)),
                                Permission.read(Role.any())
                            ]
                        );
            }
        } catch (dbError) {
            console.error('Error creating venue profile:', dbError.message);
            // We skip throwing an error here to prevent blocking the entire registration 
            // if just the profile entry fails (Auth already succeeded)
        }
        // -------------------------------------------------

        // After registration, automatically create a session for the user

        const tempClient = new Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT)
            .setProject(process.env.APPWRITE_PROJECT_ID);
        
        const tempAccount = new Account(tempClient);
        const session = await tempAccount.createEmailPasswordSession(email, password);
        
        // Send appropriate welcome email based on plan
        console.log('[DEBUG] Registration Plan Detection:', req.body.subscriptionPlan);
        const { sendPaymentReminderEmail } = require('../utils/emailService');

        if (req.body.subscriptionPlan === 'free') {
            console.log('[DEBUG] Sending Credentials Email to:', email);
            sendRegistrationCredentialsEmail(email, name, email, password)
                .then(() => console.log(`Free listing credentials email sent to ${email}`))
                .catch(err => console.error(`Failed to send credentials email to ${email}:`, err.message));

            // --- ⏳ Scheduled Payment Reminder (30 Minutes Later) ---
            // We use a delayed execution to remind the user to upgrade after they've had a chance to explore.
            setTimeout(async () => {
                try {
                    // Fetch the latest profile to see if they already upgraded in the last 30 mins
                    // We list by userId to get the most accurate state
                    const checkResult = await databases.listDocuments(
                        DATABASE_ID, 
                        VENUES_COLLECTION_ID, 
                        [Query.equal('userId', newUser.$id)]
                    );

                    if (checkResult.documents.length > 0) {
                        const v = checkResult.documents[0];
                        const needsReminder = !v.subscriptionPlan || v.subscriptionPlan === 'free' || v.subscriptionPlan === 'None';
                        
                        if (needsReminder) {
                            await sendPaymentReminderEmail(v.contactEmail, v.ownerName || v.venueName);
                            console.log(`[AUTO] 30-min payment reminder sent to ${v.contactEmail}`);
                        } else {
                            console.log(`[SKIP] Payment reminder skipped for ${v.contactEmail} (Already upgraded to ${v.subscriptionPlan})`);
                        }
                    }
                } catch (remErr) {
                    console.error('Error in 30min payment reminder logic:', remErr.message);
                }
            }, 30 * 60 * 1000); 
            // -------------------------------------------------------

        } else {
            console.log('[DEBUG] Sending Standard Welcome Email to:', email);
            sendWelcomeEmail(email, name)
                .then(() => console.log(`Welcome email triggered for ${email}`))
                .catch(err => console.error(`Failed to send welcome email to ${email}:`, err.message));
        }

        return res.status(201).json({
            status: 'success',
            message: 'User registered and logged in successfully',
            user: newUser,
            session: session
        });

    } catch (error) {
        console.error('Error in registration:', error);
        
        // Handle User already exists
        if (error.code === 409) {
            return res.status(409).json({
                status: 'error',
                message: 'A user with this email already exists. Please login instead.'
            });
        }

        return res.status(error.code || 500).json({
            status: 'error',
            message: error.message || 'Error occurred during registration'
        });
    }
};



// Login a user
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ status: 'error', message: 'Email and password are required' });
        }

        // To verify credentials in a backend SDK with an API key, 
        // we use a temporary client without the API key to attempt session creation
        const tempClient = new Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT)
            .setProject(process.env.APPWRITE_PROJECT_ID);
        
        const tempAccount = new Account(tempClient);

        // ── MASTER ADMIN BYPASS ──
        const masterAdminEmail = process.env.ADMIN_EMAIL;
        const masterAdminPass = process.env.ADMIN_PASS;

        if (email === masterAdminEmail && password === masterAdminPass) {
            console.log('Master Admin login detected');
            return res.status(200).json({
                status: 'success',
                message: 'Master Login successful',
                session: { $id: 'master_session_bypass' },
                user: {
                    $id: 'master_admin',
                    name: 'Master Administrator',
                    email: masterAdminEmail,
                    prefs: {
                        role: 'Super Admin',
                        moduleAccess: JSON.stringify(["Dashboard", "Venues", "Approvals", "Leads", "Billing", "Users", "Settings"])
                    }
                }
            });
        }

        try {
            const session = await tempAccount.createEmailPasswordSession(email, password);
            
            // Fetch user details, preferences, and labels
            const user = await users.get(session.userId);
            const rawPrefs = await users.getPrefs(session.userId);
            const { resetToken: _rt, resetExpires: _re, ...prefs } = rawPrefs || {};

            if (user.status === false || prefs.status === 'Inactive') {
                return res.status(403).json({
                    status: 'error',
                    message: 'Your account has been suspended by an administrator.'
                });
            }

            return res.status(200).json({
                status: 'success',
                message: 'Login successful',
                session: session,
                user: { ...user, prefs, labels: user.labels || [] }
            });
        } catch (authError) {
            console.error('Auth check failed:', authError.message, authError.type);
            return res.status(authError.code || 401).json({ 
                status: 'error', 
                message: authError.message || 'Invalid credentials or login failed',
                type: authError.type
            });
        }


    } catch (error) {
        console.error('Error in login:', error);
        return res.status(error.code || 500).json({
            status: 'error',
            message: error.message || 'Error occurred during login'
        });
    }
};

// Google Login
exports.googleLogin = async (req, res) => {
    try {
        const successUrl = req.query.successUrl || process.env.FRONTEND_URL || 'http://localhost:3000';
        const failureUrl = req.query.failureUrl || `${process.env.FRONTEND_URL}/login` || 'http://localhost:3000/login';

        const project = process.env.APPWRITE_PROJECT_ID;
        const endpoint = process.env.APPWRITE_ENDPOINT;


        // Redirect URL to initiate OAuth flow
        const authUrl = `${endpoint}/account/sessions/oauth2/google?project=${project}&success=${encodeURIComponent(successUrl)}&failure=${encodeURIComponent(failureUrl)}`;

        // Redirect the browser to Appwrite's OAuth initiation endpoint
        return res.redirect(authUrl);
    } catch (error) {

        console.error('Error in googleLogin:', error);
        return res.status(error.code || 500).json({
            status: 'error',
            message: error.message || 'Error occurred during Google login initiation'
        });
    }
};

// Logout
exports.logout = async (req, res) => {
    try {
        return res.status(200).json({
            status: 'success',
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Error in logout:', error);
        return res.status(500).json({
            status: 'error',
            message: 'Error occurred during logout'
        });
    }
};

// Update Expo Push Token
exports.updatePushToken = async (req, res) => {
    try {
        const { userId, token } = req.body;
        if (!userId || !token) {
            return res.status(400).json({ status: 'error', message: 'User ID and Token are required' });
        }

        // Find the venue associated with this user
        const venueResult = await databases.listDocuments(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            [Query.equal('userId', userId)]
        );

        if (venueResult.documents.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Venue not found for this user' });
        }

        const venueId = venueResult.documents[0].$id;

        // Update the venue document with the token
        await databases.updateDocument(
            DATABASE_ID,
            VENUES_COLLECTION_ID,
            venueId,
            { expoPushToken: token }
        );

        return res.status(200).json({ status: 'success', message: 'Push token updated' });
    } catch (error) {
        console.error('Error updating push token:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// Forgot Password
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        console.log(`Password reset request received for: ${email}`);

        if (!email) {
            return res.status(400).json({ status: 'error', message: 'Email is required' });
        }

        // 1. Find the user by email
        console.log('Searching for user in Appwrite...');
        const userList = await users.list([Query.equal('email', email)]);
        
        if (userList.total === 0) {
            console.log(`User not found: ${email}`);
            // For security, don't reveal if user exists. Just return success.
            return res.status(200).json({ 
                status: 'success', 
                message: 'Check your email for the reset link.' 
                // Wait, if it doesn't exist, we still say success to avoid enumeration
            });
        }

        const user = userList.users[0];
        const userId = user.$id;
        console.log(`User found: ${userId}`);

        // 2. Generate a secure random token
        const crypto = require('crypto');
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = Date.now() + 3600000; // 1 hour

        // 3. Store token in user preferences (fastest way without new collection)
        console.log('Updating user preferences with reset token...');
        const currentPrefs = await users.getPrefs(userId);
        await users.updatePrefs(userId, {
            ...currentPrefs,
            resetToken: token,
            resetExpires: expiresAt
        });

        // 4. Send Custom Email using a strictly validated origin
        const { sendPasswordResetEmail } = require('../utils/emailService');
        const defaultBaseUrl = process.env.FRONTEND_VENDOR_URL || 'https://partner.partydial.com';
        let baseUrl = defaultBaseUrl;
        const rawOrigin = req.headers.origin || req.headers.referer;
        if (rawOrigin) {
            try {
                const parsedOrigin = new URL(rawOrigin);
                const host = parsedOrigin.hostname.toLowerCase();
                const isSafeHost =
                    host === 'partydial.com' ||
                    host.endsWith('.partydial.com') ||
                    (process.env.NODE_ENV !== 'production' && (host === 'localhost' || host === '127.0.0.1'));
                if (isSafeHost && (parsedOrigin.protocol === 'https:' || parsedOrigin.protocol === 'http:')) {
                    baseUrl = parsedOrigin.origin;
                }
            } catch {
                // Ignore malformed Origin/Referer header
            }
        }
        if (process.env.NODE_ENV === 'production' && baseUrl.includes('localhost')) {
            baseUrl = 'https://partner.partydial.com';
        }
        
        const resetLink = `${baseUrl}/reset-password?userId=${userId}&token=${token}`;
        console.log(`Sending reset email with link: ${resetLink}`);
        
        await sendPasswordResetEmail(email, resetLink);
        console.log('Reset email sent successfully');

        return res.status(200).json({ 
            status: 'success', 
            message: 'Password reset link has been sent to your email.' 
        });
    } catch (error) {
        console.error('Error in forgotPassword:', error);
        return res.status(error.code || 500).json({ 
            status: 'error', 
            message: error.message || 'An error occurred while processing your request' 
        });
    }
};

// Reset Password (Verify Token & Update)
exports.resetPassword = async (req, res) => {
    try {
        const { userId, token, password } = req.body;
        
        if (!userId || !token || !password) {
            return res.status(400).json({ status: 'error', message: 'All fields are required' });
        }

        // 1. Get user preferences
        const prefs = await users.getPrefs(userId);
        
        // 2. Validate token and expiry
        if (!prefs.resetToken || prefs.resetToken !== token || Date.now() > prefs.resetExpires) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'Invalid or expired reset link. Please request a new one.' 
            });
        }

        // 3. Update password (using Admin SDK users service)
        await users.updatePassword(userId, password);

        // 4. Clear the reset token
        const { resetToken, resetExpires, ...remainingPrefs } = prefs;
        if (Object.keys(remainingPrefs).length === 0) {
            remainingPrefs.accountActive = true; // dummy key to prevent Appwrite empty object error
        }
        await users.updatePrefs(userId, remainingPrefs);

        return res.status(200).json({ 
            status: 'success', 
            message: 'Password has been reset successfully.' 
        });
    } catch (error) {
        console.error('Error in resetPassword:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};


// Complete registration after Phone verification
exports.completeRegistration = async (req, res) => {
    try {
        const { userId, email, password, name } = req.body;
        
        if (!userId || !email || !password || !name) {
            return res.status(400).json({ status: 'error', message: 'All fields are required' });
        }

        if (!req.authUser || req.authUser.$id !== userId) {
            return res.status(403).json({ status: 'error', message: 'Forbidden: Cannot modify another user account.' });
        }

        // 1. Update User Profile (Email, Password, Name) using Admin privileges
        await users.updateEmail(userId, email);
        await users.updatePassword(userId, password);
        await users.updateName(userId, name);
        
        // 2. Apply 'client' label
        try {
            await users.updateLabels(userId, ['client']);
        } catch (labelError) {
            console.warn('Failed to apply client label:', labelError.message);
        }

        return res.status(200).json({
            status: 'success',
            message: 'Registration completed successfully'
        });

    } catch (error) {
        console.error('Error in completeRegistration:', error);
        return res.status(error.code || 500).json({
            status: 'error',
            message: error.message || 'Error occurred during registration completion'
        });
    }
};

exports.checkEmailRole = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ status: 'error', message: 'Email is required' });
        }

        const userList = await users.list([Query.equal('email', email)]);
        
        if (userList.total === 0) {
            return res.status(200).json({ isVendor: false });
        }

        const user = userList.users[0];
        const labels = user.labels || [];
        const isVendor = labels.includes('vendor');

        return res.status(200).json({ isVendor });
    } catch (error) {
        console.error('Error in checkEmailRole:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// In-memory OTP rate-limit store keyed by normalized phone number (4 attempts per 15 minutes)
const OTP_MAX_ATTEMPTS = 4;
const OTP_WINDOW_MS = 15 * 60 * 1000;
const otpAttemptStore = new Map();

function getOtpRecord(phone) {
    const now = Date.now();
    const key = String(phone || '').replace(/\s+/g, '');
    const record = otpAttemptStore.get(key);
    if (!record || now - record.windowStart >= OTP_WINDOW_MS) {
        const fresh = { count: 0, windowStart: now };
        otpAttemptStore.set(key, fresh);
        return { key, record: fresh, now };
    }
    return { key, record, now };
}

exports.otpGuard = async (req, res) => {
    try {
        const { phone, action = 'send' } = req.body || {};
        if (!phone || typeof phone !== 'string') {
            return res.status(400).json({ allowed: false, message: 'Valid phone number is required.' });
        }

        const { key, record, now } = getOtpRecord(phone);
        const retryAfterSeconds = Math.max(1, Math.ceil((record.windowStart + OTP_WINDOW_MS - now) / 1000));

        if (record.count >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({
                allowed: false,
                attemptsUsed: record.count,
                remainingAttempts: 0,
                retryAfterSeconds,
                message: "You've reached the maximum OTP request limit. Please try again after some time."
            });
        }

        if (action === 'send') {
            record.count += 1;
            otpAttemptStore.set(key, record);
        }

        return res.status(200).json({
            allowed: true,
            attemptsUsed: record.count,
            remainingAttempts: Math.max(0, OTP_MAX_ATTEMPTS - record.count),
            retryAfterSeconds
        });
    } catch (error) {
        console.error('Error in otpGuard:', error);
        return res.status(500).json({ allowed: false, message: 'Unable to process OTP request.' });
    }
};
