import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/config/seo-data';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api',
          '/auth',
          '/login',
          '/signup',
          '/sign-in',
          '/sign-up',
          '/profile',
          '/my-tickets',
          '/forgot-password',
          '/reset-password',
          '/*?*sort=',
          '/*?*budget=',
          '/*?*area=',
          '/*?*capacity=',
          '/*?*veg=',
          '/*?*ac=',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
