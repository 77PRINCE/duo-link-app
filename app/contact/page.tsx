import type { Metadata } from 'next';
import { ContactPageClient } from '@/components/ContactPageClient';

export const metadata: Metadata = {
  title: 'Contact Us — Duo Link',
  description:
    'Get in touch with the Duo Link team for custom domains, app launch support, or smart routing integrations.',
};

export default function ContactPage() {
  return <ContactPageClient />;
}
