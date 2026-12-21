import { readDoStore, writeDoStore } from '../utils/doStore';

const BLOG_STORE_KEY = 'blog_store_v1';

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `post-${Date.now()}`;
}

function makeUniqueSlug(raw, existing, excludeId) {
  const base = slugify(raw);
  let candidate = base;
  let counter = 2;
  const used = new Set(
    (existing || [])
      .filter((p) => p.id !== excludeId)
      .map((p) => String(p.slug || '').toLowerCase())
  );
  while (used.has(candidate.toLowerCase())) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

function buildWordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function estimateReadTime(text) {
  return Math.max(1, Math.ceil(buildWordCount(text) / 200));
}

function normalizeKeywords(raw) {
  if (Array.isArray(raw)) return raw.map((k) => String(k).trim()).filter(Boolean);
  return String(raw || '').split(',').map((k) => k.trim()).filter(Boolean);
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

async function getStore(env) {
  const data = await readDoStore(env, BLOG_STORE_KEY, { posts: [] });
  return { posts: Array.isArray(data?.posts) ? data.posts : [] };
}

export const listBlogs = async (c) => {
  try {
    const includeAll = c.req.query('all') === 'true';
    const categoryFilter = String(c.req.query('category') || '').trim().toLowerCase();
    const cityFilter = String(c.req.query('city') || '').trim().toLowerCase();
    const searchQ = String(c.req.query('q') || '').trim().toLowerCase();

    const store = await getStore(c.env);
    let posts = [...store.posts];

    if (!includeAll) posts = posts.filter((p) => p.status === 'published');
    if (categoryFilter) posts = posts.filter((p) => String(p.category || '').toLowerCase() === categoryFilter);
    if (cityFilter) posts = posts.filter((p) => String(p.city || '').toLowerCase() === cityFilter);
    if (searchQ) {
      posts = posts.filter((p) => {
        const hay = `${p.title} ${p.excerpt} ${p.focusKeyword} ${(p.keywords || []).join(' ')} ${p.category} ${p.city}`.toLowerCase();
        return hay.includes(searchQ);
      });
    }

    posts.sort((a, b) => new Date(b.publishedAt || b.updatedAt || b.createdAt || 0).getTime() - new Date(a.publishedAt || a.updatedAt || a.createdAt || 0).getTime());
    return c.json({ status: 'success', data: posts }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to list blogs' }, 500);
  }
};

export const getBlogBySlugOrId = async (c) => {
  try {
    const key = String(c.req.param('slugOrId') || '').trim().toLowerCase();
    const preview = c.req.query('preview') === 'true';
    const store = await getStore(c.env);
    const post = store.posts.find(
      (p) => String(p.slug || '').toLowerCase() === key || String(p.id || '').toLowerCase() === key
    );
    if (!post || (!preview && post.status !== 'published')) {
      return c.json({ status: 'error', message: 'Blog post not found' }, 404);
    }
    return c.json({ status: 'success', data: post }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to fetch blog post' }, 500);
  }
};

export const createBlog = async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title || !content) return c.json({ status: 'error', message: 'Title and content are required' }, 400);

    const store = await getStore(c.env);
    const id = `blog_${Date.now().toString(36)}`;
    const slug = makeUniqueSlug(body.slug || title, store.posts, id);
    const status = body.status === 'published' ? 'published' : 'draft';
    const now = new Date().toISOString();

    const post = {
      id,
      title,
      slug,
      excerpt: String(body.excerpt || '').trim() || content.replace(/[#*_`>-]/g, '').slice(0, 155).trim(),
      content,
      coverImage: String(body.coverImage || '').trim(),
      category: String(body.category || 'Venue Guides').trim(),
      city: String(body.city || 'Uttarakhand').trim(),
      author: String(body.author || 'PartyDial Editorial').trim(),
      status,
      metaTitle: String(body.metaTitle || title).trim().slice(0, 70),
      metaDescription: String(body.metaDescription || body.excerpt || '').trim().slice(0, 165),
      focusKeyword: String(body.focusKeyword || '').trim(),
      keywords: normalizeKeywords(body.keywords),
      faqs: normalizeFaqs(body.faqs),
      ctaLabel: String(body.ctaLabel || 'Explore Matching Venues').trim(),
      ctaHref: String(body.ctaHref || '/venues').trim(),
      readTimeMinutes: estimateReadTime(content),
      wordCount: buildWordCount(content),
      publishedAt: status === 'published' ? (body.publishedAt || now) : null,
      createdAt: now,
      updatedAt: now,
    };

    store.posts.unshift(post);
    await writeDoStore(c.env, BLOG_STORE_KEY, { posts: store.posts, updatedAt: now });
    return c.json({ status: 'success', data: post }, 201);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to create blog post' }, 500);
  }
};

export const updateBlog = async (c) => {
  try {
    const id = String(c.req.param('id') || '').trim();
    const body = await c.req.json().catch(() => ({}));
    const store = await getStore(c.env);
    const idx = store.posts.findIndex((p) => p.id === id);
    if (idx === -1) return c.json({ status: 'error', message: 'Blog post not found' }, 404);

    const prev = store.posts[idx];
    const now = new Date().toISOString();
    const nextTitle = body.title !== undefined ? String(body.title).trim() : prev.title;
    const nextContent = body.content !== undefined ? String(body.content).trim() : prev.content;
    const nextStatus = body.status !== undefined ? (body.status === 'published' ? 'published' : 'draft') : prev.status;

    const updated = {
      ...prev,
      title: nextTitle || prev.title,
      slug: body.slug !== undefined ? makeUniqueSlug(body.slug, store.posts, id) : prev.slug,
      excerpt: body.excerpt !== undefined ? String(body.excerpt).trim() : prev.excerpt,
      content: nextContent,
      coverImage: body.coverImage !== undefined ? String(body.coverImage).trim() : prev.coverImage,
      category: body.category !== undefined ? String(body.category).trim() : prev.category,
      city: body.city !== undefined ? String(body.city).trim() : prev.city,
      author: body.author !== undefined ? String(body.author).trim() : prev.author,
      status: nextStatus,
      metaTitle: body.metaTitle !== undefined ? String(body.metaTitle).trim().slice(0, 70) : prev.metaTitle,
      metaDescription: body.metaDescription !== undefined ? String(body.metaDescription).trim().slice(0, 165) : prev.metaDescription,
      focusKeyword: body.focusKeyword !== undefined ? String(body.focusKeyword).trim() : prev.focusKeyword,
      keywords: body.keywords !== undefined ? normalizeKeywords(body.keywords) : prev.keywords,
      faqs: body.faqs !== undefined ? normalizeFaqs(body.faqs) : prev.faqs,
      ctaLabel: body.ctaLabel !== undefined ? String(body.ctaLabel).trim() : prev.ctaLabel,
      ctaHref: body.ctaHref !== undefined ? String(body.ctaHref).trim() : prev.ctaHref,
      readTimeMinutes: estimateReadTime(nextContent),
      wordCount: buildWordCount(nextContent),
      publishedAt: nextStatus === 'published' ? (prev.publishedAt || now) : null,
      updatedAt: now,
    };

    store.posts[idx] = updated;
    await writeDoStore(c.env, BLOG_STORE_KEY, { posts: store.posts, updatedAt: now });
    return c.json({ status: 'success', data: updated }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to update blog post' }, 500);
  }
};

export const deleteBlog = async (c) => {
  try {
    const id = String(c.req.param('id') || '').trim();
    const store = await getStore(c.env);
    const filtered = store.posts.filter((p) => p.id !== id);
    if (filtered.length === store.posts.length) return c.json({ status: 'error', message: 'Blog post not found' }, 404);
    await writeDoStore(c.env, BLOG_STORE_KEY, { posts: filtered, updatedAt: new Date().toISOString() });
    return c.json({ status: 'success', message: 'Blog post deleted' }, 200);
  } catch (err) {
    return c.json({ status: 'error', message: err.message || 'Failed to delete blog post' }, 500);
  }
};
