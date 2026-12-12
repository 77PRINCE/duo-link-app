import type { Metadata } from 'next';
import { Anton, Big_Shoulders, Instrument_Sans, Space_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/FirebaseProvider';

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
  title: 'Duo Link — One link. Every app store.',
  description:
    'Smart app-store link router. Share one URL across iOS, Android, and desktop with instant native store routing, live device simulation, and click telemetry.',
  openGraph: {
    title: 'Duo Link — One link. Every app store.',
    description:
      'Smart app-store link router. Share one URL across iOS, Android, and desktop with instant native store routing, live device simulation, and click telemetry.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Duo Link — One link. Every app store.',
    description:
      'Smart app-store link router. Share one URL across iOS, Android, and desktop with instant native store routing, live device simulation, and click telemetry.',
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
