import { DEFAULT_STATE_SLUG, SEO_CATEGORIES, getSiteUrl } from '@/config/seo-data';
import {
  buildCityCategoryPayload,
  getSeoBootstrapServer,
  getVerifiedVenuesServer,
} from '@/shared/lib/server-seo';

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const NATURAL_AGGREGATOR_TEMPLATES = [
  'best-hotel-for-wedding-in-{city}',
  'best-banquet-halls-in-{city}',
  'best-wedding-venues-in-{city}',
  'best-birthday-party-venues-in-{city}',
  'best-resorts-in-{city}',
];

export async function GET() {
  const siteUrl = getSiteUrl();
  const nowIso = new Date().toISOString();
  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);

  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [];

  // State category filter pages (/venues/uttarakhand/{category})
  for (const cat of SEO_CATEGORIES) {
    const statePath = `/venues/${DEFAULT_STATE_SLUG}/${cat.slug}`;
    const override =
      bootstrap.overrides[statePath] || bootstrap.overrides[`/${DEFAULT_STATE_SLUG}/${cat.slug}`];
    if (override?.forceIndex === 'noindex') continue;
    entries.push({
      loc: `${siteUrl}${statePath}`,
      lastmod: override?.updatedAt || nowIso,
      changefreq: 'daily',
      priority: '0.9',
    });
  }

  // City x Category programmatic filter pages (/venues/{city}/{category})
  for (const city of bootstrap.cities) {
    for (const cat of SEO_CATEGORIES) {
      const payload = buildCityCategoryPayload(city, cat, venues, bootstrap);
      if (!payload.shouldIndex) continue;
      entries.push({
        loc: `${siteUrl}${payload.canonicalPath}`,
        lastmod: payload.override?.updatedAt || nowIso,
        changefreq: 'daily',
        priority: payload.localVenues.length >= 5 ? '0.9' : '0.8',
      });
    }

    // Natural long-tail aggregator filter routes under /venues/...
    for (const tpl of NATURAL_AGGREGATOR_TEMPLATES) {
      const natPath = `/venues/${tpl.replace('{city}', city.slug)}`;
      entries.push({
        loc: `${siteUrl}${natPath}`,
        lastmod: nowIso,
        changefreq: 'weekly',
        priority: '0.75',
      });
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
