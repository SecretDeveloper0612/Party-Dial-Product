import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { sendProfileReminder } from '../utils/emailService';

const ALL_MODULES = ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users', 'Settings'];

function sanitizePrefs(prefs = {}) {
  if (!prefs || typeof prefs !== 'object') return {};
  const plain = { ...prefs };
  delete plain.resetToken;
  delete plain.resetExpires;
  return plain;
}

export const getAllUsers = async (c) => {
  try {
    const { users } = getAppwriteServices(c.env);
    const allUsers = [];
    const pageSize = 100;
    let offset = 0;
    let total = 0;

    while (true) {
      const result = await users.list([
        Query.limit(pageSize),
        Query.offset(offset),
        Query.orderDesc('$createdAt'),
      ]);

      total = result.total || 0;
      const batch = Array.isArray(result.users) ? result.users : [];
      for (const user of batch) {
        allUsers.push({
          ...user,
          prefs: sanitizePrefs(user.prefs),
        });
      }

      if (batch.length < pageSize || allUsers.length >= total) {
        break;
      }
      offset += pageSize;
    }

    return c.json({ status: 'success', data: allUsers, total: total || allUsers.length }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getUserById = async (c) => {
  try {
    const id = c.req.param('id');

    if (id === 'master admin' || id === 'master_admin') {
      return c.json({
        status: 'success',
        data: {
          $id: 'master_admin',
          name: 'Master Administrator',
          email: c.env.ADMIN_EMAIL || 'admin@partydial.com',
          prefs: {
            role: 'Super Admin',
            moduleAccess: JSON.stringify(ALL_MODULES),
          },
        },
      }, 200);
    }

    const { users } = getAppwriteServices(c.env);
    const user = await users.get(id);
    const prefs = await users.getPrefs(id);
    return c.json({ status: 'success', data: { ...user, prefs: sanitizePrefs(prefs) } }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const createUser = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { name, email, password, role, region, state, city, pincode, reportingTo, moduleAccess, assignedVenues } = body;
    if (!name || !email || !password) {
      return c.json({ status: 'error', message: 'Name, email, and password are required.' }, 400);
    }

    const cleanPass = String(password).trim();
    if (cleanPass.length < 8) {
      return c.json({ status: 'error', message: 'Password must be at least 8 characters.' }, 400);
    }

    const cleanRole = role || 'Sales Executive';
    const resolvedModules =
      cleanRole === 'Super Admin'
        ? ALL_MODULES
        : Array.isArray(moduleAccess) && moduleAccess.length > 0
          ? moduleAccess
          : ['Dashboard'];

    const { users } = getAppwriteServices(c.env);
    const newUser = await users.create(ID.unique(), email.trim(), undefined, cleanPass, name.trim());

    const prefsPayload = {
      role: cleanRole,
      region: region || '',
      state: state || '',
      city: city || '',
      pincode: pincode || '',
      reportingTo: reportingTo || '',
      moduleAccess: JSON.stringify(resolvedModules),
      assignedVenues: JSON.stringify(Array.isArray(assignedVenues) ? assignedVenues : []),
      status: 'Active',
    };

    await users.updatePrefs(newUser.$id, prefsPayload);

    return c.json({
      status: 'success',
      message: 'User created successfully',
      data: { ...newUser, prefs: sanitizePrefs(prefsPayload) },
    }, 201);
  } catch (error) {
    if (error.code === 409) {
      return c.json({ status: 'error', message: 'A user with this email already exists.' }, 409);
    }
    return c.json({ status: 'error', message: error.message || 'Failed to create user.' }, error.code && error.code < 600 ? error.code : 500);
  }
};

export const updateUser = async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const { name, password, role, region, state, city, pincode, reportingTo, moduleAccess, status, assignedVenues } = body;
    const { users } = getAppwriteServices(c.env);

    if (name && String(name).trim()) {
      await users.updateName(id, String(name).trim());
    }
    if (password && String(password).trim()) {
      const cleanPass = String(password).trim();
      if (cleanPass.length < 8) {
        return c.json({ status: 'error', message: 'Password must be at least 8 characters.' }, 400);
      }
      await users.updatePassword(id, cleanPass);
    }

    const existingPrefs = await users.getPrefs(id).catch(() => ({}));
    const resolvedRole = role || existingPrefs.role || 'Sales Executive';
    const resolvedModules =
      resolvedRole === 'Super Admin'
        ? JSON.stringify(ALL_MODULES)
        : moduleAccess !== undefined
          ? JSON.stringify(Array.isArray(moduleAccess) ? moduleAccess : ['Dashboard'])
          : existingPrefs.moduleAccess || JSON.stringify(['Dashboard']);

    const resolvedVenues =
      assignedVenues !== undefined
        ? JSON.stringify(Array.isArray(assignedVenues) ? assignedVenues : [])
        : existingPrefs.assignedVenues || JSON.stringify([]);

    await users.updatePrefs(id, {
      ...existingPrefs,
      role: resolvedRole,
      region: region ?? existingPrefs.region ?? '',
      state: state ?? existingPrefs.state ?? '',
      city: city ?? existingPrefs.city ?? '',
      pincode: pincode ?? existingPrefs.pincode ?? '',
      reportingTo: reportingTo ?? existingPrefs.reportingTo ?? '',
      moduleAccess: resolvedModules,
      assignedVenues: resolvedVenues,
      status: status || existingPrefs.status || 'Active',
    });

    const updated = await users.get(id);
    const prefs = await users.getPrefs(id);
    return c.json({ status: 'success', message: 'User updated successfully', data: { ...updated, prefs: sanitizePrefs(prefs) } }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message || 'Failed to update user.' }, error.code && error.code < 600 ? error.code : 500);
  }
};

export const toggleUserStatus = async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const { blocked } = body;
    const { users } = getAppwriteServices(c.env);

    await users.updateStatus(id, !blocked);
    const prefs = await users.getPrefs(id);
    await users.updatePrefs(id, { ...prefs, status: blocked ? 'Inactive' : 'Active' });

    return c.json({ status: 'success', message: blocked ? 'User blocked' : 'User activated' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deleteUser = async (c) => {
  try {
    const id = c.req.param('id');
    const { users } = getAppwriteServices(c.env);
    await users.delete(id);
    return c.json({ status: 'success', message: 'User deleted' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const sendProfileReminders = async (c) => {
  try {
    const { databases, databaseId, collections } = getAppwriteServices(c.env);
    const result = await databases.listDocuments(databaseId, collections.venues, [
      Query.equal('onboardingComplete', false),
      Query.limit(100),
    ]);
    let sentCount = 0;
    for (const v of result.documents || []) {
      const email = v.contactEmail || v.ownerEmail;
      if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        try {
          await sendProfileReminder(c.env, email, v.ownerName || v.venueName);
          sentCount += 1;
        } catch {}
      }
    }
    return c.json({ status: 'success', message: `Profile reminders sent to ${sentCount} venue(s).`, sentCount }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
