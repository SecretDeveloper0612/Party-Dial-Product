const { users } = require('../config/appwrite');
const { ID, Query } = require('node-appwrite');

function sanitizePrefs(prefs = {}) {
  if (!prefs || typeof prefs !== 'object') return {};
  const plain = { ...prefs };
  delete plain.resetToken;
  delete plain.resetExpires;
  return plain;
}

// GET all system users (Appwrite accounts) with their preferences
exports.getAllUsers = async (req, res) => {
  try {
    const allUsers = [];
    const pageSize = 100;
    let offset = 0;
    let total = 0;

    while (true) {
      const result = await users.list([
        Query.limit(pageSize),
        Query.offset(offset),
        Query.orderDesc('$createdAt')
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

    return res.status(200).json({
      status: 'success',
      data: allUsers,
      total: total || allUsers.length
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

// GET single user
exports.getUserById = async (req, res) => {
  try {
    const user = await users.get(req.params.id);
    const prefs = await users.getPrefs(req.params.id);
    return res.status(200).json({ status: 'success', data: { ...user, prefs: sanitizePrefs(prefs) } });
  } catch (error) {
    console.error('Error fetching user:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

const ALL_MODULES = ['Dashboard', 'Venues', 'Approvals', 'Leads', 'Billing', 'Users', 'Settings'];

// POST create a new admin/team user
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, region, state, city, pincode, reportingTo, moduleAccess, assignedVenues } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ status: 'error', message: 'Name, email, and password are required.' });
    }

    const cleanPass = String(password).trim();
    if (cleanPass.length < 8) {
      return res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters.' });
    }

    const cleanRole = role || 'Sales Executive';
    const resolvedModules =
      cleanRole === 'Super Admin'
        ? ALL_MODULES
        : Array.isArray(moduleAccess) && moduleAccess.length > 0
        ? moduleAccess
        : ['Dashboard'];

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

    return res.status(201).json({
      status: 'success',
      message: 'User created successfully',
      data: { ...newUser, prefs: sanitizePrefs(prefsPayload) },
    });
  } catch (error) {
    console.error('Error creating user:', error);
    if (error.code === 409) {
      return res.status(409).json({
        status: 'error',
        message: 'A user with this email already exists.',
      });
    }
    return res.status(error.code && error.code < 600 ? error.code : 500).json({
      status: 'error',
      message: error.message || 'Failed to create team member.',
    });
  }
};

// PATCH update user profile/prefs
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, password, role, region, state, city, pincode, reportingTo, moduleAccess, assignedVenues, status } = req.body;

    if (name && String(name).trim()) {
      await users.updateName(id, String(name).trim());
    }
    if (password && String(password).trim()) {
      const cleanPass = String(password).trim();
      if (cleanPass.length < 8) {
        return res.status(400).json({ status: 'error', message: 'Password must be at least 8 characters.' });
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

    return res.status(200).json({
      status: 'success',
      message: 'User updated successfully',
      data: { ...updated, prefs: sanitizePrefs(prefs) },
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(error.code && error.code < 600 ? error.code : 500).json({
      status: 'error',
      message: error.message || 'Failed to update user.',
    });
  }
};

// PATCH toggle user status (active/blocked)
exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body; // true = block, false = unblock
    await users.updateStatus(id, !blocked);

    // Also update prefs status label
    const prefs = await users.getPrefs(id);
    await users.updatePrefs(id, { ...prefs, status: blocked ? 'Inactive' : 'Active' });

    return res.status(200).json({
      status: 'success',
      message: blocked ? 'User blocked' : 'User activated',
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

// DELETE user
exports.deleteUser = async (req, res) => {
  try {
    await users.delete(req.params.id);
    return res.status(200).json({ status: 'success', message: 'User deleted' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

// POST send profile completion reminders to all incomplete profiles
exports.sendProfileReminders = async (req, res) => {
  try {
    const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = require('../config/appwrite');
    const { Query } = require('node-appwrite');
    const { sendProfileReminder } = require('../utils/emailService');

    // Find all venues where onboardingComplete is false
    const result = await databases.listDocuments(
      DATABASE_ID,
      VENUES_COLLECTION_ID,
      [Query.equal('onboardingComplete', false), Query.limit(1000)]
    );

    const remindersSent = [];
    for (const venue of result.documents) {
      if (venue.contactEmail) {
        try {
          await sendProfileReminder(venue.contactEmail, venue.ownerName || venue.venueName);
          remindersSent.push(venue.contactEmail);
        } catch (mailErr) {
          console.error(`Failed to send reminder to ${venue.contactEmail}:`, mailErr.message);
        }
      }
    }

    return res.status(200).json({
      status: 'success',
      message: `Profile completion reminders processed for ${result.documents.length} users`,
      data: remindersSent
    });
  } catch (error) {
    console.error('Error sending profile reminders:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};
