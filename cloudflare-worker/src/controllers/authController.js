import { Query, ID, Account, Client, Permission, Role } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import crypto from 'node:crypto';
import {
  sendPasswordResetEmail,
  sendRegistrationCredentialsEmail,
  sendWelcomeEmail,
} from '../utils/emailService';
import { readDoStore, writeDoStore } from '../utils/doStore';

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'yopmail.com', 'temp-mail.org', 'tempmail.com',
  'guerrillamail.com', 'sharklasers.com', '10minutemail.com',
  'dispostable.com', 'getnada.com', 'throwawaymail.com', 'mailcatch.com',
  'trashmail.com', 'mail-temp.com', 't-mail.com', 'maildrop.cc',
  'disposable.com', 'spam4.me', 'anonymbox.com', 'tempmail.net',
  'disposablemail.com', 'mintemail.com', 'meltmail.com', 'zetmail.com',
  'fakeinbox.com', 'mytrashmail.com', 'pookmail.com', 'spambox.us',
  'tempemail.co', 'tempmailaddress.com', 'disposable-email.net',
]);

const FAKE_PREFIXES = ['test@', 'admin@', 'example@', 'abc@', '123@', 'noreply@', 'user@', 'asdf@', 'qwerty@'];

function parseCapacityValue(rawCapacity) {
  let cap = String(rawCapacity || '0');
  if (cap.includes('-')) cap = cap.split('-').pop().trim();
  else if (cap.includes('+')) cap = cap.replace('+', '').trim();
  const parsed = parseInt(cap, 10);
  return !Number.isNaN(parsed) ? Math.max(1, Math.min(10000, parsed)) : 1;
}

export const checkPhone = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { phone } = body;
    if (!phone) return c.json({ status: 'error', message: 'Phone number is required' }, 400);

    let cleanPhone = String(phone).replace(/\D/g, '');
    if (cleanPhone.length === 10) cleanPhone = '+91' + cleanPhone;
    else if (!String(phone).startsWith('+')) cleanPhone = '+' + cleanPhone;
    else cleanPhone = String(phone);

    const { users } = getAppwriteServices(c.env);
    const userList = await users.list([Query.equal('phone', cleanPhone)]);

    if (userList.total > 0) {
      return c.json({ status: 'error', message: 'This number is already in use, use a different one' }, 400);
    }

    return c.json({ status: 'success', message: 'Phone number is available' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const register = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { email, password, name } = body;

    if (!email || !password || !name) {
      return c.json({ status: 'error', message: 'Email, password, and name are required' }, 400);
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const domain = cleanEmail.split('@')[1] || '';

    if (DISPOSABLE_DOMAINS.has(domain)) {
      return c.json({
        status: 'error',
        message: 'Temporary/Disposable email detected. Please use a permanent business email.',
      }, 403);
    }

    if (FAKE_PREFIXES.some((p) => cleanEmail.startsWith(p))) {
      return c.json({
        status: 'error',
        message: 'Standard fake email patterns are restricted. Please provide a legal business email.',
      }, 403);
    }

    try {
      const dnsRes = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, {
        headers: { accept: 'application/dns-json' },
      });
      const dnsData = await dnsRes.json();
      if (!dnsData.Answer || dnsData.Answer.length === 0) {
        return c.json({
          status: 'error',
          message: 'The email domain provided is invalid or cannot receive mail.',
        }, 400);
      }
    } catch (e) {
      console.warn('DNS check warning:', e?.message);
    }

    const { users, databases, databaseId, collections, client } = getAppwriteServices(c.env);
    const newUser = await users.create(ID.unique(), cleanEmail, undefined, password, String(name).trim());

    try {
      await users.updateLabels(newUser.$id, ['vendor']);
    } catch {
      console.warn('Failed to apply vendor label');
    }

    if (databaseId && collections.venues) {
      try {
        const venuePayload = {
          userId: newUser.$id,
          venueName: body.venueName || body.businessName || 'Unnamed Venue',
          ownerName: body.ownerName || String(name).trim(),
          contactEmail: cleanEmail,
          contactNumber: body.phone || '',
          city: body.city || '',
          state: body.state || '',
          pincode: body.pincode || '',
          landmark: body.address || body.landmark || '',
          venueType: body.venueType || 'Banquet Hall',
          capacity: parseCapacityValue(body.capacity),
          onboardingComplete: false,
          isVerified: false,
          status: 'active',
          subscriptionPlan: body.subscriptionPlan || 'None',
        };
        if (Array.isArray(body.photos) && body.photos.length > 0) {
          venuePayload.photos = JSON.stringify(body.photos);
        }

        await databases.createDocument(
          databaseId,
          collections.venues,
          ID.unique(),
          venuePayload,
          [
            Permission.read(Role.user(newUser.$id)),
            Permission.update(Role.user(newUser.$id)),
            Permission.delete(Role.user(newUser.$id)),
            Permission.read(Role.any()),
          ]
        );
      } catch (e) {
        console.warn('Venue profile creation failed:', e.message);
      }
    }

    const tempAccount = new Account(client);
    const session = await tempAccount.createEmailPasswordSession(cleanEmail, password);

    if (body.subscriptionPlan === 'free') {
      sendRegistrationCredentialsEmail(c.env, cleanEmail, name, cleanEmail, password).catch((err) =>
        console.warn('Failed to send registration credentials email:', err?.message)
      );
    } else {
      sendWelcomeEmail(c.env, cleanEmail, name).catch((err) =>
        console.warn('Failed to send welcome email:', err?.message)
      );
    }

    return c.json({
      status: 'success',
      message: 'User registered and logged in successfully',
      user: newUser,
      session,
    }, 201);
  } catch (error) {
    if (error.code === 409) {
      return c.json({ status: 'error', message: 'A user with this email already exists.' }, 409);
    }
    return c.json({ status: 'error', message: error.message }, error.code && error.code < 600 ? error.code : 500);
  }
};

