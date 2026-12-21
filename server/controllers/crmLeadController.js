const crypto = require('crypto');
const {
  STAGES,
  PRIORITIES,
  readCrmStore,
  writeCrmStore,
  buildSalesReport,
} = require('../utils/crmLeadsStore');

function makeId(prefix = 'crm') {
  return `${prefix}_${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now()}`;
}

exports.listCrmLeads = async (req, res) => {
  try {
    const ownerFilter = String(req.query.ownerId || '').trim();
    const stageFilter = String(req.query.stage || '').trim();
    const priorityFilter = String(req.query.priority || '').trim();
    const searchQ = String(req.query.q || '').trim().toLowerCase();

    const store = readCrmStore();
    const allLeads = Array.isArray(store.leads) ? [...store.leads] : [];

    // Sort newest first
    allLeads.sort((a, b) => {
      const tA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return tB - tA;
    });

    let leads = allLeads;
    if (ownerFilter && ownerFilter !== 'all') {
      leads = leads.filter((l) => l.ownerId === ownerFilter);
    }
    if (stageFilter && stageFilter !== 'all') {
      leads = leads.filter((l) => l.stage === stageFilter);
    }
    if (priorityFilter && priorityFilter !== 'all') {
      leads = leads.filter((l) => l.priority === priorityFilter);
    }
    if (searchQ) {
      leads = leads.filter((l) => {
        const hay = `${l.venueName || ''} ${l.contactName || ''} ${l.customerName} ${l.phone} ${l.email} ${l.city} ${l.venueCategory || l.eventType || ''} ${l.interestedPlan || ''} ${l.ownerName} ${l.notes}`.toLowerCase();
        return hay.includes(searchQ);
      });
    }

    const salesReport = buildSalesReport(ownerFilter && ownerFilter !== 'all' ? leads : allLeads);

    res.json({
      status: 'success',
      data: leads,
      salesReport,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to fetch CRM leads' });
  }
};

exports.createCrmLead = async (req, res) => {
  try {
    const b = req.body || {};
    const venueName = String(b.venueName || b.customerName || b.name || '').trim();
    const contactName = String(b.contactName || '').trim();
    const customerName = venueName;
    const phone = String(b.phone || '').trim();

    if (!customerName || !phone) {
      return res.status(400).json({ status: 'error', message: 'Venue name and phone are required.' });
    }

    const store = readCrmStore();
    const cleanPhoneDigits = phone.replace(/\D/g, '').slice(-10);
    const duplicate = (store.leads || []).find((l) => {
      const existingDigits = String(l.phone || '').replace(/\D/g, '').slice(-10);
      return cleanPhoneDigits && existingDigits && existingDigits === cleanPhoneDigits;
    });

    if (duplicate && !b.allowDuplicate) {
      return res.status(409).json({
        status: 'error',
        duplicateLeadId: duplicate.id,
        message: `Lead with phone ${phone} already exists (${duplicate.venueName || duplicate.customerName}, owned by ${duplicate.ownerName || 'Unassigned'}).`,
      });
    }

    const now = new Date().toISOString();
    const stage = STAGES.includes(b.stage || b.status) ? (b.stage || b.status) : 'New';
    const priority = PRIORITIES.includes(b.priority) ? b.priority : 'Medium';

    const initialActivities = [
      {
        id: makeId('act'),
        type: 'Note',
        summary: b.notes ? String(b.notes).trim() : 'Venue lead added to Sales CRM',
        outcome: `Stage: ${stage}`,
        authorName: String(b.createdByName || b.ownerName || 'Team').trim(),
        createdAt: now,
      },
    ];

    if (b.followUpAt) {
      initialActivities.unshift({
        id: makeId('act'),
        type: String(b.followUpType || 'Call'),
        summary: `Follow-up scheduled: ${String(b.followUpNote || 'Follow up with venue owner').trim()}`,
        outcome: `Scheduled for ${String(b.followUpAt).replace('T', ' ')}`,
        authorName: String(b.createdByName || b.ownerName || 'Team').trim(),
        createdAt: now,
      });
    }

    const venueCategory = String(b.venueCategory || b.eventType || 'Banquet Hall').trim();
    const lead = {
      id: makeId('lead'),
      customerName,
      venueName,
      contactName,
      phone,
      email: String(b.email || '').trim(),
      city: String(b.city || '').trim(),
      venueCategory,
      eventType: venueCategory,
      interestedPlan: String(b.interestedPlan || 'Not Decided Yet').trim(),
      paxSegment: String(b.paxSegment || '').trim(),
      eventDate: String(b.eventDate || '').trim(),
      guests: Number(b.guests || 0) || 0,
      estimatedValue: Number(b.estimatedValue || 0) || 0,
      closedValue: Number(b.closedValue || 0) || 0,
      stage,
      priority,
      source: String(b.source || 'Cold Call').trim(),
      ownerId: String(b.ownerId || '').trim(),
      ownerName: String(b.ownerName || 'Unassigned').trim(),
      followUpAt: String(b.followUpAt || '').trim(),
      followUpType: String(b.followUpType || 'Call').trim(),
      followUpNote: String(b.followUpNote || '').trim(),
      notes: String(b.notes || '').trim(),
      lostReason: '',
      activities: initialActivities,
      createdById: String(b.createdById || '').trim(),
      createdByName: String(b.createdByName || b.ownerName || 'Team').trim(),
      createdAt: now,
      updatedAt: now,
    };

    store.leads.unshift(lead);
    writeCrmStore(store);

    res.status(201).json({ status: 'success', data: lead });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to create CRM lead' });
  }
};

exports.updateCrmLead = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const b = req.body || {};
    const store = readCrmStore();
    const idx = (store.leads || []).findIndex((l) => l.id === id);

    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'CRM lead not found' });
    }

    const prev = store.leads[idx];
    const now = new Date().toISOString();
    const nextStage =
      b.stage !== undefined && STAGES.includes(b.stage)
        ? b.stage
        : b.status !== undefined && STAGES.includes(b.status)
          ? b.status
          : prev.stage;
    const nextPriority =
      b.priority !== undefined && PRIORITIES.includes(b.priority) ? b.priority : prev.priority;

    const activities = Array.isArray(prev.activities) ? [...prev.activities] : [];
    const actor = String(b.updatedByName || b.ownerName || 'Team').trim();

    if (nextStage !== prev.stage) {
      activities.unshift({
        id: makeId('act'),
        type: 'Stage Change',
        summary: `Stage moved from ${prev.stage} to ${nextStage}`,
        outcome: nextStage === 'Lost' && b.lostReason ? `Reason: ${b.lostReason}` : `Stage: ${nextStage}`,
        authorName: actor,
        createdAt: now,
      });
    }

    if (b.followUpAt !== undefined && b.followUpAt !== prev.followUpAt && b.followUpAt) {
      activities.unshift({
        id: makeId('act'),
        type: String(b.followUpType || prev.followUpType || 'Call'),
        summary: String(b.followUpNote || 'Follow-up scheduled').trim(),
        outcome: `Scheduled for ${String(b.followUpAt).replace('T', ' ')}`,
        authorName: actor,
        createdAt: now,
      });
    }

    const nextVenueName =
      b.venueName !== undefined
        ? String(b.venueName).trim()
        : b.customerName !== undefined
          ? String(b.customerName).trim()
          : prev.venueName || prev.customerName;
    const nextCategory =
      b.venueCategory !== undefined
        ? String(b.venueCategory).trim()
        : b.eventType !== undefined
          ? String(b.eventType).trim()
          : prev.venueCategory || prev.eventType;

    const updated = {
      ...prev,
      customerName: nextVenueName,
      venueName: nextVenueName,
      contactName: b.contactName !== undefined ? String(b.contactName).trim() : (prev.contactName || ''),
      phone: b.phone !== undefined ? String(b.phone).trim() : prev.phone,
      email: b.email !== undefined ? String(b.email).trim() : prev.email,
      city: b.city !== undefined ? String(b.city).trim() : prev.city,
      venueCategory: nextCategory,
      eventType: nextCategory,
      interestedPlan: b.interestedPlan !== undefined ? String(b.interestedPlan).trim() : (prev.interestedPlan || ''),
      paxSegment: b.paxSegment !== undefined ? String(b.paxSegment).trim() : (prev.paxSegment || ''),
      eventDate: b.eventDate !== undefined ? String(b.eventDate).trim() : prev.eventDate,
      guests: b.guests !== undefined ? Number(b.guests) || 0 : prev.guests,
      estimatedValue: b.estimatedValue !== undefined ? Number(b.estimatedValue) || 0 : prev.estimatedValue,
      closedValue: b.closedValue !== undefined ? Number(b.closedValue) || 0 : prev.closedValue,
      stage: nextStage,
      priority: nextPriority,
      source: b.source !== undefined ? String(b.source).trim() : prev.source,
      ownerId: b.ownerId !== undefined ? String(b.ownerId).trim() : prev.ownerId,
      ownerName: b.ownerName !== undefined ? String(b.ownerName).trim() : prev.ownerName,
      followUpAt: b.followUpAt !== undefined ? String(b.followUpAt).trim() : prev.followUpAt,
      followUpType: b.followUpType !== undefined ? String(b.followUpType).trim() : prev.followUpType,
      followUpNote: b.followUpNote !== undefined ? String(b.followUpNote).trim() : prev.followUpNote,
      notes: b.notes !== undefined ? String(b.notes).trim() : prev.notes,
      lostReason: b.lostReason !== undefined ? String(b.lostReason).trim() : prev.lostReason,
      activities,
      updatedAt: now,
    };

    store.leads[idx] = updated;
    writeCrmStore(store);

    res.json({ status: 'success', data: updated });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to update CRM lead' });
  }
};

