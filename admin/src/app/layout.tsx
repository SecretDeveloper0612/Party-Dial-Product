"use client";

import { useState } from "react";
import { Poppins } from "next/font/google";
import { usePathname } from "next/navigation";
import Script from "next/script";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import AuthGuard from "@/components/AuthGuard";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap"
});



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isStandalonePage = pathname === "/login" || pathname === "/checkout";
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>PartyDial Admin</title>
        <meta name="description" content="PartyDial Administration Dashboard" />
        <link rel="icon" href="/favicon.jpg" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-PLPQB8V7');
          `}
        </Script>
        {/* Google Fonts: Poppins (Clean 400 / 500 / 600 weights) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet" />
        {/* End Google Tag Manager */}
      </head>
      <body className={`${poppins.className} ${poppins.variable} custom-scrollbar font-poppins antialiased`} suppressHydrationWarning>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-PLPQB8V7"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <AuthGuard>
          {isStandalonePage ? (
            <div className="min-h-screen">
              {children}
            </div>
          ) : (
            <div className="flex min-h-screen w-full overflow-x-hidden">
              <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
              {/* Main: no left margin on mobile, full sidebar margin on lg+; min-w-0 stops wide tables from breaking viewport width */}
              <main className="flex-1 min-w-0 lg:ml-[var(--sidebar-w)] transition-[margin] duration-300 min-h-screen">
                <TopBar onMenuOpen={() => setSidebarOpen(true)} />
                <div className="p-3.5 sm:p-6 lg:p-8 min-h-[calc(100vh-var(--header-h))]">
                  {children}
                </div>
              </main>
            </div>
          )}
        </AuthGuard>
      </body>
    </html>
  );
}
