import Link from 'next/link';
import type { Metadata } from 'next';
import {
  Building2,
  Compass,
  FileText,
  HelpCircle,
  MapPin,
  Ticket,
  Landmark,
  ArrowUpRight,
  Layers,
  PartyPopper,
} from 'lucide-react';
import { DEFAULT_STATE_SLUG, SEO_CATEGORIES, getSiteUrl } from '@/config/seo-data';
import { MOCK_PARTIES, isBookingClosed } from '@/data/parties';
import {
  getActivePartiesServer,
  getPublishedBlogsServer,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
  sortVenuesByRelevance,
} from '@/shared/lib/server-seo';
import { buildUttarakhandPageKeywords, clampSeoText } from '@/shared/utils/seo-utils';

export const revalidate = 300;

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: clampSeoText('Site Map - All Venues, Cities & Categories | PartyDial', 60),
  description: clampSeoText(
    'Complete auto-updated site map of PartyDial: browse all Uttarakhand cities, 15 event categories, 360+ city-category guides, verified venues, and live parties.',
    155
  ),
  keywords: buildUttarakhandPageKeywords('partydial sitemap all pages', [
    'PartyDial site map',
    'all venue pages Uttarakhand',
    'city category directory PartyDial',
    'XML sitemap PartyDial',
    'Uttarakhand party venues index',
    'all event categories PartyDial',
  ]),
  alternates: { canonical: `${siteUrl}/sitemap` },
};

interface SitemapGroup {
  title: string;
  icon: typeof Building2;
  accent: string;
  links: { label: string; href: string; badge?: string }[];
}

const STATIC_GROUPS: SitemapGroup[] = [
  {
    title: 'Discover Venues',
    icon: Building2,
    accent: 'text-rose-600 bg-rose-50 border-rose-100',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Browse All Venues', href: '/venues' },
      { label: 'All Uttarakhand Venues', href: `/venues/${DEFAULT_STATE_SLUG}` },
      { label: 'Explore All Categories', href: '/categories' },
      { label: 'Get Free Venue Quotes', href: '/event-inquiry' },
      { label: 'List Your Venue Free', href: '/free-listing' },
      { label: 'Event Planning Blog', href: '/blog' },
    ],
  },
  {
    title: 'Parties & Hosting',
    icon: Ticket,
    accent: 'text-purple-600 bg-purple-50 border-purple-100',
    links: [
      { label: 'Browse Live Parties', href: '/parties', badge: 'Live' },
      { label: 'Host a Party', href: '/host-party' },
      { label: 'My QR Tickets', href: '/my-tickets' },
    ],
  },
  {
    title: 'All 15 Venue & Service Categories',
    icon: Landmark,
    accent: 'text-amber-600 bg-amber-50 border-amber-100',
    links: SEO_CATEGORIES.map((cat) => ({
      label: cat.name,
      href: `/venues/${DEFAULT_STATE_SLUG}/${cat.slug}`,
    })),
  },
  {
    title: 'Company & Support',
    icon: HelpCircle,
    accent: 'text-blue-600 bg-blue-50 border-blue-100',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Contact Us', href: '/contact' },
      { label: 'Help Center & FAQs', href: '/help-center' },
      { label: 'Login', href: '/login' },
      { label: 'Create Account', href: '/signup' },
      { label: 'My Profile', href: '/profile' },
    ],
  },
  {
    title: 'Legal & XML Sitemaps',
    icon: FileText,
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    links: [
      { label: 'Account & Venue Terms', href: '/terms' },
      { label: 'Party Booking Terms (Guests)', href: '/terms/party-booking' },
      { label: 'Host Terms & Conditions', href: '/terms/host' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Refund Policy', href: '/refund-policy' },
      { label: 'XML Sitemap Index', href: '/sitemap.xml' },
      { label: 'Cities XML Sitemap', href: '/sitemap-cities.xml' },
      { label: 'Categories XML Sitemap', href: '/sitemap-categories.xml' },
      { label: 'Venues XML Sitemap', href: '/sitemap-venues.xml' },
      { label: 'Parties XML Sitemap', href: '/sitemap-parties.xml' },
      { label: 'Blogs XML Sitemap', href: '/sitemap-blogs.xml' },
      { label: 'Robots.txt', href: '/robots.txt' },
    ],
  },
];

