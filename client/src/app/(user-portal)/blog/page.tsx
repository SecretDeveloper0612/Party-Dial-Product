import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BookOpen, Calendar, Clock, MapPin } from 'lucide-react';
import { getSiteUrl } from '@/config/seo-data';
import { getPublishedBlogsServer } from '@/shared/lib/server-seo';
import { buildBreadcrumbSchema } from '@/shared/utils/schema-builders';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';
import { STOCK_PHOTOS } from '@/data/stockPhotos';

export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: clampSeoText('Wedding, Birthday & Event Planning Blog | PartyDial', 60),
  description: clampSeoText(
    'Read PartyDial guides on wedding venues, banquet halls, birthday party places, catering rates & event planning across Uttarakhand.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('partydial event planning blog uttarakhand', [
    'wedding venue guide Uttarakhand',
    'banquet hall booking tips Dehradun',
    'birthday party planning Haldwani',
    'wedding cost guide Uttarakhand',
    'corporate event venues Nainital',
  ]),
  alternates: { canonical: `${siteUrl}/blog` },
  openGraph: {
    title: 'Event & Venue Planning Blog | PartyDial',
    description:
      'City guides, venue price breakdowns, and event planning checklists for weddings, birthdays, and corporate events in Uttarakhand.',
    url: `${siteUrl}/blog`,
    siteName: 'PartyDial',
    type: 'website',
  },
};

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const activeCat = String(Array.isArray(sp.category) ? sp.category[0] : sp.category || '').trim();
  const posts = await getPublishedBlogsServer();

  const categories = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)));
  const visiblePosts = activeCat
    ? posts.filter((p) => p.category.toLowerCase() === activeCat.toLowerCase())
    : posts;

  const breadcrumbLd = buildBreadcrumbSchema([
    { name: 'Home', url: '/' },
    { name: 'Blog', url: '/blog' },
  ]);

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'PartyDial Event & Venue Planning Blog',
    url: `${siteUrl}/blog`,
    blogPost: posts.slice(0, 20).map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${siteUrl}/blog/${p.slug}`,
      datePublished: p.publishedAt || p.createdAt,
      dateModified: p.updatedAt || p.publishedAt || p.createdAt,
      author: {
        '@type': 'Person',
        name: p.author || 'PartyDial Editorial',
      },
    })),
  };

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />

      {/* Header */}
      <section className="pt-12 pb-10 px-4 sm:px-6 bg-slate-50/70 border-b border-slate-100">
        <div className="max-w-6xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-xs font-semibold text-[#e11d48] mb-3">
            <BookOpen size={13} aria-hidden="true" />
            <span>Venue &amp; Celebration Guides</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            PartyDial <span className="pd-gradient-text">Blog &amp; Guides</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            Local venue guides, per-plate cost breakdowns, and checklists for planning weddings, birthdays, and corporate events across Uttarakhand.
          </p>

          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-6">
              <Link
                href="/blog"
                prefetch={false}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  !activeCat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#e11d48]'
                }`}
              >
                All Guides ({posts.length})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/blog?category=${encodeURIComponent(cat)}`}
                  prefetch={false}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    activeCat.toLowerCase() === cat.toLowerCase()
                      ? 'bg-[#e11d48] text-white border-[#e11d48]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#e11d48]'
                  }`}
                >
                  {cat}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Posts Grid */}
      <section className="py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          {visiblePosts.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-3xl bg-slate-50 border border-dashed border-slate-200 max-w-2xl mx-auto space-y-4">
              <BookOpen size={30} className="mx-auto text-slate-300" />
              <h2 className="text-lg font-semibold text-slate-900">No Articles Published Yet</h2>
              <p className="text-sm text-slate-500">
                Our editorial guides for Uttarakhand wedding halls, birthday venues, and event planning are coming soon.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/venues"
                  prefetch={false}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  Browse Verified Venues
                </Link>
                <Link
                  href="/event-inquiry"
                  prefetch={false}
                  className="px-5 py-2.5 rounded-xl bg-[#e11d48] text-white text-xs font-semibold"
                >
                  Get Free Quotes
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {visiblePosts.map((post) => {
                const dateDisplay = new Date(
                  post.publishedAt || post.updatedAt || post.createdAt
                ).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const imgSrc = post.coverImage || STOCK_PHOTOS.royalBallroom;

                return (
                  <article
                    key={post.id}
                    className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
                  >
                    <Link href={`/blog/${post.slug}`} prefetch={false} className="block relative h-48 overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 mb-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-[#e11d48]">
                          {post.category}
                        </span>
                        {post.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} className="text-slate-400" />
                            {post.city}
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-bold text-slate-900 leading-snug mb-2 group-hover:text-[#e11d48] transition-colors line-clamp-2">
                        <Link href={`/blog/${post.slug}`} prefetch={false}>
                          {post.title}
                        </Link>
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                        {post.excerpt}
                      </p>

                      <div className="mt-auto pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} /> {dateDisplay}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {post.readTimeMinutes} min
                          </span>
                        </div>
                        <Link
                          href={`/blog/${post.slug}`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-semibold text-[#e11d48]"
                        >
                          Read <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
