const STAGES = ['New', 'Contacted', 'Follow-up', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
const PRIORITIES = ['High', 'Medium', 'Low'];

function makeId(prefix = 'crm') {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return `${prefix}_${rand}`;
}

function getCrmStub(env) {
  if (!env?.REALTIME_DO) {
    throw new Error('REALTIME_DO binding is missing.');
  }
  const id = env.REALTIME_DO.idFromName('crm_leads_store');
  return env.REALTIME_DO.get(id);
}

async function readLeadsFromDo(env) {
  const stub = getCrmStub(env);
  const res = await stub.fetch('https://internal/crm/leads', { method: 'GET' });
  if (!res.ok) throw new Error('Failed to read CRM leads from Durable Object');
  const json = await res.json();
  return Array.isArray(json?.leads) ? json.leads : [];
}

async function writeLeadsToDo(env, leads) {
  const stub = getCrmStub(env);
  const res = await stub.fetch('https://internal/crm/leads', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ leads: Array.isArray(leads) ? leads : [] }),
  });
  if (!res.ok) throw new Error('Failed to persist CRM leads to Durable Object');
}

function buildSalesReport(leads) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const byStage = {};
  STAGES.forEach((s) => {
    byStage[s] = { stage: s, count: 0, value: 0 };
  });

  const bySource = {};
  const byOwner = {};

  let totalValue = 0;
  let wonValue = 0;
  let wonCount = 0;
  let lostCount = 0;
  let dueTodayCount = 0;
  let overdueCount = 0;
  let scheduledCount = 0;

  for (const lead of leads) {
    const val = Number(lead.estimatedValue || 0) || 0;
    const closedVal = Number(lead.closedValue || val) || 0;
    const stage = STAGES.includes(lead.stage) ? lead.stage : 'New';
    const src = lead.source || 'Cold Call';
    const ownerKey = lead.ownerId || 'unassigned';
    const ownerLabel = lead.ownerName || 'Unassigned';

    byStage[stage].count += 1;
    byStage[stage].value += stage === 'Won' ? closedVal : val;

    if (!bySource[src]) {
      bySource[src] = { source: src, total: 0, won: 0, value: 0 };
    }
    bySource[src].total += 1;
    bySource[src].value += stage === 'Won' ? closedVal : val;

    if (!byOwner[ownerKey]) {
      byOwner[ownerKey] = {
        ownerId: ownerKey,
        ownerName: ownerLabel,
        total: 0,
        active: 0,
        won: 0,
        lost: 0,
        pipelineValue: 0,
        wonValue: 0,
        dueFollowUps: 0,
      };
    }
    byOwner[ownerKey].total += 1;

    if (stage === 'Won') {
      wonCount += 1;
      wonValue += closedVal;
      bySource[src].won += 1;
      byOwner[ownerKey].won += 1;
      byOwner[ownerKey].wonValue += closedVal;
    } else if (stage === 'Lost') {
      lostCount += 1;
      byOwner[ownerKey].lost += 1;
    } else {
      totalValue += val;
      byOwner[ownerKey].active += 1;
      byOwner[ownerKey].pipelineValue += val;
    }

    if (lead.followUpAt && stage !== 'Won' && stage !== 'Lost') {
      scheduledCount += 1;
      const fDate = String(lead.followUpAt).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(fDate)) {
        if (fDate < todayStr) {
          overdueCount += 1;
          byOwner[ownerKey].dueFollowUps += 1;
        } else if (fDate === todayStr) {
          dueTodayCount += 1;
          byOwner[ownerKey].dueFollowUps += 1;
        }
      }
    }
  }

  const closedTotal = wonCount + lostCount;
  const conversionRate = leads.length > 0 ? Number(((wonCount / leads.length) * 100).toFixed(1)) : 0;
  const winRateOnClosed = closedTotal > 0 ? Number(((wonCount / closedTotal) * 100).toFixed(1)) : 0;

  return {
    summary: {
      totalLeads: leads.length,
      wonCount,
      lostCount,
      activeCount: leads.length - wonCount - lostCount,
      pipelineValue: totalValue,
      wonValue,
      conversionRate,
      winRateOnClosed,
      dueTodayCount,
      overdueCount,
      scheduledCount,
    },
    byStage: Object.values(byStage),
    bySource: Object.values(bySource).sort((a, b) => b.total - a.total),
    byOwner: Object.values(byOwner).sort((a, b) => b.wonValue - a.wonValue || b.total - a.total),
  };
}

