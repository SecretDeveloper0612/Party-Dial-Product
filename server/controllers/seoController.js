const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = require('../config/appwrite');
const { Query } = require('node-appwrite');
const { readStore, writeStore, getAllCitiesMerged, slugify } = require('../utils/seoStore');

let discoveredCitiesCache = { data: [], expiresAt: 0 };

exports.getBootstrap = async (req, res) => {
  try {
    const store = readStore();
    let discoveredCities = discoveredCitiesCache.data;
    if (Date.now() > discoveredCitiesCache.expiresAt) {
      try {
        const venuesRes = await databases.listDocuments(DATABASE_ID, VENUES_COLLECTION_ID, [
          Query.equal('isVerified', true),
          Query.equal('status', 'active'),
          Query.limit(5000)
        ]);
        discoveredCities = (venuesRes.documents || [])
          .map((v) => String(v.city || '').trim())
          .filter(Boolean);
        discoveredCitiesCache = { data: discoveredCities, expiresAt: Date.now() + 120000 };
      } catch (e) {
        console.warn('SEO bootstrap venue city discovery skipped:', e.message);
      }
    }

    const cities = getAllCitiesMerged(discoveredCities);
    res.json({
      status: 'success',
      data: {
        minListingsForIndex: store.minListingsForIndex,
        cities,
        customCities: store.customCities,
        overrides: store.overrides,
        updatedAt: store.updatedAt
      }
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};

exports.upsertPageOverride = async (req, res) => {
  try {
    const {
      pathKey,
      title,
      metaDescription,
      focusKeyword,
      intro,
      faqs,
      keywords,
      forceIndex
    } = req.body;

    if (!pathKey || typeof pathKey !== 'string') {
      return res.status(400).json({ status: 'error', message: 'pathKey is required (e.g. /dehradun/banquet-halls)' });
    }

    const normalizedKey = pathKey.startsWith('/') ? pathKey.toLowerCase().replace(/\/+$/, '') || '/' : `/${pathKey.toLowerCase()}`;
    const store = readStore();
    const prev = store.overrides[normalizedKey] || {};

    store.overrides[normalizedKey] = {
      ...prev,
      ...(title !== undefined ? { title: String(title).trim() } : {}),
      ...(metaDescription !== undefined ? { metaDescription: String(metaDescription).trim() } : {}),
      ...(focusKeyword !== undefined ? { focusKeyword: String(focusKeyword).trim() } : {}),
      ...(intro !== undefined ? { intro: String(intro).trim() } : {}),
      ...(Array.isArray(faqs) ? { faqs: faqs.filter((f) => f && f.question && f.answer) } : {}),
      ...(Array.isArray(keywords) ? { keywords: keywords.map((k) => String(k).trim()).filter(Boolean) } : {}),
      ...(forceIndex !== undefined ? { forceIndex: ['auto', 'index', 'noindex'].includes(forceIndex) ? forceIndex : 'auto' } : {}),
      updatedAt: new Date().toISOString()
    };

    const saved = writeStore(store);
    res.json({ status: 'success', data: saved.overrides[normalizedKey], overrides: saved.overrides });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};

exports.deletePageOverride = async (req, res) => {
  try {
    const { pathKey } = req.body;
    if (!pathKey) return res.status(400).json({ status: 'error', message: 'pathKey is required' });
    const store = readStore();
    delete store.overrides[pathKey.toLowerCase()];
    const saved = writeStore(store);
    res.json({ status: 'success', overrides: saved.overrides });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};

exports.upsertCity = async (req, res) => {
  try {
    const { name, hindiName, state, district, localities, nearbyCities, intro } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: 'error', message: 'City name is required' });
    }
    const cleanName = String(name).trim();
    const slug = slugify(req.body.slug || cleanName);
    const store = readStore();

    const parsedLocalities = Array.isArray(localities)
      ? localities.map((s) => String(s).trim()).filter(Boolean)
      : String(localities || '').split(',').map((s) => s.trim()).filter(Boolean);

    const parsedNearby = Array.isArray(nearbyCities)
      ? nearbyCities.map((s) => String(s).trim()).filter(Boolean)
      : String(nearbyCities || '').split(',').map((s) => s.trim()).filter(Boolean);

    const nextCity = {
      name: cleanName,
      slug,
      hindiName: String(hindiName || cleanName).trim(),
      state: String(state || 'Uttarakhand').trim(),
      district: String(district || cleanName).trim(),
      localities: parsedLocalities,
      nearbyCities: parsedNearby,
      intro: String(intro || '').trim()
    };

    const idx = store.customCities.findIndex((c) => slugify(c.slug || c.name) === slug);
    if (idx >= 0) {
      store.customCities[idx] = { ...store.customCities[idx], ...nextCity };
    } else {
      store.customCities.push(nextCity);
    }

    writeStore(store);
    res.json({ status: 'success', data: nextCity, cities: getAllCitiesMerged() });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const { minListingsForIndex } = req.body;
    const store = readStore();
    if (minListingsForIndex !== undefined) {
      const val = Number(minListingsForIndex);
      if (Number.isFinite(val) && val >= 0) {
        store.minListingsForIndex = val;
      }
    }
    const saved = writeStore(store);
    res.json({ status: 'success', data: saved });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};
