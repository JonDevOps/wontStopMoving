import type {Metadata} from 'next';
import './globals.css';
import { DM_Sans, Syne } from 'next/font/google';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';
import { AttributionCapture } from '@/components/analytics/attribution-capture';
import { GoogleAnalytics } from '@/components/analytics/google-analytics';
import { JsonLd } from '@/components/seo/json-ld';
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_URL, SOCIAL_IMAGE, organizationJsonLd } from '@/lib/seo';

// Self-hosted with size-matched fallbacks, so text doesn't jump when the web fonts arrive.
const bodyFont = DM_Sans({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--font-body', display: 'swap' });
const headlineFont = Syne({ subsets: ['latin'], variable: '--font-headline', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | Movers Across the U.S., Puerto Rico & Canada`, template: `%s | ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  // Google Search Console ownership for https://wontstopmoving.com/ — keep, or the property loses verification.
  verification: { google: 'QD9uNo_dqZoCMNmls90uspypYwarzScd83700frUsuc' },
  openGraph: { type: 'website', url: SITE_URL, siteName: SITE_NAME, title: SITE_NAME, description: DEFAULT_DESCRIPTION, images: [SOCIAL_IMAGE] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: DEFAULT_DESCRIPTION, images: [SOCIAL_IMAGE] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${headlineFont.variable}`} suppressHydrationWarning>
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="Wont Stop Moving for LLMs" />
        <JsonLd data={organizationJsonLd} />
      </head>
      <body className="font-body antialiased bg-background text-foreground">
        <FirebaseClientProvider>
          <AttributionCapture />
          {children}
          <Toaster />
        </FirebaseClientProvider>
        <GoogleAnalytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('Service Worker registration successful with scope: ', registration.scope);
                    },
                    function(err) {
                      console.log('Service Worker registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