export const login = async (c) => {
  try {
    const { email, password } = await c.req.json().catch(() => ({}));
    if (!email || !password) {
      return c.json({ status: 'error', message: 'Email and password are required' }, 400);
    }

    const { client, users } = getAppwriteServices(c.env);
    const tempAccount = new Account(client);

    if (email === c.env.ADMIN_EMAIL && password === c.env.ADMIN_PASS) {
      return c.json({
        status: 'success',
        message: 'Master Login successful',
        session: { $id: 'master_session_bypass' },
        user: {
          $id: 'master_admin',
          name: 'Master Administrator',
          email,
          prefs: {
            role: 'Super Admin',
            moduleAccess: JSON.stringify(['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users', 'Settings']),
          },
        },
      }, 200);
    }

    try {
      const session = await tempAccount.createEmailPasswordSession(email, password);
      const user = await users.get(session.userId);
      const rawPrefs = await users.getPrefs(session.userId);
      const { resetToken: _rt, resetExpires: _re, ...prefs } = rawPrefs || {};

      if (user.status === false || prefs.status === 'Inactive') {
        return c.json({ status: 'error', message: 'Your account has been suspended by an administrator.' }, 403);
      }

      return c.json({
        status: 'success',
        message: 'Login successful',
        session,
        user: { ...user, prefs, labels: user.labels || [] },
      }, 200);
    } catch (authError) {
      return c.json(
        { status: 'error', message: authError.message, type: authError.type },
        authError.code && authError.code < 600 ? authError.code : 401
      );
    }
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const googleLogin = async (c) => {
  const baseFrontend = String(c.env.FRONTEND_URL || 'https://partner.partydial.com').replace(/\/+$/, '');
  const successUrl = c.req.query('successUrl') || baseFrontend;
  const failureUrl = c.req.query('failureUrl') || `${baseFrontend}/login`;
  const authUrl = `${c.env.APPWRITE_ENDPOINT}/account/sessions/oauth2/google?project=${c.env.APPWRITE_PROJECT_ID}&success=${encodeURIComponent(successUrl)}&failure=${encodeURIComponent(failureUrl)}`;
  return c.redirect(authUrl);
};

export const logout = async (c) => {
  return c.json({ status: 'success', message: 'Logged out successfully' }, 200);
};

export const updatePushToken = async (c) => {
  try {
    const { userId, token } = await c.req.json().catch(() => ({}));
    if (!userId || !token) return c.json({ status: 'error', message: 'User ID and Token required' }, 400);

    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const venueResult = await databases.listDocuments(databaseId, collections.venues, [Query.equal('userId', userId)]);

    if (venueResult.documents.length === 0) {
      return c.json({ status: 'error', message: 'Venue not found' }, 404);
    }

    await databases.updateDocument(databaseId, collections.venues, venueResult.documents[0].$id, { expoPushToken: token });
    return c.json({ status: 'success', message: 'Push token updated' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const forgotPassword = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { email, portal, origin: bodyOrigin } = body;
    if (!email) return c.json({ status: 'error', message: 'Email required' }, 400);

    const { users } = getAppwriteServices(c.env);
    const userList = await users.list([Query.equal('email', String(email).trim())]);

    if (userList.total === 0) {
      return c.json({ status: 'success', message: 'Check your email for the reset link.' }, 200);
    }

    const user = userList.users[0];
    const userId = user.$id;
    const token = crypto.randomBytes(32).toString('hex');

    const currentPrefs = await users.getPrefs(userId);
    await users.updatePrefs(userId, { ...currentPrefs, resetToken: token, resetExpires: Date.now() + 3600000 });

    const reqOrigin = String(bodyOrigin || c.req.header('Origin') || '').replace(/\/+$/, '');
    const isClientPortal =
      portal === 'client' ||
      (reqOrigin && !reqOrigin.includes('partner.') && !reqOrigin.includes('admin.') && reqOrigin.includes('partydial'));

    let baseUrl = isClientPortal
      ? String(c.env.FRONTEND_CLIENT_URL || 'https://www.partydial.com').replace(/\/+$/, '')
      : String(c.env.FRONTEND_VENDOR_URL || c.env.FRONTEND_URL || 'https://partner.partydial.com').replace(/\/+$/, '');

    if (reqOrigin && reqOrigin.startsWith('http')) {
      baseUrl = reqOrigin;
    }

    const resetLink = `${baseUrl}/reset-password?userId=${encodeURIComponent(userId)}&token=${encodeURIComponent(token)}`;
    await sendPasswordResetEmail(c.env, email, resetLink);

    return c.json({ status: 'success', message: 'Password reset link sent.' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const resetPassword = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { userId, token, password } = body;
    if (!userId || !token || !password) return c.json({ status: 'error', message: 'All fields required' }, 400);

    const { users } = getAppwriteServices(c.env);
    const prefs = await users.getPrefs(userId);

    if (!prefs.resetToken || prefs.resetToken !== token || Date.now() > prefs.resetExpires) {
      return c.json({ status: 'error', message: 'Invalid or expired link.' }, 400);
    }

    await users.updatePassword(userId, password);
    const { resetToken: _rt, resetExpires: _re, ...remainingPrefs } = prefs;
    const safePrefs = Object.keys(remainingPrefs).length > 0 ? remainingPrefs : { accountActive: true };
    await users.updatePrefs(userId, safePrefs);

    return c.json({ status: 'success', message: 'Password reset successfully.' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const completeRegistration = async (c) => {
  try {
    const authHeader = String(c.req.header('Authorization') || '').trim();
    const jwt = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    if (!jwt) {
      return c.json({ status: 'error', message: 'Authentication token required.' }, 401);
    }

    const userClient = new Client()
      .setEndpoint(c.env.APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1')
      .setProject(c.env.APPWRITE_PROJECT_ID)
      .setJWT(jwt);
    const userAccount = new Account(userClient);
    const authUser = await userAccount.get().catch(() => null);
    if (!authUser || !authUser.$id) {
      return c.json({ status: 'error', message: 'Invalid or expired session token.' }, 401);
    }

    const { userId, email, password, name } = await c.req.json().catch(() => ({}));
    if (!userId || !email || !password || !name) {
      return c.json({ status: 'error', message: 'All fields are required' }, 400);
    }
    if (authUser.$id !== userId) {
      return c.json({ status: 'error', message: 'Forbidden: Cannot modify another user account.' }, 403);
    }

    const { users } = getAppwriteServices(c.env);
    await users.updateEmail(userId, email);
    await users.updatePassword(userId, password);
    await users.updateName(userId, name);
    try {
      await users.updateLabels(userId, ['client']);
    } catch {}

    return c.json({ status: 'success', message: 'Registration completed' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, error.code && error.code < 600 ? error.code : 500);
  }
};

export const checkEmailRole = async (c) => {
  try {
    const { email } = await c.req.json().catch(() => ({}));
    if (!email) {
      return c.json({ status: 'error', message: 'Email is required' }, 400);
    }

    const { users } = getAppwriteServices(c.env);
    const userList = await users.list([Query.equal('email', String(email).trim())]);
    if (userList.total === 0) {
      return c.json({ isVendor: false }, 200);
    }

    const user = userList.users[0];
    const labels = user.labels || [];
    const isVendor = labels.includes('vendor');
    return c.json({ isVendor }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

const OTP_MAX_ATTEMPTS = 4;
const OTP_WINDOW_MS = 15 * 60 * 1000;

export const otpGuard = async (c) => {
  try {
    const { phone, action = 'send' } = await c.req.json().catch(() => ({}));
    if (!phone || typeof phone !== 'string') {
      return c.json({ allowed: false, message: 'Valid phone number is required.' }, 400);
    }

    const key = phone.replace(/\s+/g, '');
    const now = Date.now();
    const store = await readDoStore(c.env, 'otp_guard_v1', {});

    // Prune expired records
    const nextStore = {};
    for (const [k, rec] of Object.entries(store || {})) {
      if (rec && now - Number(rec.windowStart || 0) < OTP_WINDOW_MS) {
        nextStore[k] = rec;
      }
    }

    const current = nextStore[key] || { count: 0, windowStart: now };
    const retryAfterSeconds = Math.max(1, Math.ceil((current.windowStart + OTP_WINDOW_MS - now) / 1000));

    if (current.count >= OTP_MAX_ATTEMPTS) {
      return c.json({
        allowed: false,
        attemptsUsed: current.count,
        remainingAttempts: 0,
        retryAfterSeconds,
        message: "You've reached the maximum OTP request limit. Please try again after some time.",
      }, 429);
    }

    if (action === 'send') {
      current.count += 1;
      nextStore[key] = current;
      await writeDoStore(c.env, 'otp_guard_v1', nextStore);
    }

    return c.json({
      allowed: true,
      attemptsUsed: current.count,
      remainingAttempts: Math.max(0, OTP_MAX_ATTEMPTS - current.count),
      retryAfterSeconds,
    }, 200);
  } catch (error) {
    return c.json({ allowed: false, message: error.message || 'Unable to process OTP request.' }, 500);
  }
};
