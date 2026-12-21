'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_STATE,
  MIN_LISTINGS_FOR_INDEX,
  SEO_CATEGORIES,
  SEO_CITIES_DATA,
  type SeoCityConfig,
} from '@/config/seo-data';
import {
  buildCategoryKeywordList,
  buildCityCategoryIntro,
  buildCityCategoryMetaDescription,
  buildCityCategoryTitle,
  buildFocusKeyword,
  doesVenueMatchCategory,
  doesVenueMatchCity,
  extractVenueStartingPrice,
  fillTemplate,
  slugify,
} from '@/lib/seo-utils';

interface SeoOverride {
  title?: string;
  metaDescription?: string;
  focusKeyword?: string;
  intro?: string;
  faqs?: Array<{ question: string; answer: string }>;
  keywords?: string[];
  forceIndex?: 'auto' | 'index' | 'noindex';
  updatedAt?: string;
}

interface RawVenueDoc {
  $id?: string;
  id?: string;
  venueName?: string;
  name?: string;
  city?: string;
  state?: string;
  landmark?: string;
  area?: string;
  venueType?: string;
  eventTypes?: string[] | string;
  amenities?: string[] | string;
  isVerified?: boolean;
  status?: string;
  perPlateVeg?: number | string;
  perPlateNonVeg?: number | string;
  price?: number | string;
}

interface SeoMatrixRow {
  url: string;
  cityName: string;
  citySlug: string;
  categoryName: string;
  categorySlug: string;
  listingCount: number;
  title: string;
  h1: string;
  metaDescription: string;
  primaryKeyword: string;
  relatedKeywords: string[];
  indexRule: 'index,follow' | 'noindex,follow';
  forceIndex: 'auto' | 'index' | 'noindex';
  wordCount: number;
  hasOverride: boolean;
  override?: SeoOverride;
  intro: string;
  faqs: Array<{ question: string; answer: string }>;
}

function getServerApiUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SERVER_URL || 'https://api.partydial.com/api';
  const clean = raw.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

function getClientPublicUrl(): string {
  const raw = process.env.NEXT_PUBLIC_CLIENT_URL || 'https://www.partydial.com';
  return raw.replace(/\/+$/, '');
}

