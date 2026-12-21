import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { siteUrl } from '@/lib/format';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={inter.variable}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
