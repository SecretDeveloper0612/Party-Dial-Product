import { getSiteUrl } from '@/config/seo-data';
import { getVerifiedVenuesServer } from '@/shared/lib/server-seo';
import { getVenueCanonicalPath } from '@/shared/utils/seo-utils';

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

  const seenPaths = new Set<string>();
  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [];

  for (const venue of venues) {
    if (!venue.verified) continue;
    const path =
      venue.canonicalPath ||
      getVenueCanonicalPath({
        id: venue.id,
        venueName: venue.venueName,
        city: venue.city,
        venueType: venue.venueType,
      });

    if (!path || seenPaths.has(path)) continue;
    seenPaths.add(path);

    const parsedDate = venue.updatedAt ? new Date(venue.updatedAt) : null;
    const lastmod =
      parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : nowIso;

    entries.push({
      loc: `${siteUrl}${path}`,
      lastmod,
      changefreq: 'weekly',
      priority: venue.isPaid ? '0.85' : '0.75',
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
