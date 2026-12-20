const crypto = require('crypto');
const {
  readBlogStore,
  writeBlogStore,
  estimateReadTime,
  normalizeFaqs,
  normalizeKeywords,
  makeUniqueSlug,
} = require('../utils/blogStore');

function buildWordCount(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

exports.listBlogs = async (req, res) => {
  try {
    const includeAll = req.query.all === 'true';
    const categoryFilter = String(req.query.category || '').trim().toLowerCase();
    const cityFilter = String(req.query.city || '').trim().toLowerCase();
    const searchQ = String(req.query.q || '').trim().toLowerCase();

    const store = readBlogStore();
    let posts = Array.isArray(store.posts) ? [...store.posts] : [];

    if (!includeAll) {
      posts = posts.filter((p) => p.status === 'published');
    }
    if (categoryFilter) {
      posts = posts.filter((p) => String(p.category || '').toLowerCase() === categoryFilter);
    }
    if (cityFilter) {
      posts = posts.filter((p) => String(p.city || '').toLowerCase() === cityFilter);
    }
    if (searchQ) {
      posts = posts.filter((p) => {
        const hay = `${p.title} ${p.excerpt} ${p.focusKeyword} ${(p.keywords || []).join(' ')} ${p.category} ${p.city}`.toLowerCase();
        return hay.includes(searchQ);
      });
    }

    posts.sort((a, b) => {
      const tA = new Date(a.publishedAt || a.updatedAt || a.createdAt || 0).getTime();
      const tB = new Date(b.publishedAt || b.updatedAt || b.createdAt || 0).getTime();
      return tB - tA;
    });

    res.json({ status: 'success', data: posts });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to list blogs' });
  }
};

exports.getBlogBySlugOrId = async (req, res) => {
  try {
    const key = String(req.params.slugOrId || '').trim().toLowerCase();
    const preview = req.query.preview === 'true';
    const store = readBlogStore();

    const post = (store.posts || []).find(
      (p) => String(p.slug || '').toLowerCase() === key || String(p.id || '').toLowerCase() === key
    );

    if (!post || (!preview && post.status !== 'published')) {
      return res.status(404).json({ status: 'error', message: 'Blog post not found' });
    }

    res.json({ status: 'success', data: post });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to fetch blog post' });
  }
};

exports.createBlog = async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();

    if (!title) {
      return res.status(400).json({ status: 'error', message: 'Blog title is required' });
    }
    if (!content) {
      return res.status(400).json({ status: 'error', message: 'Blog content is required' });
    }

    const store = readBlogStore();
    const id = `blog_${crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now()}`;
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
    writeBlogStore(store);

    res.status(201).json({ status: 'success', data: post });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to create blog post' });
  }
};

exports.updateBlog = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const body = req.body || {};
    const store = readBlogStore();
    const idx = (store.posts || []).findIndex((p) => p.id === id);

    if (idx === -1) {
      return res.status(404).json({ status: 'error', message: 'Blog post not found' });
    }

    const prev = store.posts[idx];
    const nextTitle = body.title !== undefined ? String(body.title).trim() : prev.title;
    const nextContent = body.content !== undefined ? String(body.content).trim() : prev.content;
    const nextSlug =
      body.slug !== undefined
        ? makeUniqueSlug(body.slug || nextTitle, store.posts, id)
        : prev.slug;
    const nextStatus =
      body.status !== undefined
        ? (body.status === 'published' ? 'published' : 'draft')
        : prev.status;
    const now = new Date().toISOString();

    const updated = {
      ...prev,
      title: nextTitle || prev.title,
      slug: nextSlug,
      excerpt: body.excerpt !== undefined ? String(body.excerpt).trim() : prev.excerpt,
      content: nextContent || prev.content,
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
      readTimeMinutes: estimateReadTime(nextContent || prev.content),
      wordCount: buildWordCount(nextContent || prev.content),
      publishedAt:
        nextStatus === 'published'
          ? prev.publishedAt || now
          : prev.publishedAt,
      updatedAt: now,
    };

    store.posts[idx] = updated;
    writeBlogStore(store);

    res.json({ status: 'success', data: updated });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to update blog post' });
  }
};

exports.deleteBlog = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const store = readBlogStore();
    const before = store.posts.length;
    store.posts = store.posts.filter((p) => p.id !== id);
    if (store.posts.length === before) {
      return res.status(404).json({ status: 'error', message: 'Blog post not found' });
    }
    writeBlogStore(store);
    res.json({ status: 'success', message: 'Blog post deleted' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message || 'Failed to delete blog post' });
  }
};
