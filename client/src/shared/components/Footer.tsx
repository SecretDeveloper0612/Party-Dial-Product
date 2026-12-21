'use client';

import Link from 'next/link';
import Image from 'next/image';
import { 
  Instagram, 
  Linkedin, 
  Facebook,
  MapPin,
  Phone,
  Mail
} from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  const isApp = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== 'undefined' && navigator.userAgent.includes('PartyDialMobileApp'),
    () => false
  );

  if (pathname?.startsWith('/venues')) return null;
  if (pathname?.startsWith('/profile')) return null;
  if (pathname?.startsWith('/host-party')) return null;
  if (pathname?.startsWith('/parties/')) return null;
  if (pathname?.startsWith('/terms')) return null;
  if (
    pathname === '/login' ||
    pathname?.startsWith('/login') ||
    pathname === '/signup' ||
    pathname?.startsWith('/signup') ||
    pathname?.startsWith('/forgot-password') ||
    pathname?.startsWith('/reset-password') ||
    pathname?.startsWith('/auth')
  ) {
    return null;
  }
  if (pathname === '/ai-search' || pathname === '/event-inquiry' || isApp) return null;

  return (
    <footer suppressHydrationWarning className="bg-[#F8F5F0] pt-14 pb-10 px-6 text-slate-900 relative overflow-hidden font-pd">
      
      <div className="max-w-6xl mx-auto relative z-10">
        
        {/* BOTTOM 4-COLUMN FOOTER */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Brand Column (Col Span 4) */}
          <div className="lg:col-span-4 flex flex-col items-start">
            <div className="flex items-center gap-1 mb-6">
              <Image 
                src="/logo-nav-crisp.png" 
                alt="PartyDial"
                width={158}
                height={50}
                className="h-11 sm:h-12 w-auto object-contain drop-shadow-sm" 
              />
            </div>
            
            <p className="text-slate-600 text-sm font-medium leading-relaxed mb-6">
              Creating extraordinary event experiences since 2024. Your trusted partner in exploring perfect venues.
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { Icon: Facebook, href: 'https://www.facebook.com/partydial', label: 'Facebook' },
                { Icon: () => (
                    <svg viewBox="0 0 24 24" className="w-[14px] h-[14px] fill-current" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                    </svg>
                  ), href: '#', label: 'X' 
                },
                { Icon: Instagram, href: 'https://www.instagram.com/partydial_/', label: 'Instagram' },
                { Icon: Linkedin, href: '#', label: 'LinkedIn' }
              ].map((social, i) => (
                <Link 
                  key={i} 
                  href={social.href || '#'} 
                  target="_blank"
                  className="w-8 h-8 rounded-full bg-pd-pink/10 text-pd-pink hover:bg-pd-pink hover:text-white flex items-center justify-center transition-all"
                  title={social.label}
                >
                  <social.Icon size={14} className="" />
                </Link>
              ))}
            </div>
          </div>
          
          {/* Quick Links Column (Col Span 2) */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-slate-900 mb-6">Quick Links</h4>
            <ul className="space-y-4">
              {[
                { name: 'About Us', href: '/about' },
                { name: 'Venues', href: '/venues' },
                { name: 'Live Parties', href: '/parties' },
                { name: 'Host a Party', href: '/host-party' },
                { name: 'Event Blog', href: '/blog' },
                { name: 'Contact', href: '/contact' },
                { name: 'Site Map', href: '/sitemap' }
              ].map((link) => (
                <li key={link.name}>
                  <Link href={link.href} prefetch={false} className="text-sm font-medium text-slate-600 hover:text-pd-pink transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Column (Col Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="font-bold text-slate-900 mb-6">Legal &amp; Support</h4>
            <ul className="space-y-3">
              {[
                { name: 'Account & Venue Terms', href: '/terms' },
                { name: 'Party Booking Terms (Guests)', href: '/terms/party-booking' },
                { name: 'Host Terms & Conditions', href: '/terms/host' },
                { name: 'Privacy Policy', href: '/privacy' },
                { name: 'Refund Policy', href: '/refund-policy' }
              ].map((link) => (
                <li key={link.name}>
                  <Link href={link.href} prefetch={false} className="text-sm font-medium text-slate-600 hover:text-pd-pink transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Us Column (Col Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="font-bold text-slate-900 mb-6">Contact Us</h4>
            <ul className="space-y-5">
              <li className="flex gap-3 text-slate-600">
                 <MapPin size={18} className="text-pd-pink shrink-0" />
                 <span className="text-sm font-medium">Near Krishna Hospital, Subhash Nagar,<br/>Bhotia Parao, Haldwani, Uttarakhand 263139</span>
              </li>
              <li className="flex gap-3 text-slate-600 items-center">
                 <Phone size={18} className="text-pd-pink shrink-0" />
                 <span className="text-sm font-medium">+91 8679933302</span>
              </li>
              <li className="flex gap-3 text-slate-600 items-center">
                 <Mail size={18} className="text-pd-pink shrink-0" />
                 <span className="text-sm font-medium">support@partydial.com</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Copyright & Site Map */}
        <div className="mt-16 text-center text-xs font-medium text-slate-500 pb-6 border-t border-slate-200 pt-6">
           © 2026 PartyDial. All rights reserved. <br className="md:hidden" />
           <span className="hidden md:inline"> | </span> A Platform by Preet Tech OPC Private Limited
           <span className="mx-2 text-slate-300">|</span>
           <Link href="/sitemap" prefetch={false} className="text-slate-600 hover:text-pd-pink font-semibold transition-colors">
             Site Map
           </Link>
        </div>

      </div>
    </footer>
  );
}
