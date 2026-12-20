'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  PartyPopper,
  Users,
  Briefcase,
  Gem,
  Baby,
  Cake,
  Mic2,
  Globe,
  Home,
  Music,
  Wine,
  Heart,
  Calendar,
  Zap,
  Gift,
  Award,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { SEO_CATEGORIES } from '@/config/seo-data';
import { buildCleanCategoryUrl } from '@/shared/utils/seo-utils';

interface CategoryTilePalette {
  iconColor: string;
  bgColor: string;
}

const TAG_PALETTES: Record<string, CategoryTilePalette> = {
  'Birthday Party': { iconColor: 'text-pink-600', bgColor: 'bg-pink-50 border-pink-100' },
  'Wedding Events': { iconColor: 'text-rose-600', bgColor: 'bg-rose-50 border-rose-100' },
  'Pre-Wedding Events': { iconColor: 'text-amber-600', bgColor: 'bg-amber-50 border-amber-100' },
  'Anniversary Party': { iconColor: 'text-rose-600', bgColor: 'bg-rose-50 border-rose-100' },
  'Corporate Events': { iconColor: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-100' },
  'Kitty Party': { iconColor: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-100' },
  'Family Functions': { iconColor: 'text-emerald-600', bgColor: 'bg-emerald-50 border-emerald-100' },
  'Festival Parties': { iconColor: 'text-orange-600', bgColor: 'bg-orange-50 border-orange-100' },
  'Social Gatherings': { iconColor: 'text-teal-600', bgColor: 'bg-teal-50 border-teal-100' },
  'Kids Parties': { iconColor: 'text-sky-600', bgColor: 'bg-sky-50 border-sky-100' },
  'Bachelor / Bachelorette Party': { iconColor: 'text-violet-600', bgColor: 'bg-violet-50 border-violet-100' },
  'Housewarming Party': { iconColor: 'text-indigo-600', bgColor: 'bg-indigo-50 border-indigo-100' },
  'Baby Shower': { iconColor: 'text-cyan-600', bgColor: 'bg-cyan-50 border-cyan-100' },
  'Engagement Ceremony': { iconColor: 'text-violet-600', bgColor: 'bg-violet-50 border-violet-100' },
  'Entertainment / Theme Parties': { iconColor: 'text-orange-600', bgColor: 'bg-orange-50 border-orange-100' },
};

const DEFAULT_PALETTE: CategoryTilePalette = {
  iconColor: 'text-rose-600',
  bgColor: 'bg-rose-50 border-rose-100',
};

interface CategoryItem {
  id: number;
  title: string;
  slug: string;
  icon: LucideIcon;
  tag: string;
}

const CATEGORIES: CategoryItem[] = [
  // 1. Birthday Party
  { id: 1, title: "Kids Birthday Party", slug: "kids-birthday", icon: Cake, tag: "Birthday Party" },
  { id: 2, title: "Teen Birthday Party", slug: "teen-birthday", icon: Music, tag: "Birthday Party" },
  { id: 3, title: "Adult Birthday Party", slug: "adult-birthday", icon: Wine, tag: "Birthday Party" },
  { id: 4, title: "Milestone Birthday", slug: "milestone-birthday", icon: Gem, tag: "Birthday Party" },
  { id: 5, title: "Surprise Birthday Party", slug: "surprise-birthday", icon: Gift, tag: "Birthday Party" },
  { id: 6, title: "Theme Birthday Party", slug: "theme-birthday", icon: PartyPopper, tag: "Birthday Party" },

  // 2. Wedding Events
  { id: 7, title: "Wedding Ceremony", slug: "wedding-ceremony", icon: Heart, tag: "Wedding Events" },
  { id: 8, title: "Wedding Reception", slug: "wedding-reception", icon: Users, tag: "Wedding Events" },
  { id: 9, title: "Destination Wedding", slug: "destination-wedding", icon: Globe, tag: "Wedding Events" },
  { id: 10, title: "Court Marriage Celebration", slug: "court-marriage", icon: Briefcase, tag: "Wedding Events" },
  { id: 11, title: "Traditional Wedding", slug: "traditional-wedding", icon: PartyPopper, tag: "Wedding Events" },

  // 3. Pre-Wedding Events
  { id: 12, title: "Mehendi Ceremony", slug: "mehendi", icon: PartyPopper, tag: "Pre-Wedding Events" },
  { id: 13, title: "Haldi Ceremony", slug: "haldi", icon: Zap, tag: "Pre-Wedding Events" },
  { id: 14, title: "Sangeet Night", slug: "sangeet", icon: Music, tag: "Pre-Wedding Events" },
  { id: 15, title: "Cocktail Party", slug: "cocktail", icon: Wine, tag: "Pre-Wedding Events" },
  { id: 16, title: "Pre-Wedding Dinner", slug: "pre-wedding-dinner", icon: Users, tag: "Pre-Wedding Events" },

  // 4. Anniversary Party
  { id: 17, title: "Wedding Anniversary", slug: "wedding-anniversary", icon: Heart, tag: "Anniversary Party" },
  { id: 18, title: "Silver Jubilee (25th)", slug: "silver-anniversary", icon: Gem, tag: "Anniversary Party" },
  { id: 19, title: "Golden Jubilee (50th)", slug: "golden-anniversary", icon: Award, tag: "Anniversary Party" },
  { id: 20, title: "Surprise Anniversary", slug: "surprise-anniversary", icon: Gift, tag: "Anniversary Party" },

  // 5. Corporate Events
  { id: 21, title: "Corporate Party", slug: "corporate-party", icon: Briefcase, tag: "Corporate Events" },
  { id: 22, title: "Office Party", slug: "office-party", icon: Users, tag: "Corporate Events" },
  { id: 23, title: "Annual Day", slug: "annual-day", icon: Award, tag: "Corporate Events" },
  { id: 24, title: "Product Launch", slug: "product-launch", icon: Zap, tag: "Corporate Events" },
  { id: 25, title: "Corporate Dinner", slug: "corporate-dinner", icon: Briefcase, tag: "Corporate Events" },
  { id: 26, title: "Business Networking", slug: "business-networking", icon: Globe, tag: "Corporate Events" },
  { id: 27, title: "Team Outing / Party", slug: "team-outing", icon: Users, tag: "Corporate Events" },

  // 6. Kitty Party
  { id: 28, title: "Ladies Kitty Party", slug: "ladies-kitty", icon: Users, tag: "Kitty Party" },
  { id: 29, title: "Couples Kitty Party", slug: "couples-kitty", icon: Users, tag: "Kitty Party" },
  { id: 30, title: "Theme Kitty Party", slug: "theme-kitty", icon: PartyPopper, tag: "Kitty Party" },
  { id: 31, title: "Monthly Kitty Meet", slug: "monthly-kitty", icon: Calendar, tag: "Kitty Party" },

  // 7. Family Functions
  { id: 32, title: "Family Get-Together", slug: "family-get-together", icon: Users, tag: "Family Functions" },
  { id: 33, title: "Retirement Party", slug: "retirement", icon: Users, tag: "Family Functions" },
  { id: 34, title: "Naming Ceremony", slug: "naamkaran", icon: Baby, tag: "Family Functions" },
  { id: 35, title: "Mundan Ceremony", slug: "mundan", icon: Users, tag: "Family Functions" },
  { id: 36, title: "Religious Ceremony", slug: "religious-ceremony", icon: PartyPopper, tag: "Family Functions" },

  // 8. Festival Parties
  { id: 37, title: "Diwali Party", slug: "diwali", icon: PartyPopper, tag: "Festival Parties" },
  { id: 38, title: "Holi Party", slug: "holi", icon: Wind, tag: "Festival Parties" },
  { id: 39, title: "New Year Party", slug: "new-year", icon: PartyPopper, tag: "Festival Parties" },
  { id: 40, title: "Christmas Party", slug: "christmas", icon: Gift, tag: "Festival Parties" },
  { id: 41, title: "Eid Celebration", slug: "eid", icon: Globe, tag: "Festival Parties" },
  { id: 42, title: "Navratri / Garba", slug: "navratri", icon: Music, tag: "Festival Parties" },
  { id: 43, title: "Lohri Party", slug: "lohri", icon: Zap, tag: "Festival Parties" },

  // 9. Social Gatherings
  { id: 44, title: "Friends Get-Together", slug: "friends-get-together", icon: Users, tag: "Social Gatherings" },
  { id: 45, title: "Reunion Party", slug: "reunion", icon: Users, tag: "Social Gatherings" },
  { id: 46, title: "Dinner Party", slug: "dinner-party", icon: Wine, tag: "Social Gatherings" },
  { id: 47, title: "House Party", slug: "house-party", icon: Home, tag: "Social Gatherings" },

  // 10. Kids Parties
  { id: 48, title: "Kids Theme Party", slug: "kids-theme", icon: PartyPopper, tag: "Kids Parties" },
  { id: 49, title: "School Party", slug: "school-party", icon: Users, tag: "Kids Parties" },
  { id: 50, title: "Playdate Party", slug: "playdate", icon: Users, tag: "Kids Parties" },
  { id: 51, title: "Cartoon Theme", slug: "cartoon-theme", icon: PartyPopper, tag: "Kids Parties" },

  // 11. Bachelor / Bachelorette Party
  { id: 52, title: "Bachelor Party", slug: "bachelor-party", icon: Wine, tag: "Bachelor / Bachelorette Party" },
  { id: 53, title: "Bachelorette Party", slug: "bachelorette-party", icon: PartyPopper, tag: "Bachelor / Bachelorette Party" },
  { id: 54, title: "Bachelor Trip Party", slug: "bachelor-trip", icon: Globe, tag: "Bachelor / Bachelorette Party" },
  { id: 55, title: "Friends Pre-Wedding", slug: "friends-pre-wedding", icon: Users, tag: "Bachelor / Bachelorette Party" },

  // 12. Housewarming Party
  { id: 56, title: "Griha Pravesh", slug: "griha-pravesh", icon: Home, tag: "Housewarming Party" },
  { id: 57, title: "New House Celebration", slug: "house-celebration", icon: PartyPopper, tag: "Housewarming Party" },
  { id: 58, title: "Housewarming Dinner", slug: "housewarming-dinner", icon: Wine, tag: "Housewarming Party" },

  // 13. Baby Shower
  { id: 59, title: "Godh Bharai", slug: "godh-bharai", icon: Baby, tag: "Baby Shower" },
  { id: 60, title: "Baby Shower Party", slug: "baby-shower-party", icon: PartyPopper, tag: "Baby Shower" },
  { id: 61, title: "Gender Reveal", slug: "gender-reveal", icon: PartyPopper, tag: "Baby Shower" },
  { id: 62, title: "Welcome Baby", slug: "welcome-baby", icon: Users, tag: "Baby Shower" },

  // 14. Engagement Ceremony
  { id: 63, title: "Ring Ceremony", slug: "ring-ceremony", icon: Gem, tag: "Engagement Ceremony" },
  { id: 64, title: "Engagement Party", slug: "engagement-party", icon: PartyPopper, tag: "Engagement Ceremony" },
  { id: 65, title: "Engagement Dinner", slug: "engagement-dinner", icon: Wine, tag: "Engagement Ceremony" },

  // 15. Entertainment / Theme Parties
  { id: 66, title: "DJ Night Party", slug: "dj-night-party", icon: Music, tag: "Entertainment / Theme Parties" },
  { id: 67, title: "Dance Party", slug: "dance-party", icon: Music, tag: "Entertainment / Theme Parties" },
  { id: 68, title: "Karaoke Party", slug: "karaoke-party", icon: Mic2, tag: "Entertainment / Theme Parties" },
  { id: 69, title: "Pool Party", slug: "pool-party", icon: Wind, tag: "Entertainment / Theme Parties" },
  { id: 70, title: "Costume Party", slug: "costume-party", icon: PartyPopper, tag: "Entertainment / Theme Parties" },
  { id: 71, title: "Retro Theme", slug: "retro-theme", icon: PartyPopper, tag: "Entertainment / Theme Parties" },
  { id: 72, title: "Bollywood Theme", slug: "bollywood-theme", icon: Music, tag: "Entertainment / Theme Parties" },
];

const FILTERS = [
  "All",
  "Birthday Party",
  "Wedding Events",
  "Pre-Wedding Events",
  "Anniversary Party",
  "Corporate Events",
  "Kitty Party",
  "Family Functions",
  "Festival Parties",
  "Social Gatherings",
  "Kids Parties",
  "Bachelor / Bachelorette Party",
  "Housewarming Party",
  "Baby Shower",
  "Engagement Ceremony",
  "Entertainment / Theme Parties",
];

export default function CategoriesPage() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORIES.filter((cat) => {
      const matchesSearch = !q || cat.title.toLowerCase().includes(q) || cat.tag.toLowerCase().includes(q);
      const matchesFilter = activeFilter === "All" || cat.tag === activeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [searchQuery, activeFilter]);

  return (
    <div className="min-h-screen bg-white">
      {/* CLEAN LIGHT HEADER & SEARCH */}
      <section className="pt-12 pb-8 px-4 sm:px-6 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#202124] mb-3 tracking-tight"
            style={{ fontFamily: 'Poppins, sans-serif' }}
          >
            Event Venue <span className="pd-gradient-text">Categories in Uttarakhand</span>
          </h1>
          <p className="text-slate-500 text-sm sm:text-base max-w-2xl mx-auto mb-7">
            Pick an occasion or event style to explore verified venues tailored to your celebration.
          </p>

          <div className="relative max-w-xl mx-auto">
            <div className="flex items-center bg-white border border-slate-200 focus-within:border-[#e11d48]/50 rounded-2xl px-4 py-1.5 shadow-xs transition-colors">
              <Search className="text-slate-400 mr-3 shrink-0" size={18} />
              <input
                type="text"
                placeholder="Search event category (e.g. Sangeet, Birthday, Pool Party)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-slate-900 placeholder-slate-400 outline-none text-sm py-2.5"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-2 py-1"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FILTER BAR */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 py-3.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto scrollbar-hide">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                activeFilter === filter
                  ? 'bg-[#e11d48] text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* PASTEL ICON TILE GRID */}
      <section className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-8">
            <AnimatePresence mode="popLayout">
              {filteredCategories.map((cat) => {
                const Icon = cat.icon;
                const palette = TAG_PALETTES[cat.tag] || DEFAULT_PALETTE;
                return (
                  <motion.div
                    key={cat.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Link
                      href={buildCleanCategoryUrl(cat.tag)}
                      prefetch={false}
                      className="group flex flex-col items-center text-center"
                    >
                      <div
                        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-center group-hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)] transition-all duration-300 ${palette.bgColor}`}
                      >
                        <Icon
                          size={25}
                          strokeWidth={1.75}
                          className={`${palette.iconColor} group-hover:scale-110 transition-transform duration-300`}
                        />
                      </div>
                      <span
                        className="mt-2.5 text-xs sm:text-[13px] font-medium text-[#202124] group-hover:text-[#e11d48] leading-snug transition-colors max-w-[140px]"
                        style={{ fontFamily: 'Poppins, sans-serif' }}
                      >
                        {cat.title}
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {filteredCategories.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 bg-slate-50 rounded-3xl border border-slate-100 mt-4"
            >
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-xs">
                <Search className="text-slate-400" size={26} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">No categories found</h3>
              <p className="text-sm text-slate-500 mb-6">
                We couldn&apos;t find any category matching &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("All");
                }}
                className="bg-[#e11d48] text-white px-6 py-2.5 rounded-full text-xs font-semibold hover:bg-[#be123c] transition-colors shadow-xs"
              >
                Reset Filters
              </button>
            </motion.div>
          )}
          {/* Standardized Venue & Vendor Categories */}
          <div className="mt-14 pt-10 border-t border-slate-100">
            <h2
              className="text-xl sm:text-2xl font-bold text-slate-900 mb-2"
              style={{ fontFamily: 'Poppins, sans-serif' }}
            >
              Browse Venue &amp; Vendor Categories in Uttarakhand
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Jump directly to city-wise verified listings, starting prices, and quotes for all 15 event categories.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SEO_CATEGORIES.map((category) => (
                <Link
                  key={category.slug}
                  href={`/venues/uttarakhand/${category.slug}`}
                  prefetch={false}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-[#e11d48]/40 hover:shadow-sm transition-all"
                >
                  <h3 className="text-sm font-semibold text-slate-900">{category.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{category.shortDesc}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
