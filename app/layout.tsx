import type { Metadata } from 'next';
import './globals.css';
import { Analytics } from "@vercel/analytics/next"

export const metadata: Metadata = {
  title: 'Christian Xavier Cigars',
  description: 'Premium cigars, timeless style, curated pairings. More than a cigar brand — it\'s a lifestyle.',
  openGraph: {
    title: 'Christian Xavier Cigars',
    description: 'Premium cigars, timeless style, curated pairings.',
    type: 'website',
    siteName: 'Christian Xavier Cigars',
  },
  themeColor: '#0a0804',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
