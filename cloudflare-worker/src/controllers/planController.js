import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';

const DEFAULT_PLANS = [
  {
    $id: 'plan_above100_quarterly',
    name: 'Partner Pro Above 100 PAX (Quarterly Plan)',
    price: 23997,
    mrp: 23997,
    monthlyRate: 7999,
    duration: 90,
    billingDuration: 'quarterly',
    paxCategory: 'above100',
    excludesWeddingLeads: false,
    leadLimit: 99999,
    features: [
      'For Resorts, Hotels & Venues Above 100 PAX',
      'All Event Categories Incl. Wedding Leads',
      'Billed ₹23,997 for 3 Months (₹7,999/mo, Incl. GST)',
      'Unlimited Verified Customer Inquiries',
      'Direct WhatsApp, Phone & Email Alerts',
      'Full CRM, Quotation Builder & Digital PDF Invoices',
    ],
    status: 'active',
  },
  {
    $id: 'plan_above100_halfyearly',
    name: 'Partner Pro Above 100 PAX (Half-Yearly Plan)',
    price: 47994,
    mrp: 47994,
    monthlyRate: 7999,
    duration: 180,
    billingDuration: 'halfYearly',
    paxCategory: 'above100',
    excludesWeddingLeads: false,
    leadLimit: 99999,
    features: [
      'For Resorts, Hotels & Venues Above 100 PAX',
      'All Event Categories Incl. Wedding Leads',
      'Billed ₹47,994 for 6 Months (₹7,999/mo, Incl. GST)',
      'Priority Lead Dispatch & Verified Partner Badge',
      'High Category & City Search Placement',
    ],
    status: 'active',
  },
  {
    $id: 'plan_above100_yearly',
    name: 'Partner Pro Above 100 PAX (Yearly Plan)',
    price: 95988,
    mrp: 95988,
    monthlyRate: 7999,
    duration: 365,
    billingDuration: 'annually',
    paxCategory: 'above100',
    excludesWeddingLeads: false,
    leadLimit: 99999,
    features: [
      'For Resorts, Hotels & Venues Above 100 PAX',
      'All Event Categories Incl. Wedding Leads',
      'Billed ₹95,988 for 12 Months (₹7,999/mo, Incl. GST)',
      'Highest City Ranking & Featured Spotlight',
      'Dedicated Partner Growth Manager',
    ],
    status: 'active',
  },
  {
    $id: 'plan_below100_quarterly',
    name: 'Cafe & Restaurant Below 100 PAX (Quarterly Plan)',
    price: 14997,
    mrp: 14997,
    monthlyRate: 4999,
    duration: 90,
    billingDuration: 'quarterly',
    paxCategory: 'below100',
    excludesWeddingLeads: true,
    leadLimit: 99999,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Excludes Wedding Category Leads',
      'Billed ₹14,997 for 3 Months (₹4,999/mo, Incl. GST)',
      'Birthdays, Corporate, Kitty & Social Parties',
      'Direct WhatsApp, Phone & Email Alerts',
      'Lead CRM, Quotation Builder & PDF Invoices',
    ],
    status: 'active',
  },
  {
    $id: 'plan_below100_halfyearly',
    name: 'Cafe & Restaurant Below 100 PAX (Half-Yearly Plan)',
    price: 29994,
    mrp: 29994,
    monthlyRate: 4999,
    duration: 180,
    billingDuration: 'halfYearly',
    paxCategory: 'below100',
    excludesWeddingLeads: true,
    leadLimit: 99999,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Excludes Wedding Category Leads',
      'Billed ₹29,994 for 6 Months (₹4,999/mo, Incl. GST)',
      'Priority Lead Dispatch for <100 PAX Inquiries',
      'Official Verified Partner Badge',
    ],
    status: 'active',
  },
  {
    $id: 'plan_below100_yearly',
    name: 'Cafe & Restaurant Below 100 PAX (Yearly Plan)',
    price: 59988,
    mrp: 59988,
    monthlyRate: 4999,
    duration: 365,
    billingDuration: 'annually',
    paxCategory: 'below100',
    excludesWeddingLeads: true,
    leadLimit: 99999,
    features: [
      'For Cafes & Restaurants Below 100 PAX',
      'Excludes Wedding Category Leads',
      'Billed ₹59,988 for 12 Months (₹4,999/mo, Incl. GST)',
      'Top-Tier Search Ranking for <100 PAX',
      'Dedicated Partner Growth Manager',
    ],
    status: 'active',
  },
];

export const getAllPlans = async (c) => {
  try {
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PLANS_COLLECTION_ID = c.env.APPWRITE_PLANS_COLLECTION_ID || 'plans';
    
    let docs = [];
    try {
      const result = await databases.listDocuments(databaseId, PLANS_COLLECTION_ID, [Query.limit(100)]);
      docs = result.documents.map(doc => ({
        ...doc,
        features: typeof doc.features === 'string' ? JSON.parse(doc.features) : (doc.features || [])
      }));
    } catch (dbErr) {}

    const dbById = new Map(docs.map((d) => [d.$id, d]));
    const combinedPlans = DEFAULT_PLANS.map((def) => dbById.get(def.$id) || def);
    docs.forEach(d => {
       if (!combinedPlans.find(p => p.$id === d.$id)) {
          combinedPlans.push(d);
       }
    });

    return c.json({ status: 'success', data: combinedPlans }, 200);
  } catch (error) {
    return c.json({ status: 'success', data: DEFAULT_PLANS, message: 'System fallback to professional plans' }, 200);
  }
};

export const createPlan = async (c) => {
  try {
    const { name, price, duration, leadLimit, features, status } = await c.req.json();
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PLANS_COLLECTION_ID = c.env.APPWRITE_PLANS_COLLECTION_ID || 'plans';
    
    const planData = {
      name, price: parseInt(price), duration: parseInt(duration), leadLimit: parseInt(leadLimit),
      features: Array.isArray(features) ? JSON.stringify(features) : '[]', status: status || 'active'
    };

    const result = await databases.createDocument(databaseId, PLANS_COLLECTION_ID, ID.unique(), planData);
    return c.json({ status: 'success', data: result }, 201);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const updatePlan = async (c) => {
  try {
    const id = c.req.param('id');
    const { name, price, duration, leadLimit, features, status } = await c.req.json();
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PLANS_COLLECTION_ID = c.env.APPWRITE_PLANS_COLLECTION_ID || 'plans';

    const planData = {};
    if (name) planData.name = name;
    if (price !== undefined) planData.price = parseInt(price);
    if (duration !== undefined) planData.duration = parseInt(duration);
    if (leadLimit !== undefined) planData.leadLimit = parseInt(leadLimit);
    if (features) planData.features = Array.isArray(features) ? JSON.stringify(features) : '[]';
    if (status) planData.status = status;

    const result = await databases.updateDocument(databaseId, PLANS_COLLECTION_ID, id, planData);
    return c.json({ status: 'success', data: result }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const deletePlan = async (c) => {
  try {
    const id = c.req.param('id');
    const { databases, databaseId } = getAppwriteServices(c.env);
    const PLANS_COLLECTION_ID = c.env.APPWRITE_PLANS_COLLECTION_ID || 'plans';
    await databases.deleteDocument(databaseId, PLANS_COLLECTION_ID, id);
    return c.json({ status: 'success', message: 'Plan deleted' }, 200);
  } catch (error) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
