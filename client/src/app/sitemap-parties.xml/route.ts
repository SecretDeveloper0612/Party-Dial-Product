import { getSiteUrl } from '@/config/seo-data';
import { MOCK_PARTIES, isBookingClosed } from '@/data/parties';
import { getActivePartiesServer } from '@/shared/lib/server-seo';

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
  const todayStr = nowIso.split('T')[0];

  const remoteParties = await getActivePartiesServer();
  const merged = [...(Array.isArray(remoteParties) ? remoteParties : []), ...MOCK_PARTIES];

  const seenSlugs = new Set<string>();
  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    {
      loc: `${siteUrl}/parties`,
      lastmod: nowIso,
      changefreq: 'daily',
      priority: '0.85',
    },
  ];

  for (const party of merged) {
    if (!party) continue;
    const slug = String(party.slug || party.id || '').trim();
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    if (party.bookingStatus === 'closed') continue;
    if (party.dateISO && party.dateISO < todayStr) continue;
    if (isBookingClosed(party)) continue;

    entries.push({
      loc: `${siteUrl}/parties/${slug}`,
      lastmod: nowIso,
      changefreq: 'daily',
      priority: '0.75',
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
