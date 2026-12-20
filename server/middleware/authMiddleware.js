const { Client, Account } = require('node-appwrite');
const { users } = require('../config/appwrite');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@partydial.com').toLowerCase();
const ADMIN_ROLES = new Set(['super_admin', 'super admin', 'admin', 'crm', 'bde', 'sales', 'support', 'finance', 'manager']);

function extractBearerToken(req) {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function verifyJwtUser(jwt) {
  if (!jwt) return null;
  const endpoint = process.env.APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1';
  const project = process.env.APPWRITE_PROJECT_ID;
  const userClient = new Client().setEndpoint(endpoint).setProject(project).setJWT(jwt);
  const account = new Account(userClient);
  return await account.get();
}

exports.requireAuth = async (req, res, next) => {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) {
      return res.status(401).json({ status: 'error', message: 'Authentication required.' });
    }
    const authUser = await verifyJwtUser(jwt);
    if (!authUser || !authUser.$id) {
      return res.status(401).json({ status: 'error', message: 'Invalid or expired authentication token.' });
    }
    req.authUser = authUser;
    return next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: err?.message || 'Unauthorized' });
  }
};

exports.requireAdmin = async (req, res, next) => {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) {
      return res.status(401).json({ status: 'error', message: 'Admin authentication required.' });
    }
    const authUser = await verifyJwtUser(jwt);
    if (!authUser || !authUser.$id) {
      return res.status(401).json({ status: 'error', message: 'Invalid or expired admin session.' });
    }

    const email = String(authUser.email || '').toLowerCase();
    const labels = Array.isArray(authUser.labels) ? authUser.labels.map((l) => String(l).toLowerCase()) : [];
    let prefsRole = '';
    try {
      const prefs = await users.getPrefs(authUser.$id);
      prefsRole = String(prefs?.role || '').toLowerCase();
    } catch {}

    const isAdmin =
      email === ADMIN_EMAIL ||
      labels.includes('admin') ||
      labels.includes('super_admin') ||
      ADMIN_ROLES.has(prefsRole);

    if (!isAdmin) {
      return res.status(403).json({ status: 'error', message: 'Forbidden: Admin access required.' });
    }

    req.authUser = authUser;
    return next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: err?.message || 'Unauthorized' });
  }
};
