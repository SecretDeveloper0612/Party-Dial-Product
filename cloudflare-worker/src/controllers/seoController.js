import { Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';
import { readDoStore, writeDoStore } from '../utils/doStore';

const SEO_STORE_KEY = 'seo_store_v1';

const DEFAULT_CITIES = [
  'Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Nainital', 'Rudrapur',
  'Kashipur', 'Roorkee', 'Almora', 'Pauri', 'Tehri', 'Pithoragarh',
  'Bageshwar', 'Mussoorie', 'Chamoli', 'Uttarkashi', 'Tanakpur', 'Khatima',
  'Ramnagar', 'Kotdwar', 'Ranikhet', 'Srinagar', 'Joshimath', 'Lansdowne'
];

function slugify(str) {
  return String(str || '').toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
}

async function getSeoStore(env) {
  const data = await readDoStore(env, SEO_STORE_KEY, {
    minListingsForIndex: 1,
    customCities: [],
    overrides: {},
    updatedAt: new Date().toISOString(),
  });
  return {
    minListingsForIndex: Number(data?.minListingsForIndex ?? 1),
    customCities: Array.isArray(data?.customCities) ? data.customCities : [],
    overrides: data?.overrides && typeof data.overrides === 'object' ? data.overrides : {},
    updatedAt: data?.updatedAt || new Date().toISOString(),
  };
}

function mergeCities(customCities = [], discovered = []) {
  const map = new Map();
  DEFAULT_CITIES.forEach((name) => {
    const slug = slugify(name);
    map.set(slug, { name, slug, hindiName: name, state: 'Uttarakhand', district: name, localities: [], nearbyCities: [], intro: '' });
  });
  discovered.forEach((raw) => {
    const clean = String(raw || '').trim();
    const slug = slugify(clean);
    if (slug && !map.has(slug)) {
      map.set(slug, { name: clean, slug, hindiName: clean, state: 'Uttarakhand', district: clean, localities: [], nearbyCities: [], intro: '' });
    }
  });
  customCities.forEach((c) => {
    const slug = slugify(c.slug || c.name);
    if (slug) map.set(slug, { ...(map.get(slug) || {}), ...c, slug });
  });
  return Array.from(map.values());
}

export const getBootstrap = async (c) => {
  try {
    const store = await getSeoStore(c.env);
    let discovered = [];
    try {
      const { databases, databaseId, collections } = getAppwriteServices(c.env);
      const venuesRes = await databases.listDocuments(databaseId, collections.venues, [
        Query.equal('isVerified', true),
        Query.equal('status', 'active'),
        Query.limit(5000),
      ]);
      discovered = (venuesRes.documents || []).map((v) => String(v.city || '').trim()).filter(Boolean);
    } catch {
      // non-fatal
    }
    return c.json({
      status: 'success',
      data: {
        minListingsForIndex: store.minListingsForIndex,
        cities: mergeCities(store.customCities, discovered),
        customCities: store.customCities,
        overrides: store.overrides,
        updatedAt: store.updatedAt,
      },
    }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message }, 500);
  }
};

export const upsertPageOverride = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { pathKey, title, metaDescription, focusKeyword, intro, faqs, keywords, forceIndex } = body;
    if (!pathKey || typeof pathKey !== 'string') {
      return c.json({ status: 'error', message: 'pathKey is required' }, 400);
    }
    const normalizedKey = pathKey.startsWith('/') ? pathKey.toLowerCase().replace(/\/+$/, '') || '/' : `/${pathKey.toLowerCase()}`;
    const store = await getSeoStore(c.env);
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
      updatedAt: new Date().toISOString(),
    };
    store.updatedAt = new Date().toISOString();
    await writeDoStore(c.env, SEO_STORE_KEY, store);
    return c.json({ status: 'success', data: store.overrides[normalizedKey], overrides: store.overrides }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message }, 500);
  }
};

export const deletePageOverride = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    if (!body?.pathKey) return c.json({ status: 'error', message: 'pathKey is required' }, 400);
    const store = await getSeoStore(c.env);
    delete store.overrides[String(body.pathKey).toLowerCase()];
    store.updatedAt = new Date().toISOString();
    await writeDoStore(c.env, SEO_STORE_KEY, store);
    return c.json({ status: 'success', overrides: store.overrides }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message }, 500);
  }
};

export const upsertCity = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { name, hindiName, state, district, localities, nearbyCities, intro } = body;
    if (!name || !String(name).trim()) return c.json({ status: 'error', message: 'City name is required' }, 400);
    const cleanName = String(name).trim();
    const slug = slugify(body.slug || cleanName);
    const store = await getSeoStore(c.env);

    const parsedLocalities = Array.isArray(localities) ? localities.map((s) => String(s).trim()).filter(Boolean) : String(localities || '').split(',').map((s) => s.trim()).filter(Boolean);
    const parsedNearby = Array.isArray(nearbyCities) ? nearbyCities.map((s) => String(s).trim()).filter(Boolean) : String(nearbyCities || '').split(',').map((s) => s.trim()).filter(Boolean);
    const nextCity = {
      name: cleanName,
      slug,
      hindiName: String(hindiName || cleanName).trim(),
      state: String(state || 'Uttarakhand').trim(),
      district: String(district || cleanName).trim(),
      localities: parsedLocalities,
      nearbyCities: parsedNearby,
      intro: String(intro || '').trim(),
    };
    const idx = store.customCities.findIndex((item) => slugify(item.slug || item.name) === slug);
    if (idx >= 0) store.customCities[idx] = { ...store.customCities[idx], ...nextCity };
    else store.customCities.push(nextCity);

    store.updatedAt = new Date().toISOString();
    await writeDoStore(c.env, SEO_STORE_KEY, store);

    let discoveredCities = [];
    try {
      const { databases, databaseId, collections } = getAppwriteServices(c.env);
      const res = await databases.listDocuments(databaseId, collections.venues, [Query.limit(5000)]);
      discoveredCities = Array.from(new Set((res.documents || []).map((v) => String(v.city || '').trim()).filter(Boolean)));
    } catch {}

    return c.json({ status: 'success', data: nextCity, cities: mergeCities(store.customCities, discoveredCities) }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message }, 500);
  }
};

export const updateSettings = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const store = await getSeoStore(c.env);
    if (body.minListingsForIndex !== undefined) {
      const num = parseInt(body.minListingsForIndex, 10);
      if (Number.isFinite(num) && num >= 0) store.minListingsForIndex = num;
    }
    store.updatedAt = new Date().toISOString();
    await writeDoStore(c.env, SEO_STORE_KEY, store);
    return c.json({ status: 'success', data: store }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message }, 500);
  }
};
