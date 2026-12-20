import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  HelpCircle,
  MapPin,
  User,
} from 'lucide-react';
import { getSiteUrl } from '@/config/seo-data';
import { getBlogBySlugServer, getPublishedBlogsServer } from '@/shared/lib/server-seo';
import { buildBreadcrumbSchema, buildFaqSchema } from '@/shared/utils/schema-builders';
import { clampSeoText, slugify } from '@/shared/utils/seo-utils';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

function renderInlineText(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={`b-${idx++}`} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const m = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const href = m[2].trim();
        const isSafe = href.startsWith('/') || href.startsWith('https://') || href.startsWith('http://');
        if (isSafe) {
          tokens.push(
            <Link
              key={`l-${idx++}`}
              href={href}
              prefetch={false}
              className="text-[#e11d48] font-medium underline underline-offset-2 hover:text-[#be123c]"
            >
              {m[1]}
            </Link>
          );
        } else {
          tokens.push(m[1]);
        }
      } else {
        tokens.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function renderMarkdownBlocks(content: string): React.ReactNode[] {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${key++}`} className="list-disc pl-6 space-y-2 text-slate-700 leading-relaxed">
        {listItems.map((item, i) => (
          <li key={i}>{renderInlineText(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      blocks.push(
        <h3
          key={`h3-${key++}`}
          className="text-lg sm:text-xl font-semibold text-slate-900 pt-4"
          style={{ fontFamily: 'Poppins, sans-serif' }}
        >
          {renderInlineText(line.slice(4))}
        </h3>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      blocks.push(
        <h2
          key={`h2-${key++}`}
          className="text-xl sm:text-2xl font-bold text-slate-900 pt-5"
          style={{ fontFamily: 'Poppins, sans-serif' }}
        >
          {renderInlineText(line.slice(3))}
        </h2>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      flushList();
      blocks.push(
        <h2
          key={`h2s-${key++}`}
          className="text-2xl font-bold text-slate-900 pt-5"
          style={{ fontFamily: 'Poppins, sans-serif' }}
        >
          {renderInlineText(line.slice(2))}
        </h2>
      );
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2).trim());
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${key++}`} className="text-slate-700 leading-relaxed text-[15px] sm:text-base">
        {renderInlineText(line)}
      </p>
    );
  }

  flushList();
  return blocks;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogBySlugServer(slug);
  const siteUrl = getSiteUrl();

  if (!post) {
    return {
      title: 'Article Not Found | PartyDial Blog',
      robots: { index: false, follow: true },
    };
  }

  const title = clampSeoText(post.metaTitle || post.title, 60);
  const description = clampSeoText(post.metaDescription || post.excerpt, 155);
  const canonicalUrl = `${siteUrl}/blog/${post.slug}`;
  const keywords = Array.from(
    new Set([post.focusKeyword, ...(post.keywords || [])].filter(Boolean))
  );

  return {
    title,
    description,
    keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'PartyDial',
      type: 'article',
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt || post.publishedAt || post.createdAt,
      images: post.coverImage ? [{ url: post.coverImage, alt: post.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const [post, allPosts] = await Promise.all([
    getBlogBySlugServer(slug),
    getPublishedBlogsServer(),
  ]);

  if (!post) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/blog/${post.slug}`;
  const imgSrc = post.coverImage || STOCK_PHOTOS.royalBallroom;
  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Blog', url: '/blog' },
    { name: post.title, url: `/blog/${post.slug}` },
  ]);

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: [imgSrc],
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt || post.publishedAt || post.createdAt,
    author: {
      '@type': 'Person',
      name: post.author || 'PartyDial Editorial',
    },
    publisher: {
      '@type': 'Organization',
      name: 'PartyDial',
      url: siteUrl,
    },
    ...(post.keywords?.length ? { keywords: post.keywords.join(', ') } : {}),
  };

  const faqLd =
    Array.isArray(post.faqs) && post.faqs.length > 0 ? buildFaqSchema(post.faqs) : null;

  const dateDisplay = new Date(
    post.publishedAt || post.updatedAt || post.createdAt
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const targetCitySlug = slugify(post.city || 'uttarakhand') || 'uttarakhand';

  return (
    <main className="min-h-screen bg-white pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}

      {/* Breadcrumb */}
      <div className="bg-slate-50/70 border-b border-slate-100">
        <nav
          aria-label="Breadcrumb"
          className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
        >
          <Link href="/" prefetch={false} className="hover:text-[#e11d48]">
            Home
          </Link>
          <ChevronRight size={12} />
          <Link href="/blog" prefetch={false} className="hover:text-[#e11d48]">
            Blog
          </Link>
          <ChevronRight size={12} />
          <span className="text-slate-800 font-medium truncate max-w-[260px]">
            {post.title}
          </span>
        </nav>
      </div>

      {/* Article */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-8">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1 rounded-full bg-rose-50 text-[#e11d48] font-semibold">
              {post.category}
            </span>
            {post.city && (
              <Link
                href={`/venues/${targetCitySlug}`}
                prefetch={false}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium"
              >
                <MapPin size={12} /> {post.city} Venues
              </Link>
            )}
          </div>

          <h1
            className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              {post.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5">
              <User size={13} /> {post.author || 'PartyDial Editorial'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={13} /> {dateDisplay}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} /> {post.readTimeMinutes || 2} min read
            </span>
          </div>
        </header>

        {/* Cover Image */}
        <div className="rounded-3xl overflow-hidden border border-slate-200/80 max-h-[420px] bg-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgSrc}
            alt={post.title}
            className="w-full h-full max-h-[420px] object-cover"
          />
        </div>

        {/* Body Content */}
        <div className="space-y-4">{renderMarkdownBlocks(post.content)}</div>

        {/* Internal SEO CTA Banner */}
        <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
              PartyDial Concierge • Zero Brokerage
            </p>
            <h2 className="text-xl font-bold tracking-tight">
              Planning an event in {post.city || 'Uttarakhand'}?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Compare verified venues, photos, menus &amp; availability for your exact event date.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={post.ctaHref || `/venues/${targetCitySlug}`}
              prefetch={false}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-slate-950 text-xs font-bold hover:bg-rose-50 transition-colors"
            >
              <span>{post.ctaLabel || 'Explore Venues'}</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              href={`/event-inquiry?city=${encodeURIComponent(post.city || 'Uttarakhand')}`}
              prefetch={false}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-bold transition-colors"
            >
              <span>Get Free Quotes</span>
            </Link>
          </div>
        </div>

        {/* FAQs */}
        {Array.isArray(post.faqs) && post.faqs.length > 0 && (
          <section className="pt-4 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle size={19} className="text-[#e11d48]" />
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {post.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                    {faq.question}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Keywords / Related Tags */}
        {Array.isArray(post.keywords) && post.keywords.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Topics Covered
            </p>
            <div className="flex flex-wrap gap-2">
              {post.keywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">More Guides</h2>
              <Link
                href="/blog"
                prefetch={false}
                className="text-xs font-semibold text-[#e11d48] inline-flex items-center gap-1"
              >
                All Articles <ArrowRight size={13} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedPosts.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/blog/${rp.slug}`}
                  prefetch={false}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-[#e11d48]/40 transition-colors space-y-1.5"
                >
                  <span className="text-[11px] font-medium text-[#e11d48]">{rp.category}</span>
                  <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">
                    {rp.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{rp.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="pt-4">
          <Link
            href="/blog"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#e11d48]"
          >
            <ArrowLeft size={14} /> Back to all guides
          </Link>
        </div>
      </article>
    </main>
  );
}