export const listCrmLeads = async (c) => {
  try {
    const ownerFilter = String(c.req.query('ownerId') || '').trim();
    const stageFilter = String(c.req.query('stage') || '').trim();
    const priorityFilter = String(c.req.query('priority') || '').trim();
    const searchQ = String(c.req.query('q') || '').trim().toLowerCase();

    const allLeads = await readLeadsFromDo(c.env);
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
    return c.json({ status: 'success', data: leads, salesReport }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to fetch CRM leads' }, 500);
  }
};

export const createCrmLead = async (c) => {
  try {
    const b = await c.req.json().catch(() => ({}));
    const venueName = String(b.venueName || b.customerName || b.name || '').trim();
    const contactName = String(b.contactName || '').trim();
    const customerName = venueName;
    const phone = String(b.phone || '').trim();

    if (!customerName || !phone) {
      return c.json({ status: 'error', message: 'Venue name and phone are required.' }, 400);
    }

    const leads = await readLeadsFromDo(c.env);
    const cleanPhoneDigits = phone.replace(/\D/g, '').slice(-10);
    const duplicate = leads.find((l) => {
      const existingDigits = String(l.phone || '').replace(/\D/g, '').slice(-10);
      return cleanPhoneDigits && existingDigits && existingDigits === cleanPhoneDigits;
    });

    if (duplicate && !b.allowDuplicate) {
      return c.json({
        status: 'error',
        duplicateLeadId: duplicate.id,
        message: `Lead with phone ${phone} already exists (${duplicate.venueName || duplicate.customerName}, owned by ${duplicate.ownerName || 'Unassigned'}).`,
      }, 409);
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

    const nextLeads = [lead, ...leads];
    await writeLeadsToDo(c.env, nextLeads);

    return c.json({ status: 'success', data: lead }, 201);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to create CRM lead' }, 500);
  }
};

export const updateCrmLead = async (c) => {
  try {
    const id = String(c.req.param('id') || '').trim();
    const b = await c.req.json().catch(() => ({}));
    const leads = await readLeadsFromDo(c.env);
    const idx = leads.findIndex((l) => l.id === id);

    if (idx === -1) {
      return c.json({ status: 'error', message: 'CRM lead not found' }, 404);
    }

    const prev = leads[idx];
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

    leads[idx] = updated;
    await writeLeadsToDo(c.env, leads);

    return c.json({ status: 'success', data: updated }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to update CRM lead' }, 500);
  }
};

export const addCrmLeadActivity = async (c) => {
  try {
    const id = String(c.req.param('id') || '').trim();
    const b = await c.req.json().catch(() => ({}));
    const leads = await readLeadsFromDo(c.env);
    const idx = leads.findIndex((l) => l.id === id);

    if (idx === -1) {
      return c.json({ status: 'error', message: 'CRM lead not found' }, 404);
    }

    const prev = leads[idx];
    const now = new Date().toISOString();
    const summary = String(b.summary || '').trim();
    if (!summary) {
      return c.json({ status: 'error', message: 'Activity summary is required.' }, 400);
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
        b.clearFollowUp === true
          ? ''
          : b.nextFollowUpAt !== undefined
            ? String(b.nextFollowUpAt).trim()
            : prev.followUpAt,
      followUpType:
        b.nextFollowUpType !== undefined
          ? String(b.nextFollowUpType).trim()
          : prev.followUpType,
      followUpNote:
        b.clearFollowUp === true
          ? ''
          : b.nextFollowUpNote !== undefined
            ? String(b.nextFollowUpNote).trim()
            : prev.followUpNote,
      lastContactedAt: now,
      updatedAt: now,
      activities: [activity, ...(Array.isArray(prev.activities) ? prev.activities : [])],
    };

    leads[idx] = updated;
    await writeLeadsToDo(c.env, leads);

    return c.json({ status: 'success', data: updated }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to log activity' }, 500);
  }
};

export const deleteCrmLead = async (c) => {
  try {
    const id = String(c.req.param('id') || '').trim();
    const leads = await readLeadsFromDo(c.env);
    const filtered = leads.filter((l) => l.id !== id);
    if (filtered.length === leads.length) {
      return c.json({ status: 'error', message: 'CRM lead not found' }, 404);
    }
    await writeLeadsToDo(c.env, filtered);
    return c.json({ status: 'success', message: 'CRM lead deleted' }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to delete CRM lead' }, 500);
  }
};
