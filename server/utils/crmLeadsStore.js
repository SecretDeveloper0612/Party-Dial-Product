const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'crm-leads-store.json');

const STAGES = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
const PRIORITIES = ['Hot', 'Warm', 'Cold', 'Urgent'];

function readCrmStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.leads)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read crm-leads-store.json:', err.message);
  }
  return { leads: [], updatedAt: new Date().toISOString() };
}

function writeCrmStore(store) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const payload = {
      leads: Array.isArray(store?.leads) ? store.leads : [],
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
    return payload;
  } catch (err) {
    console.warn('Failed to write crm-leads-store.json:', err.message);
    return store;
  }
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
    const src = lead.source || 'Manual';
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

module.exports = {
  STAGES,
  PRIORITIES,
  readCrmStore,
  writeCrmStore,
  buildSalesReport,
};
