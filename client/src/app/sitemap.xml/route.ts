import { getSiteUrl } from '@/config/seo-data';

export const revalidate = 300;

export async function GET() {
  const siteUrl = getSiteUrl();
  const lastmod = new Date().toISOString();

  const sitemaps = [
    `${siteUrl}/sitemap-cities.xml`,
    `${siteUrl}/sitemap-categories.xml`,
    `${siteUrl}/sitemap-venues.xml`,
    `${siteUrl}/sitemap-parties.xml`,
    `${siteUrl}/sitemap-blogs.xml`,
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (loc) => `  <sitemap>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
