import type { Metadata } from 'next';
import { DuoLinkApp } from '@/components/DuoLinkApp';
import { JsonLd } from '@/components/JsonLd';
import { getSiteUrl } from '@/lib/siteUrl';
import { LANDING_FAQ_ITEMS } from '@/lib/faqData';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

export default function HomePage() {
  const siteUrl = getSiteUrl();

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Duo Link',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'iOS, Android, Web',
    url: siteUrl,
    description:
      'Route iOS, Android, and desktop visitors from one shareable URL to the right native app store or QR fallback with real-time redirect analytics.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Automatic Apple App Store and Google Play detection',
      'Instant desktop QR code fallback landing card',
      'Live device routing simulator',
      'Real-time iOS vs. Android click analytics and CSV export',
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: LANDING_FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <JsonLd data={softwareSchema} />
      <JsonLd data={faqSchema} />
      <DuoLinkApp />
    </>
  );
}