export default async function SitemapPage() {
  const [venues, remoteParties, blogPosts] = await Promise.all([
    getVerifiedVenuesServer(),
    getActivePartiesServer(),
    getPublishedBlogsServer(),
  ]);
  const bootstrap = await getSeoBootstrapServer(venues);
  const cities = bootstrap.cities;

  const sortedVenues = sortVenuesByRelevance(venues).filter((v) => v.verified);
  const seenVenues = new Set<string>();
  const uniqueVenues = sortedVenues.filter((v) => {
    if (!v.canonicalPath || seenVenues.has(v.canonicalPath)) return false;
    seenVenues.add(v.canonicalPath);
    return true;
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const mergedParties = [
    ...(Array.isArray(remoteParties) ? remoteParties : []),
    ...MOCK_PARTIES,
  ];
  const seenParties = new Set<string>();
  const liveParties = mergedParties.filter((p) => {
    if (!p) return false;
    const slug = String(p.slug || p.id || '').trim();
    if (!slug || seenParties.has(slug)) return false;
    seenParties.add(slug);
    if (p.bookingStatus === 'closed') return false;
    if (p.dateISO && p.dateISO < todayStr) return false;
    if (isBookingClosed(p)) return false;
    return true;
  });

  const totalCityCategoryRoutes = cities.length * SEO_CATEGORIES.length;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <section className="pt-12 pb-8 px-4 sm:px-6 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
        <div className="max-w-6xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-100 text-xs font-semibold text-[#e11d48] mb-3">
            <Compass size={13} aria-hidden="true" />
            <span>Auto-Updated Navigation Directory</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold text-[#202124] tracking-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            PartyDial <span className="pd-gradient-text">Site Map</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Every active route across PartyDial — automatically synced with new cities ({cities.length}), categories ({SEO_CATEGORIES.length}), city × category guides ({totalCityCategoryRoutes}), verified venues ({uniqueVenues.length}), and live parties ({liveParties.length}).
          </p>
        </div>
      </section>

      {/* Main Route Directory */}
      <section className="py-10 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {STATIC_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${group.accent}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </div>
                    <h2
                      className="text-base font-bold text-slate-900"
                      style={{ fontFamily: 'Poppins, sans-serif' }}
                    >
                      {group.title}
                    </h2>
                  </div>
                  <ul className="space-y-2">
                    {group.links.map((item) => (
                      <li key={item.href + item.label}>
                        <Link
                          href={item.href}
                          prefetch={false}
                          className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#e11d48] transition-colors"
                        >
                          <span>{item.label}</span>
                          {item.badge && (
                            <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-[#e11d48] text-[10px] font-bold">
                              {item.badge}
                            </span>
                          )}
                          <ArrowUpRight
                            size={13}
                            className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* City Hubs */}
          <div className="rounded-2xl border border-slate-200/80 bg-[#F8F5F0]/60 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <MapPin size={18} className="text-[#e11d48]" aria-hidden="true" />
              <h2
                className="text-lg sm:text-xl font-bold text-slate-900"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                All City Hubs ({cities.length})
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mb-6">
              City-level guides automatically updated whenever new cities or verified venue locations are added.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-2.5">
              {cities.map((city) => (
                <Link
                  key={city.slug}
                  href={`/venues/${city.slug}`}
                  prefetch={false}
                  className="text-sm font-medium text-slate-700 hover:text-[#e11d48] transition-colors"
                >
                  {city.name} Venues
                </Link>
              ))}
            </div>
          </div>

          {/* Complete City x Category Matrix (360+ routes) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2.5 mb-2">
              <Layers size={18} className="text-[#e11d48]" aria-hidden="true" />
              <h2
                className="text-lg sm:text-xl font-bold text-slate-900"
                style={{ fontFamily: 'Poppins, sans-serif' }}
              >
                All City × Category Pages ({totalCityCategoryRoutes})
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mb-6">
              Direct links to every city and category combination across {cities.length} cities and {SEO_CATEGORIES.length} categories.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cities.map((city) => (
                <div
                  key={city.slug}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-4"
                >
                  <h3 className="text-sm font-bold text-slate-900 mb-2.5">
                    <Link href={`/venues/${city.slug}`} className="hover:text-[#e11d48] transition-colors">
                      {city.name} ({city.hindiName})
                    </Link>
                  </h3>
                  <ul className="grid grid-cols-1 gap-1.5">
                    <li>
                      <Link
                        href={`/venues/best-hotel-for-wedding-in-${city.slug}`}
                        prefetch={false}
                        className="text-xs font-medium text-slate-600 hover:text-[#e11d48] transition-colors"
                      >
                        Best Hotel for Wedding in {city.name}
                      </Link>
                    </li>
                    {SEO_CATEGORIES.map((cat) => (
                      <li key={`${city.slug}-${cat.slug}`}>
                        <Link
                          href={`/venues/${city.slug}/${cat.slug}`}
                          prefetch={false}
                          className="text-xs font-medium text-slate-600 hover:text-[#e11d48] transition-colors"
                        >
                          {cat.name} in {city.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* All Verified Venues (Dynamic) */}
          {uniqueVenues.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2.5 mb-2">
                <Building2 size={18} className="text-[#e11d48]" aria-hidden="true" />
                <h2
                  className="text-lg sm:text-xl font-bold text-slate-900"
                  style={{ fontFamily: 'Poppins, sans-serif' }}
                >
                  Verified Venues Directory ({uniqueVenues.length})
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mb-6">
                Auto-updated list of verified banquet halls, wedding venues, resorts, and party spaces on PartyDial.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
                {uniqueVenues.map((venue) => (
                  <Link
                    key={venue.id}
                    href={venue.canonicalPath}
                    prefetch={false}
                    className="text-xs sm:text-sm font-medium text-slate-700 hover:text-[#e11d48] transition-colors truncate py-1"
                  >
                    {venue.name} — {venue.city}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Live Parties (Dynamic) */}
          {liveParties.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2.5 mb-2">
                <PartyPopper size={18} className="text-purple-600" aria-hidden="true" />
                <h2
                  className="text-lg sm:text-xl font-bold text-slate-900"
                  style={{ fontFamily: 'Poppins, sans-serif' }}
                >
                  Live &amp; Upcoming Parties ({liveParties.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 mt-4">
                {liveParties.map((party) => {
                  const slug = party.slug || party.id;
                  return (
                    <Link
                      key={slug}
                      href={`/parties/${slug}`}
                      className="text-xs sm:text-sm font-medium text-slate-700 hover:text-purple-600 transition-colors truncate py-1"
                    >
                      {party.title} — {party.city}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Published SEO Blog Articles (Dynamic) */}
          {blogPosts.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2.5 mb-2">
                <FileText size={18} className="text-[#e11d48]" aria-hidden="true" />
                <h2
                  className="text-lg sm:text-xl font-bold text-slate-900"
                  style={{ fontFamily: 'Poppins, sans-serif' }}
                >
                  SEO Guides &amp; Blog Articles ({blogPosts.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 mt-4">
                {blogPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    prefetch={false}
                    className="text-xs sm:text-sm font-medium text-slate-700 hover:text-[#e11d48] transition-colors truncate py-1"
                  >
                    {post.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
