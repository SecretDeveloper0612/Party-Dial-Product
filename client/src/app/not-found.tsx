import React from 'react';
import Link from 'next/link';

const POPULAR_CITIES = [
  { name: 'Dehradun', slug: 'dehradun' },
  { name: 'Haldwani', slug: 'haldwani' },
  { name: 'Haridwar', slug: 'haridwar' },
  { name: 'Rishikesh', slug: 'rishikesh' },
  { name: 'Nainital', slug: 'nainital' },
  { name: 'Rudrapur', slug: 'rudrapur' },
  { name: 'Kashipur', slug: 'kashipur' },
  { name: 'Mussoorie', slug: 'mussoorie' },
];

const POPULAR_CATEGORIES = [
  { name: 'Banquet Halls', slug: 'banquet-halls' },
  { name: 'Wedding Venues', slug: 'wedding-venues' },
  { name: 'Marriage Gardens', slug: 'marriage-gardens' },
  { name: 'Hotels & Resorts', slug: 'hotels-resorts' },
  { name: 'Farmhouses', slug: 'farmhouses' },
  { name: 'Birthday Party Venues', slug: 'birthday-party-venues' },
  { name: 'Corporate Event Venues', slug: 'corporate-event-venues' },
  { name: 'Party Lawns', slug: 'party-lawns' },
];

export default function NotFound() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `footer { display: none !important; }` }} />
      <main className="min-h-[calc(100vh-120px)] bg-white flex items-center justify-center p-6 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-8">
          <div>
            <h1 className="text-[110px] md:text-[150px] font-black text-transparent bg-clip-text bg-gradient-to-br from-pd-pink via-purple-500 to-pd-blue leading-none select-none">
              404
            </h1>
            <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mt-2 tracking-tight">
              Page not <span className="pd-gradient-text">found</span>
            </h2>
            <p className="text-slate-500 text-sm md:text-base mt-3 leading-relaxed">
              The page you requested could not be found. Explore verified venues across popular Uttarakhand cities and categories below.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center items-center">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex items-center justify-center bg-slate-900 text-white font-semibold text-sm py-3 px-6 rounded-xl hover:bg-slate-800 transition-all shadow-md"
            >
              Return Home
            </Link>
            <Link
              href="/venues"
              prefetch={false}
              className="inline-flex items-center justify-center pd-gradient text-white font-semibold text-sm py-3 px-6 rounded-xl hover:opacity-95 transition-all shadow-md"
            >
              Browse All Venues
            </Link>
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 sm:p-6 border border-slate-200/80 text-left space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                Popular Cities
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_CITIES.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/venues/${c.slug}`}
                    prefetch={false}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-pd-pink hover:text-pd-red transition-colors"
                  >
                    {c.name} Venues
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                Popular Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/venues/uttarakhand/${cat.slug}`}
                    prefetch={false}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-pd-pink hover:text-pd-red transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
