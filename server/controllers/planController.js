const { databases, DATABASE_ID } = require('../config/appwrite');
const { ID, Query } = require('node-appwrite');

const PLANS_COLLECTION_ID = process.env.APPWRITE_PLANS_COLLECTION_ID || 'plans';

// Default plans to return if collection doesn't exist or is empty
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
      'Full CRM, Quotation Builder & Digital PDF Invoices'
    ],
    status: 'active'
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
      'High Category & City Search Placement'
    ],
    status: 'active'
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
      'Dedicated Partner Growth Manager'
    ],
    status: 'active'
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
      'Lead CRM, Quotation Builder & PDF Invoices'
    ],
    status: 'active'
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
      'Official Verified Partner Badge'
    ],
    status: 'active'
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
      'Dedicated Partner Growth Manager'
    ],
    status: 'active'
  }
];

exports.getAllPlans = async (req, res) => {
  try {
    // We prioritize the specialized professional plans for the quotation system
    // even if the database has other operational plans.
    let docs = [];
    try {
      const result = await databases.listDocuments(DATABASE_ID, PLANS_COLLECTION_ID, [Query.limit(100)]);
      docs = result.documents.map(doc => {
        let parsedFeatures = [];
        try {
          parsedFeatures = typeof doc.features === 'string' ? JSON.parse(doc.features) : (Array.isArray(doc.features) ? doc.features : []);
        } catch {
          parsedFeatures = [];
        }
        return { ...doc, features: parsedFeatures };
      });
    } catch (dbErr) {
      console.log("Database plans not found, using professional defaults only.");
    }

    // Merge or prioritize default professional plans
    const combinedPlans = [...DEFAULT_PLANS];
    
    // Only add database plans if they don't overlap with our professional IDs
    docs.forEach(d => {
       if (!combinedPlans.find(p => p.$id === d.$id)) {
          combinedPlans.push(d);
       }
    });

    res.json({ status: 'success', data: combinedPlans });
  } catch (error) {
    res.json({ status: 'success', data: DEFAULT_PLANS, message: 'System fallback to professional plans' });
  }
};

exports.createPlan = async (req, res) => {
  try {
    const { name, price, duration, leadLimit, features, status } = req.body;
    
    const planData = {
      name,
      price: parseInt(price),
      duration: parseInt(duration),
      leadLimit: parseInt(leadLimit),
      features: Array.isArray(features) ? JSON.stringify(features) : '[]',
      status: status || 'active'
    };

    const result = await databases.createDocument(
      DATABASE_ID,
      PLANS_COLLECTION_ID,
      ID.unique(),
      planData
    );

    res.json({ status: 'success', data: result });
  } catch (error) {
    if (error.message.includes('not be found')) {
      return res.status(404).json({ 
        status: 'error', 
        message: "Appwrite Error: The 'plans' collection is missing. Please create a collection with ID 'plans' in your Appwrite dashboard and add these attributes: name (string), price (integer), duration (integer), leadLimit (integer), features (string), status (string)." 
      });
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, duration, leadLimit, features, status } = req.body;

    // Support updating seeded professional plans in-memory even if not yet stored in Appwrite
    const defaultMatch = DEFAULT_PLANS.find((p) => p.$id === id);
    if (defaultMatch) {
      if (name) defaultMatch.name = name;
      if (price !== undefined) defaultMatch.price = parseInt(price);
      if (duration !== undefined) defaultMatch.duration = parseInt(duration);
      if (leadLimit !== undefined) defaultMatch.leadLimit = parseInt(leadLimit);
      if (features) defaultMatch.features = Array.isArray(features) ? features : defaultMatch.features;
      if (status) defaultMatch.status = status;
      try {
        await databases.updateDocument(DATABASE_ID, PLANS_COLLECTION_ID, id, {
          ...(name ? { name } : {}),
          ...(price !== undefined ? { price: parseInt(price) } : {}),
          ...(duration !== undefined ? { duration: parseInt(duration) } : {}),
          ...(leadLimit !== undefined ? { leadLimit: parseInt(leadLimit) } : {}),
          ...(features ? { features: Array.isArray(features) ? JSON.stringify(features) : '[]' } : {}),
          ...(status ? { status } : {}),
        });
      } catch {
        // Default plans fallback safely in memory when Appwrite document is not created
      }
      return res.json({ status: 'success', data: defaultMatch });
    }

    const planData = {};
    if (name) planData.name = name;
    if (price !== undefined) planData.price = parseInt(price);
    if (duration !== undefined) planData.duration = parseInt(duration);
    if (leadLimit !== undefined) planData.leadLimit = parseInt(leadLimit);
    if (features) planData.features = Array.isArray(features) ? JSON.stringify(features) : '[]';
    if (status) planData.status = status;

    const result = await databases.updateDocument(
      DATABASE_ID,
      PLANS_COLLECTION_ID,
      id,
      planData
    );

    res.json({ status: 'success', data: result });
  } catch (error) {
    if (error.message.includes('not be found')) {
      return res.status(404).json({ 
        status: 'error', 
        message: "Appwrite Error: The 'plans' collection is missing. Please create a collection with ID 'plans' in your Appwrite dashboard and add these attributes: name (string), price (integer), duration (integer), leadLimit (integer), features (string), status (string)." 
      });
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const { id } = req.params;
    await databases.deleteDocument(DATABASE_ID, PLANS_COLLECTION_ID, id);
    res.json({ status: 'success', message: 'Plan deleted' });
  } catch (error) {
    if (error.message.includes('not be found')) {
      return res.status(404).json({ 
        status: 'error', 
        message: "Appwrite Error: The 'plans' collection is missing. Please create a collection with ID 'plans' in your Appwrite dashboard and add these attributes: name (string), price (integer), duration (integer), leadLimit (integer), features (string), status (string)." 
      });
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};
