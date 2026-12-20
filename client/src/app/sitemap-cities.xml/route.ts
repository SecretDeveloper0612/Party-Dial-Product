import { DEFAULT_STATE_SLUG, getSiteUrl } from '@/config/seo-data';
import { getSeoBootstrapServer, getVerifiedVenuesServer } from '@/shared/lib/server-seo';

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const siteUrl = getSiteUrl();
  const nowIso = new Date().toISOString();
  const venues = await getVerifiedVenuesServer();
  const bootstrap = await getSeoBootstrapServer(venues);

  const staticPaths: Array<{ path: string; changefreq: string; priority: string }> = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/venues', changefreq: 'daily', priority: '0.95' },
    { path: `/venues/${DEFAULT_STATE_SLUG}`, changefreq: 'daily', priority: '0.9' },
    { path: '/categories', changefreq: 'weekly', priority: '0.9' },
    { path: '/event-inquiry', changefreq: 'weekly', priority: '0.8' },
    { path: '/free-listing', changefreq: 'monthly', priority: '0.8' },
    { path: '/parties', changefreq: 'daily', priority: '0.8' },
    { path: '/host-party', changefreq: 'weekly', priority: '0.7' },
    { path: '/about', changefreq: 'monthly', priority: '0.5' },
    { path: '/contact', changefreq: 'monthly', priority: '0.5' },
    { path: '/help-center', changefreq: 'monthly', priority: '0.5' },
    { path: '/terms', changefreq: 'yearly', priority: '0.3' },
    { path: '/terms/party-booking', changefreq: 'yearly', priority: '0.3' },
    { path: '/terms/host', changefreq: 'yearly', priority: '0.3' },
    { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
    { path: '/refund-policy', changefreq: 'yearly', priority: '0.3' },
    { path: '/sitemap', changefreq: 'weekly', priority: '0.4' },
  ];

  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> =
    staticPaths.map((item) => ({
      loc: `${siteUrl}${item.path === '/' ? '' : item.path}`,
      lastmod: nowIso,
      changefreq: item.changefreq,
      priority: item.priority,
    }));

  for (const city of bootstrap.cities) {
    const pathKey = `/venues/${city.slug}`;
    const override = bootstrap.overrides[pathKey] || bootstrap.overrides[`/${city.slug}`];
    if (override?.forceIndex === 'noindex') continue;
    entries.push({
      loc: `${siteUrl}${pathKey}`,
      lastmod: override?.updatedAt || nowIso,
      changefreq: 'daily',
      priority: '0.85',
    });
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
