const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'blog-store.json');

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function readBlogStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.posts)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read blog-store.json:', err.message);
  }
  return { posts: [], updatedAt: new Date().toISOString() };
}

function writeBlogStore(store) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const payload = {
      posts: Array.isArray(store?.posts) ? store.posts : [],
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
    return payload;
  } catch (err) {
    console.warn('Failed to write blog-store.json:', err.message);
    return store;
  }
}

function estimateReadTime(text) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function normalizeFaqs(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((f) => ({
      question: String(f?.question || '').trim(),
      answer: String(f?.answer || '').trim(),
    }))
    .filter((f) => f.question && f.answer);
}

function normalizeKeywords(raw) {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map((k) => String(k || '').trim()).filter(Boolean)));
  }
  if (typeof raw === 'string') {
    return Array.from(
      new Set(
        raw
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      )
    );
  }
  return [];
}

function makeUniqueSlug(desiredSlug, existingPosts, excludeId) {
  const base = slugify(desiredSlug) || `blog-${Date.now()}`;
  const used = new Set(
    existingPosts
      .filter((p) => p.id !== excludeId)
      .map((p) => String(p.slug || '').toLowerCase())
  );
  if (!used.has(base)) return base;
  let counter = 2;
  while (used.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

module.exports = {
  slugify,
  readBlogStore,
  writeBlogStore,
  estimateReadTime,
  normalizeFaqs,
  normalizeKeywords,
  makeUniqueSlug,
};
