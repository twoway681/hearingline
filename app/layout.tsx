import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { siteUrl } from '@/lib/format';
import { ogImageUrl } from '@/lib/seo';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

const homeCard = ogImageUrl({
  title: 'Hearing tests and hearing aid prices, in the open',
  sub: 'Every price checked, dated and sourced',
  kind: 'page',
});

const HOME_TITLE = 'hearingline: UK hearing clinics, with their prices in the open';
const HOME_DESCRIPTION =
  'A UK directory of hearing clinics that shows what each clinic publishes: hearing test and hearing aid prices, what was checked, and when.';

export const metadata: Metadata = {
  title: {
    default: 'hearingline: UK hearing clinics, with their prices in the open',
    template: '%s · hearingline',
  },
  description:
    'A UK directory of hearing clinics that shows what each clinic publishes: hearing test and hearing aid prices, what was checked, and when.',
  metadataBase: new URL(siteUrl()),
  robots: { index: true, follow: true },
  verification: {
    google: '98IiwzjzTvwSyjtRaEaZ2vrfXr-i14QIW1IiupbXSrU',
  },
  openGraph: {
    type: 'website',
    siteName: 'hearingline',
    locale: 'en_GB',
    url: siteUrl(),
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [{ url: homeCard, width: 1200, height: 630, alt: 'hearingline' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [homeCard],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={inter.variable}>
      <body>
        <link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