exports.addCrmLeadActivity = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const b = req.body || {};
    const store = readCrmStore();
    const idx = (store.leads || []).findIndex((l) => l.id === id);

    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'CRM lead not found' });
    }

    const prev = store.leads[idx];
    const now = new Date().toISOString();
    const summary = String(b.summary || '').trim();
    if (!summary) {
      return res.status(400).json({ status: 'error', message: 'Activity summary is required.' });
    }

    const activity = {
      id: makeId('act'),
      type: String(b.type || 'Call').trim(),
      summary,
      outcome: String(b.outcome || '').trim(),
      authorName: String(b.authorName || prev.ownerName || 'Team').trim(),
      createdAt: now,
    };

    const nextStage =
      b.nextStage && STAGES.includes(b.nextStage) ? b.nextStage : prev.stage;

    const updated = {
      ...prev,
      stage: nextStage,
      followUpAt:
        b.clearFollowUp
          ? ''
          : b.nextFollowUpAt !== undefined
            ? String(b.nextFollowUpAt).trim()
            : prev.followUpAt,
      followUpType:
        b.nextFollowUpType !== undefined ? String(b.nextFollowUpType).trim() : prev.followUpType,
      followUpNote:
        b.nextFollowUpNote !== undefined ? String(b.nextFollowUpNote).trim() : prev.followUpNote,
      activities: [activity, ...(Array.isArray(prev.activities) ? prev.activities : [])],
      updatedAt: now,
    };

    store.leads[idx] = updated;
    writeCrmStore(store);

    res.json({ status: 'success', data: updated });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to add activity' });
  }
};

exports.deleteCrmLead = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const store = readCrmStore();
    const before = store.leads.length;
    store.leads = store.leads.filter((l) => l.id !== id);
    if (store.leads.length === before) {
      return res.status(404).json({ status: 'error', message: 'CRM lead not found' });
    }
    writeCrmStore(store);
    res.json({ status: 'success', message: 'Lead deleted' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to delete CRM lead' });
  }
};
