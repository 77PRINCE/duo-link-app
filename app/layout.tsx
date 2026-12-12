import type { Metadata } from 'next';
import { Anton, Big_Shoulders, Instrument_Sans, Space_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import { getSiteUrl } from '@/lib/siteUrl';

const bigShoulders = Big_Shoulders({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-big-shoulders',
  display: 'swap',
});

const obeliskDisplay = Anton({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-obelisk',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'Duo Link — Smart App Store Link Router for iOS & Android',
    template: '%s | Duo Link',
  },
  description:
    'Route iOS, Android, and desktop traffic from one smart URL. Test instant App Store and Google Play redirects, QR fallbacks, and click analytics.',
  keywords: [
    'app store smart link',
    'universal app link router',
    'iOS App Store Google Play redirect',
    'mobile app QR code generator',
    'Firebase Dynamic Links alternative',
    'app marketing link analytics',
    'custom domain app link',
  ],
  authors: [{ name: 'Duo Link' }],
  creator: 'Duo Link',
  publisher: 'Duo Link',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/assets/aistudio/image_dd2bc4db_7d9539f3.png?v=3', type: 'image/png' },
      { url: '/favicon.png?v=3', type: 'image/png' },
    ],
    shortcut: '/assets/aistudio/image_dd2bc4db_7d9539f3.png?v=3',
    apple: '/assets/aistudio/image_dd2bc4db_7d9539f3.png?v=3',
  },
  openGraph: {
    title: 'Duo Link — Smart App Store Link Router for iOS & Android',
    description:
      'Route iOS, Android, and desktop traffic from one smart URL. Test instant App Store and Google Play redirects, QR fallbacks, and click analytics.',
    url: '/',
    siteName: 'Duo Link',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/favicon.png?v=3',
        width: 1024,
        height: 1024,
        alt: 'Duo Link — Smart App Store Link Router',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Duo Link — Smart App Store Link Router for iOS & Android',
    description:
      'Route iOS, Android, and desktop traffic from one smart URL. Test instant App Store and Google Play redirects, QR fallbacks, and click analytics.',
    images: ['/favicon.png?v=3'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${bigShoulders.variable} ${obeliskDisplay.variable} ${instrumentSans.variable} ${spaceMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-obsidian text-ink-primary font-body antialiased selection:bg-mint-signal/30 selection:text-ink-primary"
      >
        <FirebaseProvider>{children}</FirebaseProvider>
      </body>
    </html>
  );
}
