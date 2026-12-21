import type { NextConfig } from "next";

const LEGACY_CATEGORY_REDIRECTS: Array<{ raw: string; slug: string }> = [
  { raw: 'Banquet Halls', slug: 'banquet-halls' },
  { raw: 'Banquet Hall', slug: 'banquet-halls' },
  { raw: 'Wedding Venues', slug: 'wedding-venues' },
  { raw: 'Wedding Venue', slug: 'wedding-venues' },
  { raw: 'Wedding Events', slug: 'wedding-venues' },
  { raw: 'Marriage Gardens', slug: 'marriage-gardens' },
  { raw: 'Marriage Garden', slug: 'marriage-gardens' },
  { raw: 'Hotels & Resorts', slug: 'hotels-resorts' },
  { raw: 'Hotels &amp; Resorts', slug: 'hotels-resorts' },
  { raw: 'Resorts & Hotels', slug: 'hotels-resorts' },
  { raw: 'Farmhouses', slug: 'farmhouses' },
  { raw: 'Farmhouse', slug: 'farmhouses' },
  { raw: 'Cafes & Restaurants', slug: 'cafes-restaurants' },
  { raw: 'Cafés & Restaurants', slug: 'cafes-restaurants' },
  { raw: 'Rooftops & Lounges', slug: 'rooftops-lounges' },
  { raw: 'Rooftop Venues', slug: 'rooftops-lounges' },
  { raw: 'Birthday Venues', slug: 'birthday-party-venues' },
  { raw: 'Birthday Party Venues', slug: 'birthday-party-venues' },
  { raw: 'Birthday Party', slug: 'birthday-party-venues' },
  { raw: 'Corporate Venues', slug: 'corporate-event-venues' },
  { raw: 'Corporate Event Venues', slug: 'corporate-event-venues' },
  { raw: 'Corporate Events', slug: 'corporate-event-venues' },
  { raw: 'Party Lawns', slug: 'party-lawns' },
  { raw: 'Party Lawn', slug: 'party-lawns' },
  { raw: 'Resorts', slug: 'resorts' },
  { raw: 'Resort', slug: 'resorts' },
  { raw: 'Catering Services', slug: 'catering-services' },
  { raw: 'Event Planners', slug: 'event-planners' },
  { raw: 'Decorators', slug: 'decorators' },
  { raw: 'DJs', slug: 'djs' },
];

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  onDemandEntries: {
    maxInactiveAge: 120 * 1000,
    pagesBufferLength: 10,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion', 'swiper', 'appwrite'],
    turbopackFileSystemCacheForDev: false,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'i.pravatar.cc' },
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'sgp.cloud.appwrite.io' },
      { protocol: 'https', hostname: 'cloud.appwrite.io' },
      { protocol: 'https', hostname: 'api.partydial.com' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'http', hostname: 'localhost', port: '5005' },
      { protocol: 'http', hostname: '127.0.0.1', port: '5005' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
      { protocol: 'https', hostname: 'localhost' },
      { protocol: 'https', hostname: '127.0.0.1' }
    ],
  },
  allowedDevOrigins: ['192.168.1.11', '192.168.1.6', '192.168.1.4', 'localhost', '127.0.0.1'],
  async headers() {
    return [
      {
        source: '/(.*)\\.(jpg|jpeg|png|webp|avif|svg|ico|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/sitemap(.*)\\.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=300, stale-while-revalidate=600',
          },
        ],
      },
    ];
  },
  async redirects() {
    const queryRedirects = LEGACY_CATEGORY_REDIRECTS.flatMap(({ raw, slug }) => [
      {
        source: '/venues',
        has: [
          { type: 'query' as const, key: 'category', value: raw },
          { type: 'query' as const, key: 'city', value: '(?<city>.+)' },
        ],
        destination: `/venues/:city/${slug}`,
        permanent: true,
      },
      {
        source: '/venues',
        has: [{ type: 'query' as const, key: 'category', value: raw }],
        destination: `/venues/uttarakhand/${slug}`,
        permanent: true,
      },
    ]);

    return [
      ...queryRedirects,
      {
        source: '/uttarakhand',
        destination: '/venues/uttarakhand',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/pincode/:pincode',
        destination: 'https://api.postalpincode.in/pincode/:pincode',
      },
      {
        source: '/api/postoffice/:name',
        destination: 'https://api.postalpincode.in/postoffice/:name',
      },
    ];
  },
};

export default nextConfig;
