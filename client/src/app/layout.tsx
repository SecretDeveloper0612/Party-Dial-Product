import type { Metadata } from "next";
import { Suspense } from "react";
import Script from "next/script";
import "./main.css";
import { getSiteUrl } from "@/config/site-config";
import Header from "@/shared/components/Header";
import Footer from "@/shared/components/Footer";
import DeferredPopups from "@/shared/components/DeferredPopups";

const siteUrl = getSiteUrl();
const gscVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PartyDial | Book Banquet Halls, Wedding Venues & Party Places in Uttarakhand",
    template: "%s",
  },
  description:
    "Discover & book verified banquet halls, wedding venues, marriage gardens, farmhouses, resorts, and party places across Uttarakhand with zero brokerage.",
  manifest: "/manifest.json",
  verification: gscVerification ? { google: gscVerification } : undefined,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PartyDial",
  },
  openGraph: {
    siteName: "PartyDial",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://sgp.cloud.appwrite.io" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700;800&display=swap"
        />
        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="lazyOnload">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-PLPQB8V7');
          `}
        </Script>
        {/* End Google Tag Manager */}

        {/* Google tag (gtag.js) */}
        <Script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-VHVFW60MD4"
          strategy="lazyOnload"
        />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-VHVFW60MD4');
          `}
        </Script>
      </head>
      <body className="antialiased font-pd" suppressHydrationWarning>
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

        <Script id="register-sw" strategy="lazyOnload">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js').then(
                  function(registration) {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                  },
                  function(err) {
                    console.log('ServiceWorker registration failed: ', err);
                  }
                );
              });
            }
          `}
        </Script>
        <Suspense fallback={null}>
          <Header />
        </Suspense>
        {children}
        <DeferredPopups />
        <Footer />
      </body>
    </html>
  );
}
