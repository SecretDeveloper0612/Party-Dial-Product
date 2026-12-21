'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Link2,
  List,
  Loader2,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SEO_CITIES_DATA } from '@/config/seo-data';
import { storage, ID, STORAGE_BUCKET_ID } from '@/lib/appwrite';

interface BlogFaq {
  question: string;
  answer: string;
}

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  city: string;
  author: string;
  status: 'draft' | 'published';
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  keywords: string[];
  faqs: BlogFaq[];
  ctaLabel: string;
  ctaHref: string;
  readTimeMinutes: number;
  wordCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const BLOG_CATEGORIES = [
  'Wedding Guides',
  'Birthday Planning',
  'Corporate Events',
  'Venue Guides',
  'Uttarakhand Destinations',
  'Event Tips & Checklists',
];

function getServerApiUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

function getClientPublicUrl(): string {
  const raw = process.env.NEXT_PUBLIC_CLIENT_URL || 'https://www.partydial.com';
  return raw.replace(/\/+$/, '');
}

function slugifyText(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminBlogsPage() {
  const apiBase = useMemo(() => getServerApiUrl(), []);
  const clientUrl = useMemo(() => getClientPublicUrl(), []);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Editor state (null = list view, object = create/edit mode)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [category, setCategory] = useState('Wedding Guides');
  const [city, setCity] = useState('Uttarakhand');
  const [author, setAuthor] = useState('PartyDial Editorial');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [keywordsCsv, setKeywordsCsv] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Explore Verified Venues');
  const [ctaHref, setCtaHref] = useState('/venues');
  const [faqs, setFaqs] = useState<BlogFaq[]>([]);

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleCoverImageUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotice('error', 'Please select a valid image file (JPG, PNG, WebP).');
      return;
    }
    setUploadingCover(true);
    try {
      const uploaded = await storage.createFile(STORAGE_BUCKET_ID, ID.unique(), file);
      const endpoint =
        process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://sgp.cloud.appwrite.io/v1';
      const projectId =
        process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '69ae84bc001ca4edf8c2';
      const viewUrl = `${endpoint}/storage/buckets/${STORAGE_BUCKET_ID}/files/${uploaded.$id}/view?project=${projectId}`;
      setCoverImage(viewUrl);
      showNotice('success', 'Cover image uploaded!');
    } catch (err: any) {
      showNotice('error', err?.message || 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/blogs?all=true`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.data)) {
        setPosts(json.data);
      }
    } catch {
      showNotice('error', 'Failed to load blogs from server.');
    } finally {
      setLoading(false);
    }
  }, [apiBase, showNotice]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const openNewPost = () => {
    setEditingId(null);
    setSlugTouched(false);
    setTitle('');
    setSlug('');
    setExcerpt('');
    setContent('');
    setCoverImage('');
    setCategory('Wedding Guides');
    setCity('Uttarakhand');
    setAuthor('PartyDial Editorial');
    setStatus('draft');
    setMetaTitle('');
    setMetaDescription('');
    setFocusKeyword('');
    setKeywordsCsv('');
    setCtaLabel('Explore Verified Venues');
    setCtaHref('/venues');
    setFaqs([{ question: '', answer: '' }]);
    setIsEditorOpen(true);
  };

  const openEditPost = (post: BlogPost) => {
    setEditingId(post.id);
    setSlugTouched(true);
    setTitle(post.title || '');
    setSlug(post.slug || '');
    setExcerpt(post.excerpt || '');
    setContent(post.content || '');
    setCoverImage(post.coverImage || '');
    setCategory(post.category || 'Wedding Guides');
    setCity(post.city || 'Uttarakhand');
    setAuthor(post.author || 'PartyDial Editorial');
    setStatus(post.status === 'published' ? 'published' : 'draft');
    setMetaTitle(post.metaTitle || '');
    setMetaDescription(post.metaDescription || '');
    setFocusKeyword(post.focusKeyword || '');
    setKeywordsCsv(Array.isArray(post.keywords) ? post.keywords.join(', ') : '');
    setCtaLabel(post.ctaLabel || 'Explore Verified Venues');
    setCtaHref(post.ctaHref || '/venues');
    setFaqs(
      Array.isArray(post.faqs) && post.faqs.length > 0
        ? post.faqs
        : [{ question: '', answer: '' }]
    );
    setIsEditorOpen(true);
  };

  const insertSnippet = (snippet: string) => {
    const el = contentRef.current;
    if (!el) {
      setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const next = content.slice(0, start) + snippet + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 0);
  };

  const handleAutoSuggestKeywords = () => {
    const targetCity = city || 'Uttarakhand';
    const citySlug = slugifyText(targetCity) || 'uttarakhand';
    const lowerCat = category.toLowerCase();
    const suggestions = lowerCat.includes('wedding')
      ? [
          `best wedding venues in ${targetCity}`,
          `banquet halls in ${targetCity}`,
          `marriage gardens in ${targetCity}`,
          `wedding planning checklist ${targetCity}`,
          `wedding venue cost in ${targetCity}`,
          `destination wedding ${targetCity}`,
          `shaadi halls ${targetCity}`,
          `PartyDial wedding venues`,
        ]
      : lowerCat.includes('birthday')
        ? [
            `birthday party venues in ${targetCity}`,
            `kids birthday party places in ${targetCity}`,
            `rooftop birthday party ${targetCity}`,
            `birthday hall booking ${targetCity}`,
            `affordable birthday venues ${targetCity}`,
            `birthday celebration packages ${targetCity}`,
          ]
        : lowerCat.includes('corporate')
          ? [
              `corporate event venues in ${targetCity}`,
              `conference halls in ${targetCity}`,
              `team outing resorts ${targetCity}`,
              `seminar venue booking ${targetCity}`,
              `office party places ${targetCity}`,
            ]
          : [
              `best event venues in ${targetCity}`,
              `party halls in ${targetCity}`,
              `banquet hall booking ${targetCity}`,
              `resorts and farmhouses in ${targetCity}`,
              `zero brokerage venue booking ${targetCity}`,
            ];

    if (!focusKeyword.trim()) {
      setFocusKeyword(suggestions[0]);
    }
    const existing = keywordsCsv
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...existing, ...suggestions]));
    setKeywordsCsv(merged.join(', '));
    if (ctaHref === '/venues') {
      const catSlug = lowerCat.includes('wedding')
        ? 'wedding-venues'
        : lowerCat.includes('birthday')
          ? 'birthday-party-venues'
          : lowerCat.includes('corporate')
            ? 'corporate-event-venues'
            : 'banquet-halls';
      setCtaHref(`/venues/${citySlug}/${catSlug}`);
    }
    showNotice('success', 'SEO keywords and venue link suggested.');
  };

  const handleSavePost = async (targetStatus: 'draft' | 'published') => {
    if (!title.trim()) {
      showNotice('error', 'Please enter a blog title.');
      return;
    }
    if (!content.trim()) {
      showNotice('error', 'Please write blog content before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: (slug || slugifyText(title)).trim(),
        excerpt: excerpt.trim(),
        content: content.trim(),
        coverImage: coverImage.trim(),
        category,
        city,
        author: author.trim() || 'PartyDial Editorial',
        status: targetStatus,
        metaTitle: (metaTitle || title).trim(),
        metaDescription: (metaDescription || excerpt).trim(),
        focusKeyword: focusKeyword.trim(),
        keywords: keywordsCsv
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
        ctaLabel: ctaLabel.trim() || 'Explore Verified Venues',
        ctaHref: ctaHref.trim() || '/venues',
      };

      const url = editingId ? `${apiBase}/blogs/${editingId}` : `${apiBase}/blogs`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json?.message || 'Failed to save blog');
      }

      setStatus(targetStatus);
      await fetchPosts();
      setIsEditorOpen(false);
      showNotice(
        'success',
        targetStatus === 'published'
          ? 'Blog published and added to sitemap!'
          : 'Blog saved as draft.'
      );
    } catch (err: any) {
      showNotice('error', err?.message || 'Could not save blog.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: BlogPost) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const res = await fetch(`${apiBase}/blogs/${post.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        await fetchPosts();
        showNotice(
          'success',
          nextStatus === 'published' ? 'Post published!' : 'Post moved to drafts.'
        );
      }
    } catch {
      showNotice('error', 'Failed to update status.');
    }
  };

  const handleDeletePost = async (post: BlogPost) => {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${apiBase}/blogs/${post.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        await fetchPosts();
        showNotice('success', 'Blog post deleted.');
      }
    } catch {
      showNotice('error', 'Failed to delete blog post.');
    }
  };

  const wordCount = useMemo(
    () => content.trim().split(/\s+/).filter(Boolean).length,
    [content]
  );
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  const seoChecks = useMemo(() => {
    const fk = focusKeyword.trim().toLowerCase();
    const effectiveMetaTitle = (metaTitle || title).trim();
    const effectiveMetaDesc = (metaDescription || excerpt).trim();
    const hasFaq = faqs.some((f) => f.question.trim() && f.answer.trim());
    return [
      {
        label: 'Focus keyword set & present in title/content',
        ok:
          Boolean(fk) &&
          (title.toLowerCase().includes(fk) || content.toLowerCase().includes(fk)),
      },
      {
        label: `Meta title optimal (${effectiveMetaTitle.length}/60 chars)`,
        ok: effectiveMetaTitle.length >= 25 && effectiveMetaTitle.length <= 65,
      },
      {
        label: `Meta description optimal (${effectiveMetaDesc.length}/155 chars)`,
        ok: effectiveMetaDesc.length >= 80 && effectiveMetaDesc.length <= 165,
      },
      {
        label: `Article depth (${wordCount} words — 300+ recommended)`,
        ok: wordCount >= 300,
      },
      {
        label: 'FAQ schema entries added (for rich snippets)',
        ok: hasFaq,
      },
    ];
  }, [focusKeyword, metaTitle, title, metaDescription, excerpt, content, wordCount, faqs]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.title} ${p.slug} ${p.focusKeyword} ${p.city} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, statusFilter, categoryFilter, searchQuery]);

  const stats = useMemo(
    () => ({
      total: posts.length,
      published: posts.filter((p) => p.status === 'published').length,
      drafts: posts.filter((p) => p.status !== 'published').length,
      totalWords: posts.reduce((acc, p) => acc + (p.wordCount || 0), 0),
    }),
    [posts]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6 font-poppins">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-600 border-emerald-500 text-white'
              : 'bg-rose-600 border-rose-500 text-white'
          }`}
        >
          <CheckCircle2 size={15} />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight flex items-center gap-2.5">
            <BookOpen size={22} className="text-[#9d50bb]" />
            <span>SEO Blog Manager</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish SEO-optimized wedding guides, venue tips &amp; city articles that automatically link to PartyDial listings and update `sitemap-blogs.xml`.
          </p>
        </div>

        {!isEditorOpen ? (
          <button
            type="button"
            onClick={openNewPost}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Plus size={15} />
            <span>Write New Blog</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditorOpen(false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer shrink-0"
          >
            <X size={14} />
            <span>Back to All Posts</span>
          </button>
        )}
      </div>

      {!isEditorOpen ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Articles', val: stats.total, color: 'text-slate-900' },
              { label: 'Published (Indexed)', val: stats.published, color: 'text-emerald-600' },
              { label: 'Drafts', val: stats.drafts, color: 'text-amber-600' },
              { label: 'Total SEO Words', val: stats.totalWords.toLocaleString(), color: 'text-[#9d50bb]' },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm"
              >
                <p className="text-xs text-slate-500">{card.label}</p>
                <p className={`text-2xl font-semibold mt-1 ${card.color}`}>{card.val}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search blog title, focus keyword, city..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 outline-none"
            >
              <option value="all">All Categories</option>
              {BLOG_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Table / List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 size={16} className="animate-spin" />
                <span>Loading blog articles...</span>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <FileText size={28} className="mx-auto text-slate-300" />
                <p className="text-sm font-medium text-slate-700">No blog posts yet</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Start writing SEO articles targeting Uttarakhand cities, wedding guides, birthday venues, and banquet price tips.
                </p>
                <button
                  type="button"
                  onClick={openNewPost}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium cursor-pointer"
                >
                  <Plus size={14} /> Write First Article
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredPosts.map((post) => (
                  <div
                    key={post.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            post.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {post.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                        <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {post.category}
                        </span>
                        {post.city && (
                          <span className="text-[11px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                            {post.city}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {post.wordCount} words • {post.readTimeMinutes} min read
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                        {post.title}
                      </h3>

                      <p className="text-xs text-slate-500 truncate">
                        /blog/{post.slug}
                        {post.focusKeyword ? ` • Focus: "${post.focusKeyword}"` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(post)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          post.status === 'published'
                            ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {post.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(`${clientUrl}/blog/${post.slug}`);
                          showNotice('success', 'Blog URL copied!');
                        }}
                        title="Copy live URL"
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Copy size={14} />
                      </button>

                      {post.status === 'published' && (
                        <a
                          href={`${clientUrl}/blog/${post.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          title="View live post"
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditPost(post)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                      >
                        <Edit3 size={13} /> Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete post"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* BLOG & SEO EDITOR */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Main Content */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Blog Title (H1) *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTitle(val);
                    if (!slugTouched) setSlug(slugifyText(val));
                  }}
                  placeholder="e.g. Best Wedding Venues in Dehradun: Complete 2026 Price Guide"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 outline-none focus:border-[#9d50bb] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    URL Slug
                  </label>
                  <div className="flex items-center rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 focus-within:border-[#9d50bb] focus-within:bg-white">
                    <span className="text-xs text-slate-400 mr-1">/blog/</span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(slugifyText(e.target.value));
                      }}
                      placeholder="best-wedding-venues-in-dehradun"
                      className="w-full text-xs text-slate-800 bg-transparent outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Cover Image
                  </label>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleCoverImageUpload(e.target.files)}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {uploadingCover ? (
                        <>
                          <Loader2 size={14} className="animate-spin text-[#9d50bb]" />
                          <span>Uploading image...</span>
                        </>
                      ) : (
                        <>
                          <Upload size={14} className="text-[#9d50bb]" />
                          <span>{coverImage ? 'Replace Cover Image' : 'Upload Cover Image'}</span>
                        </>
                      )}
                    </button>
                    {coverImage && (
                      <button
                        type="button"
                        onClick={() => setCoverImage('')}
                        className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-xs font-medium hover:bg-rose-100 cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {coverImage ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 h-44 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage}
                    alt={title || 'Cover preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="w-full h-28 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 hover:bg-slate-50 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <ImageIcon size={20} />
                  <span className="text-xs font-medium">Click to upload blog cover photo</span>
                </button>
              )}

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Short Excerpt (Shown on Blog Cards)
                </label>
                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Write a 1–2 sentence summary of the article..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb] focus:bg-white"
                />
              </div>

              {/* Content Editor + Toolbar */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-700">
                    Article Content (Markdown supported) *
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {wordCount} words • {readTime} min read
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => insertSnippet('\n## Section Heading\n')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Heading2 size={13} /> H2
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('\n### Subheading\n')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Heading3 size={13} /> H3
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('\n- Bullet point\n')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <List size={13} /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('**important highlight**')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Bold
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet(
                        ` [Explore ${city || 'Uttarakhand'} Venues](/venues/${slugifyText(city || 'uttarakhand')})`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-[11px] font-medium text-purple-700 hover:bg-purple-100 cursor-pointer"
                  >
                    <Link2 size={13} /> Insert Venue Link
                  </button>
                </div>

                <textarea
                  ref={contentRef}
                  rows={16}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="## Why Choosing the Right Venue Matters&#10;&#10;Write helpful, localized venue tips, price ranges, guest capacity guidance, and links to city pages..."
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed outline-none focus:border-[#9d50bb] focus:bg-white font-mono"
                />
              </div>
            </div>

            {/* FAQ Schema Builder */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    FAQ Schema Builder (Google Rich Results)
                  </h2>
                  <p className="text-xs text-slate-500">
                    FAQs added here render on the article and emit `FAQPage` JSON-LD automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                >
                  <Plus size={13} /> Add FAQ
                </button>
              </div>

              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500">
                        FAQ #{idx + 1}
                      </span>
                      {faqs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700 text-xs cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFaqs((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, question: val } : item))
                        );
                      }}
                      placeholder="Question (e.g. What is the average wedding venue cost in Dehradun?)"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 outline-none"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFaqs((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, answer: val } : item))
                        );
                      }}
                      placeholder="Concise, helpful answer..."
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Publish + On-Page SEO Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            {/* Publish Box */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Publishing</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    status === 'published'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {status === 'published' ? 'Published' : 'Draft'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none"
                  >
                    {BLOG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">Target City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none"
                  >
                    <option value="Uttarakhand">Uttarakhand (All)</option>
                    {SEO_CITIES_DATA.map((c) => (
                      <option key={c.slug} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Author Name</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSavePost('draft')}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save size={14} /> Save Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSavePost('published')}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  <span>Publish</span>
                </button>
              </div>
            </div>

            {/* SEO Meta Box */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Globe size={15} className="text-[#9d50bb]" />
                  On-Page SEO Settings
                </h2>
                <button
                  type="button"
                  onClick={handleAutoSuggestKeywords}
                  className="text-[11px] font-medium text-[#9d50bb] hover:underline cursor-pointer"
                >
                  Auto-Suggest
                </button>
              </div>

              <div>
                <label className="text-[11px] text-slate-500 block mb-1">
                  Focus Keyword
                </label>
                <input
                  type="text"
                  value={focusKeyword}
                  onChange={(e) => setFocusKeyword(e.target.value)}
                  placeholder="e.g. best wedding venues in Dehradun"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Meta Title</span>
                  <span>{(metaTitle || title).length}/60</span>
                </div>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder={title || 'SEO Title for Google Search'}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Meta Description</span>
                  <span>{(metaDescription || excerpt).length}/155</span>
                </div>
                <textarea
                  rows={3}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Compelling meta description with focus keyword..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-500 block mb-1">
                  Related Keywords (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={keywordsCsv}
                  onChange={(e) => setKeywordsCsv(e.target.value)}
                  placeholder="banquet halls in dehradun, marriage gardens, wedding prices..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:border-[#9d50bb]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">CTA Label</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1">CTA Link</label>
                  <input
                    type="text"
                    value={ctaHref}
                    onChange={(e) => setCtaHref(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Live SEO Checklist */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Eye size={14} className="text-[#9d50bb]" />
                On-Page SEO Checklist
              </h3>
              <ul className="space-y-2">
                {seoChecks.map((check) => (
                  <li key={check.label} className="flex items-start gap-2 text-xs">
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                        check.ok
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {check.ok ? '✓' : '•'}
                    </span>
                    <span className={check.ok ? 'text-slate-700' : 'text-slate-400'}>
                      {check.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