export default function AdminSeoManagerPage() {
  const apiBase = useMemo(() => getServerApiUrl(), []);
  const clientSiteUrl = useMemo(() => getClientPublicUrl(), []);

  const [activeTab, setActiveTab] = useState<'pages' | 'cities' | 'report'>('pages');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [cities, setCities] = useState<SeoCityConfig[]>(SEO_CITIES_DATA);
  const [overrides, setOverrides] = useState<Record<string, SeoOverride>>({});
  const [minListingsForIndex, setMinListingsForIndex] = useState<number>(MIN_LISTINGS_FOR_INDEX);
  const [venues, setVenues] = useState<RawVenueDoc[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [indexFilter, setIndexFilter] = useState<'all' | 'index' | 'noindex' | 'overridden'>('all');
  const [bucketFilter, setBucketFilter] = useState<'all' | '5+' | '1-4' | '0'>('all');
  const [visibleLimit, setVisibleLimit] = useState(60);

  // Override Edit Modal
  const [editingRow, setEditingRow] = useState<SeoMatrixRow | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMeta, setEditMeta] = useState('');
  const [editFocusKeyword, setEditFocusKeyword] = useState('');
  const [editIntro, setEditIntro] = useState('');
  const [editKeywordsText, setEditKeywordsText] = useState('');
  const [editForceIndex, setEditForceIndex] = useState<'auto' | 'index' | 'noindex'>('auto');
  const [editFaqs, setEditFaqs] = useState<Array<{ question: string; answer: string }>>([]);

  // Add City Form
  const [cityNameInput, setCityNameInput] = useState('');
  const [cityHindiInput, setCityHindiInput] = useState('');
  const [cityStateInput, setCityStateInput] = useState(DEFAULT_STATE);
  const [cityDistrictInput, setCityDistrictInput] = useState('');
  const [cityLocalitiesInput, setCityLocalitiesInput] = useState('');
  const [cityNearbyInput, setCityNearbyInput] = useState('');
  const [cityIntroInput, setCityIntroInput] = useState('');

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [seoRes, venuesRes] = await Promise.allSettled([
        fetch(`${apiBase}/seo/bootstrap`, { cache: 'no-store' }),
        fetch(`${apiBase}/venues?verified=true`, { cache: 'no-store' }),
      ]);

      if (seoRes.status === 'fulfilled' && seoRes.value.ok) {
        const json = await seoRes.value.json();
        if (json?.status === 'success' && json.data) {
          if (Array.isArray(json.data.cities) && json.data.cities.length > 0) {
            setCities(json.data.cities);
          }
          if (json.data.overrides) {
            setOverrides(json.data.overrides);
          }
          if (Number.isFinite(Number(json.data.minListingsForIndex))) {
            setMinListingsForIndex(Number(json.data.minListingsForIndex));
          }
        }
      }

      if (venuesRes.status === 'fulfilled' && venuesRes.value.ok) {
        const json = await venuesRes.value.json();
        const docs = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.documents)
          ? json.documents
          : Array.isArray(json)
          ? json
          : [];
        setVenues(docs.filter((d: RawVenueDoc) => d && d.isVerified !== false));
      }
    } catch (err) {
      console.error('Failed to load SEO bootstrap:', err);
      showToast('error', 'Loaded local defaults (API unreachable).');
    } finally {
      setLoading(false);
    }
  }, [apiBase, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rows: SeoMatrixRow[] = useMemo(() => {
    const out: SeoMatrixRow[] = [];

    for (const city of cities) {
      const cityVenues = venues.filter((v) =>
        doesVenueMatchCity(
          {
            city: String(v.city || ''),
            state: String(v.state || ''),
            landmark: String(v.landmark || ''),
            address: String(v.area || ''),
          },
          city
        )
      );

      for (const cat of SEO_CATEGORIES) {
        const matchingVenues = cityVenues.filter((v) =>
          doesVenueMatchCategory(
            {
              venueType: String(v.venueType || ''),
              eventTypes: Array.isArray(v.eventTypes) ? v.eventTypes : [],
              description: '',
            },
            cat
          )
        );

        const count = matchingVenues.length;
        const prices = matchingVenues
          .map((v) => extractVenueStartingPrice(v as Record<string, unknown>))
          .filter((p) => p > 0);
        const minPrice = prices.length > 0 ? Math.min(...prices) : 800;
        const maxPrice = prices.length > 0 ? Math.max(...prices) : 2500;
        const avgPrice =
          prices.length > 0
            ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
            : 1400;

        const pathKey = `/venues/${city.slug}/${cat.slug}`;
        const override = overrides[pathKey] || overrides[`/${city.slug}/${cat.slug}`];
        const forceIndex = override?.forceIndex || 'auto';

        const autoIndex = count >= minListingsForIndex;
        const shouldIndex =
          forceIndex === 'index' ? true : forceIndex === 'noindex' ? false : autoIndex;

        const defaultTitle = buildCityCategoryTitle(cat.name, city.name);
        const defaultMeta = buildCityCategoryMetaDescription({
          count,
          categoryName: cat.name,
          cityName: city.name,
          minPrice,
        });
        const defaultIntro = buildCityCategoryIntro({
          city,
          category: cat,
          count,
          minPrice,
          maxPrice,
          topAreas: city.localities.slice(0, 3),
        });

        const defaultFaqs = cat.faqTemplates.map((tpl) => ({
          question: fillTemplate(tpl.question, {
            city: city.name,
            category: cat.name,
            singular: cat.singular,
            avgPrice,
            minPrice,
            topArea: city.localities[0] || city.name,
            count: count > 0 ? `${count}+` : 'verified',
          }),
          answer: fillTemplate(tpl.answer, {
            city: city.name,
            category: cat.name,
            singular: cat.singular,
            avgPrice,
            minPrice,
            topArea: city.localities[0] || city.name,
            count: count > 0 ? `${count}+` : 'verified',
          }),
        }));

        const title = override?.title?.trim() || defaultTitle;
        const metaDescription = override?.metaDescription?.trim() || defaultMeta;
        const intro = override?.intro?.trim() || defaultIntro;
        const faqs = override?.faqs?.length ? override.faqs : defaultFaqs;
        const primaryKeyword =
          override?.focusKeyword?.trim() || buildFocusKeyword(cat.name, city.name);
        const generatedKeywords = buildCategoryKeywordList(
          cat,
          city.name,
          city.localities,
          30
        );
        const relatedKeywords =
          override?.keywords?.length && override.keywords.length >= 30
            ? override.keywords
            : Array.from(new Set([...(override?.keywords || []), ...generatedKeywords]));

        // Estimate rendered word count across intro + tips + FAQs + price table + local blocks
        const simulatedText = [
          intro,
          cat.buyerTips.join(' '),
          faqs.map((f) => `${f.question} ${f.answer}`).join(' '),
          city.localities.join(' '),
          city.nearbyCities.join(' '),
          relatedKeywords.join(' '),
          'Budget Mid Range Premium per plate venue comparison free quotes zero brokerage',
        ].join(' ');
        const wordCount = simulatedText.trim().split(/\s+/).length;

        out.push({
          url: pathKey,
          cityName: city.name,
          citySlug: city.slug,
          categoryName: cat.name,
          categorySlug: cat.slug,
          listingCount: count,
          title,
          h1: `Best ${cat.name} in ${city.name}`,
          metaDescription,
          primaryKeyword,
          relatedKeywords,
          indexRule: shouldIndex ? 'index,follow' : 'noindex,follow',
          forceIndex,
          wordCount,
          hasOverride: Boolean(override),
          override,
          intro,
          faqs,
        });
      }
    }

    return out;
  }, [cities, venues, overrides, minListingsForIndex]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (cityFilter !== 'all' && row.citySlug !== cityFilter) return false;
      if (categoryFilter !== 'all' && row.categorySlug !== categoryFilter) return false;
      if (indexFilter === 'index' && row.indexRule !== 'index,follow') return false;
      if (indexFilter === 'noindex' && row.indexRule !== 'noindex,follow') return false;
      if (indexFilter === 'overridden' && !row.hasOverride) return false;
      if (bucketFilter === '5+' && row.listingCount < 5) return false;
      if (bucketFilter === '1-4' && (row.listingCount < 1 || row.listingCount > 4)) return false;
      if (bucketFilter === '0' && row.listingCount !== 0) return false;

      if (q) {
        const hay = `${row.url} ${row.cityName} ${row.categoryName} ${row.title} ${row.primaryKeyword}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, searchQuery, cityFilter, categoryFilter, indexFilter, bucketFilter]);

  const reportStats = useMemo(() => {
    const fivePlus = rows.filter((r) => r.listingCount >= 5).length;
    const oneToFour = rows.filter((r) => r.listingCount >= 1 && r.listingCount <= 4).length;
    const zeroLocal = rows.filter((r) => r.listingCount === 0).length;
    const indexableCount = rows.filter((r) => r.indexRule === 'index,follow').length;
    const noindexCount = rows.length - indexableCount;

    const titleMap = new Map<string, string[]>();
    const metaMap = new Map<string, string[]>();
    const over60Titles: SeoMatrixRow[] = [];
    const over155Metas: SeoMatrixRow[] = [];
    const under300Words: SeoMatrixRow[] = [];
    const under30Keywords: SeoMatrixRow[] = [];

    for (const r of rows) {
      titleMap.set(r.title, [...(titleMap.get(r.title) || []), r.url]);
      metaMap.set(r.metaDescription, [...(metaMap.get(r.metaDescription) || []), r.url]);
      if (r.title.length > 60) over60Titles.push(r);
      if (r.metaDescription.length > 155) over155Metas.push(r);
      if (r.wordCount < 300) under300Words.push(r);
      if (r.relatedKeywords.length < 30) under30Keywords.push(r);
    }

    const duplicateTitles = Array.from(titleMap.entries()).filter(([, urls]) => urls.length > 1);
    const duplicateMetas = Array.from(metaMap.entries()).filter(([, urls]) => urls.length > 1);

    return {
      total: rows.length,
      fivePlus,
      oneToFour,
      zeroLocal,
      indexableCount,
      noindexCount,
      duplicateTitles,
      duplicateMetas,
      over60Titles,
      over155Metas,
      under300Words,
      under30Keywords,
    };
  }, [rows]);

  const openEditModal = (row: SeoMatrixRow) => {
    setEditingRow(row);
    setEditTitle(row.title);
    setEditMeta(row.metaDescription);
    setEditFocusKeyword(row.primaryKeyword);
    setEditIntro(row.intro);
    setEditKeywordsText(row.relatedKeywords.join(', '));
    setEditForceIndex(row.forceIndex);
    setEditFaqs(row.faqs.map((f) => ({ ...f })));
  };

  const handleSaveOverride = async () => {
    if (!editingRow) return;
    setSaving(true);
    try {
      const parsedKeywords = editKeywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const res = await fetch(`${apiBase}/seo/overrides`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pathKey: editingRow.url,
          title: editTitle.trim(),
          metaDescription: editMeta.trim(),
          focusKeyword: editFocusKeyword.trim(),
          intro: editIntro.trim(),
          keywords: parsedKeywords,
          faqs: editFaqs.filter((f) => f.question.trim() && f.answer.trim()),
          forceIndex: editForceIndex,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'Failed to save override');
      }
      setOverrides(json.overrides || {});
      setEditingRow(null);
      showToast('success', `Saved SEO settings for ${editingRow.url}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed';
      showToast('error', message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetOverride = async (pathKey: string) => {
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/seo/overrides`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pathKey }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setOverrides(json.overrides || {});
        setEditingRow(null);
        showToast('success', `Reset ${pathKey} to automatic SEO template`);
      }
    } catch {
      showToast('error', 'Failed to reset override');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityNameInput.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/seo/cities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cityNameInput.trim(),
          slug: slugify(cityNameInput.trim()),
          hindiName: cityHindiInput.trim() || cityNameInput.trim(),
          state: cityStateInput.trim() || DEFAULT_STATE,
          district: cityDistrictInput.trim() || cityNameInput.trim(),
          localities: cityLocalitiesInput.split(',').map((s) => s.trim()).filter(Boolean),
          nearbyCities: cityNearbyInput.split(',').map((s) => s.trim()).filter(Boolean),
          intro: cityIntroInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'Failed to add city');
      }
      if (Array.isArray(json.cities)) setCities(json.cities);
      setCityNameInput('');
      setCityHindiInput('');
      setCityDistrictInput('');
      setCityLocalitiesInput('');
      setCityNearbyInput('');
      setCityIntroInput('');
      showToast('success', `Added ${json.data?.name || 'city'} (${SEO_CATEGORIES.length} SEO pages generated automatically).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save city');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateMinListings = async (val: number) => {
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/seo/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ minListingsForIndex: val }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setMinListingsForIndex(val);
        showToast('success', `Updated MIN_LISTINGS_FOR_INDEX to ${val}`);
      }
    } catch {
      showToast('error', 'Failed to update threshold');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'city',
      'category',
      'url',
      'meta_title',
      'h1',
      'meta_description',
      'focus_keyword',
      'keywords_count',
      'keywords_list',
      'index_rule',
      'listing_count',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const lines = [headers.join(',')];
    for (const r of filteredRows) {
      lines.push(
        [
          escapeCsv(r.cityName),
          escapeCsv(r.categoryName),
          escapeCsv(r.url),
          escapeCsv(r.title),
          escapeCsv(r.h1),
          escapeCsv(r.metaDescription),
          escapeCsv(r.primaryKeyword),
          escapeCsv(r.relatedKeywords.length),
          escapeCsv(r.relatedKeywords.join('; ')),
          escapeCsv(r.indexRule),
          escapeCsv(r.listingCount),
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `partydial-seo-pages-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 font-sans text-slate-700">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full mb-2">
            <Globe size={13} />
            <span>Programmatic Local SEO Engine</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
            SEO Pages, Keywords &amp; Health Monitor
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage {cities.length} cities × {SEO_CATEGORIES.length} categories ({rows.length} pages), custom metadata, auto-indexing rules, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh Data</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
          >
            <Download size={14} />
            <span>Export CSV ({filteredRows.length})</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-400">City × Category URLs</p>
          <p className="text-2xl font-semibold text-slate-800 mt-1">{reportStats.total}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{cities.length} cities × 15 categories</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-400">Indexable Pages</p>
          <p className="text-2xl font-semibold text-emerald-600 mt-1">{reportStats.indexableCount}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Included in XML sitemap</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-400">Strong Inventory (5+)</p>
          <p className="text-2xl font-semibold text-slate-800 mt-1">{reportStats.fivePlus}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Local listings ≥ 5</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-400">Growing (1–4 Venues)</p>
          <p className="text-2xl font-semibold text-amber-600 mt-1">{reportStats.oneToFour}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">With nearby backfill</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-400">Duplicate Titles / Meta</p>
          <p className="text-2xl font-semibold text-slate-800 mt-1">
            {reportStats.duplicateTitles.length + reportStats.duplicateMetas.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Target: 0 duplicates</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'pages', label: 'City × Category Matrix (360+)', icon: FileSpreadsheet },
          { id: 'cities', label: 'Cities & Indexing Rules', icon: MapPin },
          { id: 'report', label: 'SEO Health Report', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'pages' | 'cities' | 'report')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors ${
                active
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PAGES & KEYWORDS */}
      {activeTab === 'pages' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-50/50">
            <div className="md:col-span-4 relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search URL, keyword, city, title..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All Cities ({cities.length})</option>
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All Categories (15)</option>
                {SEO_CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={bucketFilter}
                onChange={(e) => setBucketFilter(e.target.value as 'all' | '5+' | '1-4' | '0')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All Venues</option>
                <option value="5+">5+ Listings</option>
                <option value="1-4">1–4 Listings</option>
                <option value="0">0 Local</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={indexFilter}
                onChange={(e) =>
                  setIndexFilter(e.target.value as 'all' | 'index' | 'noindex' | 'overridden')
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All Status</option>
                <option value="index">Indexable</option>
                <option value="noindex">Noindex</option>
                <option value="overridden">Custom Edited</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">URL &amp; City / Category</th>
                  <th className="py-3 px-4">Title &amp; Meta Description</th>
                  <th className="py-3 px-4">Primary &amp; Related Keywords</th>
                  <th className="py-3 px-4 text-center">Venues</th>
                  <th className="py-3 px-4">Index Rule</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRows.slice(0, visibleLimit).map((row) => (
                  <tr key={row.url} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 align-top max-w-[220px]">
                      <div className="font-medium text-slate-800">{row.cityName}</div>
                      <div className="text-slate-500">{row.categoryName}</div>
                      <a
                        href={`${clientSiteUrl}${row.url}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-purple-600 hover:underline mt-1"
                      >
                        <span>{row.url}</span>
                        <ExternalLink size={10} />
                      </a>
                    </td>
                    <td className="py-3 px-4 align-top max-w-[300px]">
                      <div className="font-medium text-slate-800 line-clamp-2">{row.title}</div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {row.metaDescription}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                        <span>Title: {row.title.length}/60</span>
                        <span>Meta: {row.metaDescription.length}/155</span>
                        {row.hasOverride && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-medium">
                            Edited
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top max-w-[260px]">
                      <div className="text-slate-800 font-medium">{row.primaryKeyword}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            row.relatedKeywords.length >= 30
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {row.relatedKeywords.length} keywords
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {row.relatedKeywords.slice(0, 4).join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          row.listingCount >= 5
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.listingCount >= 1
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.listingCount}
                      </span>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          row.indexRule === 'index,follow'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {row.indexRule}
                      </span>
                      {row.forceIndex !== 'auto' && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          Forced: {row.forceIndex}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 align-top text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-purple-300 hover:bg-purple-50 text-slate-700 text-xs transition-colors"
                      >
                        <Edit3 size={12} />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredRows.length > visibleLimit && (
            <div className="p-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 100)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                Show More ({filteredRows.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CITIES & INDEXING RULES */}
      {activeTab === 'cities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            {/* Indexing Rule Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2">
                <Settings2 size={16} className="text-purple-600" />
                <span>Automatic Indexing Rule</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-4">
                Set minimum local listings required for automatic indexing. Use <strong>0</strong> for Justdial-style full city/category indexing (empty cities show nearby city venues + full buyer guide).
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { val: 0, label: '0 (Auto-Index All — Justdial Mode)' },
                  { val: 1, label: '1+ Local Venues' },
                  { val: 5, label: '5+ Local Venues' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdateMinListings(opt.val)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      minListingsForIndex === opt.val
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Add Future City Card */}
            <form
              onSubmit={handleAddCity}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Plus size={16} className="text-purple-600" />
                <span>Add New City or Location</span>
              </div>
              <p className="text-xs text-slate-500">
                Adding a city automatically unlocks its City Hub page, 15 category SEO landing pages, and sitemap URLs.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    City Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={cityNameInput}
                    onChange={(e) => setCityNameInput(e.target.value)}
                    placeholder="e.g. Bhimtal"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hindi Name
                  </label>
                  <input
                    type="text"
                    value={cityHindiInput}
                    onChange={(e) => setCityHindiInput(e.target.value)}
                    placeholder="e.g. भीमताल"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={cityStateInput}
                    onChange={(e) => setCityStateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    District
                  </label>
                  <input
                    type="text"
                    value={cityDistrictInput}
                    onChange={(e) => setCityDistrictInput(e.target.value)}
                    placeholder="e.g. Nainital"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Localities / Areas (comma separated)
                </label>
                <input
                  type="text"
                  value={cityLocalitiesInput}
                  onChange={(e) => setCityLocalitiesInput(e.target.value)}
                  placeholder="Tallital, Mallital, Naukuchiatal Road, Sattal"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Nearby Cities (comma separated)
                </label>
                <input
                  type="text"
                  value={cityNearbyInput}
                  onChange={(e) => setCityNearbyInput(e.target.value)}
                  placeholder="Nainital, Haldwani, Ramnagar"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Local City Intro (optional)
                </label>
                <textarea
                  rows={2}
                  value={cityIntroInput}
                  onChange={(e) => setCityIntroInput(e.target.value)}
                  placeholder="Scenic lakefront resorts and event spaces..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
              >
                {saving ? 'Saving...' : 'Save City & Generate 15 Category Pages'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-800 mb-3">
              Active Cities ({cities.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[620px] overflow-y-auto pr-1">
              {cities.map((c) => (
                <div
                  key={c.slug}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium text-slate-800 text-sm">
                      {c.name}{' '}
                      <span className="text-xs font-normal text-slate-400">({c.hindiName})</span>
                    </div>
                    <a
                      href={`${clientSiteUrl}/venues/${c.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-purple-600 hover:underline inline-flex items-center gap-1"
                    >
                      <span>/venues/{c.slug}</span>
                      <ExternalLink size={10} />
                    </a>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Areas: {c.localities.slice(0, 5).join(', ')}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Nearby: {c.nearbyCities.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SEO HEALTH REPORT */}
      {activeTab === 'report' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">Inventory &amp; Index Coverage</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Pages with 5+ local venues</span>
                <span className="font-medium text-emerald-700">{reportStats.fivePlus}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Pages with 1–4 local venues (Nearby Backfill Active)</span>
                <span className="font-medium text-amber-700">{reportStats.oneToFour}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Pages with 0 local venues (Nearby Backfill Active)</span>
                <span className="font-medium text-slate-700">{reportStats.zeroLocal}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Indexable Pages (in XML Sitemaps)</span>
                <span className="font-medium text-emerald-700">{reportStats.indexableCount}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-600">Noindex Overridden Pages</span>
                <span className="font-medium text-rose-700">{reportStats.noindexCount}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">On-Page Quality Audit</h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Duplicate Titles</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    reportStats.duplicateTitles.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {reportStats.duplicateTitles.length === 0 ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <ShieldAlert size={14} />
                  )}
                  {reportStats.duplicateTitles.length}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Duplicate Meta Descriptions</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    reportStats.duplicateMetas.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {reportStats.duplicateMetas.length === 0 ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <ShieldAlert size={14} />
                  )}
                  {reportStats.duplicateMetas.length}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Titles exceeding 60 chars</span>
                <span className="font-medium text-slate-800">{reportStats.over60Titles.length}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Meta descriptions exceeding 155 chars</span>
                <span className="font-medium text-slate-800">{reportStats.over155Metas.length}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Pages under 300 words</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    reportStats.under300Words.length === 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {reportStats.under300Words.length}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-600">Pages under 30 keywords</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    reportStats.under30Keywords.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {reportStats.under30Keywords.length === 0 ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <ShieldAlert size={14} />
                  )}
                  {reportStats.under30Keywords.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT OVERRIDE MODAL */}
      {editingRow && (
        <div className="fixed inset-0 z-[100] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-800">
                  Edit SEO Override: {editingRow.url}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingRow.cityName} • {editingRow.categoryName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-medium text-slate-700">SEO Title (max 60 chars)</label>
                  <span className="text-slate-400">{editTitle.length}/60</span>
                </div>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-medium text-slate-700">
                    Meta Description (max 155 chars)
                  </label>
                  <span className="text-slate-400">{editMeta.length}/155</span>
                </div>
                <textarea
                  rows={2}
                  value={editMeta}
                  onChange={(e) => setEditMeta(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-medium text-slate-700">Focus Keyword</label>
                  <span className="text-slate-400">Primary target term</span>
                </div>
                <input
                  type="text"
                  value={editFocusKeyword}
                  onChange={(e) => setEditFocusKeyword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Indexing Directive
                </label>
                <select
                  value={editForceIndex}
                  onChange={(e) =>
                    setEditForceIndex(e.target.value as 'auto' | 'index' | 'noindex')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="auto">Automatic (Follow Global Rule)</option>
                  <option value="index">Force Index (index,follow)</option>
                  <option value="noindex">Force Noindex (noindex,follow &amp; Exclude from Sitemap)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Local Intro Paragraph
                </label>
                <textarea
                  rows={4}
                  value={editIntro}
                  onChange={(e) => setEditIntro(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-medium text-slate-700">
                    Keywords List (comma separated, min 30)
                  </label>
                  <span
                    className={`font-medium ${
                      editKeywordsText.split(',').map((k) => k.trim()).filter(Boolean).length >= 30
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {editKeywordsText.split(',').map((k) => k.trim()).filter(Boolean).length}/30 min
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={editKeywordsText}
                  onChange={(e) => setEditKeywordsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-medium text-slate-700">FAQs ({editFaqs.length})</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditFaqs((prev) => [...prev, { question: '', answer: '' }])
                    }
                    className="text-purple-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus size={12} /> Add FAQ
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {editFaqs.map((faq, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) =>
                            setEditFaqs((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, question: e.target.value } : item
                              )
                            )
                          }
                          placeholder="FAQ Question"
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditFaqs((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          setEditFaqs((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, answer: e.target.value } : item
                            )
                          )
                        }
                        placeholder="FAQ Answer"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {editingRow.hasOverride ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleResetOverride(editingRow.url)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs"
                >
                  <RotateCcw size={13} />
                  <span>Reset to Default</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingRow(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveOverride}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium"
                >
                  {saving ? 'Saving...' : 'Save SEO Override'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
