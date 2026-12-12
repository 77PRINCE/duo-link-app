import type { Metadata } from 'next';
import { ContactPageClient } from '@/components/ContactPageClient';
import { JsonLd } from '@/components/JsonLd';
import { getSiteUrl } from '@/lib/siteUrl';
import { CONTACT_FAQ_SCHEMA_ITEMS } from '@/lib/faqData';

export const metadata: Metadata = {
  title: 'Contact & Custom Domains',
  description:
    'Reach the Duo Link engineering team for custom domain DNS onboarding, webhook setup, high-volume app launch routing, or product support.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact & Custom Domains | Duo Link',
    description:
      'Reach the Duo Link engineering team for custom domain DNS onboarding, webhook setup, and high-volume app launch routing.',
    url: '/contact',
  },
};

export default function ContactPage() {
  const siteUrl = getSiteUrl();

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Duo Link',
    url: `${siteUrl}/contact`,
    description:
      'Support, custom domain onboarding, and routing integration inquiries for Duo Link.',
    mainEntity: {
      '@type': 'Organization',
      name: 'Duo Link',
      url: siteUrl,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        telephone: '+237-670-858-875',
        availableLanguage: ['English'],
      },
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: CONTACT_FAQ_SCHEMA_ITEMS.map((item) => ({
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
      <JsonLd data={contactSchema} />
      <JsonLd data={faqSchema} />
      <ContactPageClient />
    </>
  );
}
