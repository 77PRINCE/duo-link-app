import type { Metadata } from 'next';
import { AnalyticsWorkspaceClient } from '@/components/AnalyticsWorkspaceClient';

export const metadata: Metadata = {
  title: 'Analytics Workspace',
  description:
    'Monitor app store link directions, compare Apple App Store versus Google Play redirect counts, and inspect live click telemetry logs in Duo Link.',
  alternates: {
    canonical: '/workspace',
  },
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: 'Analytics Workspace | Duo Link',
    description:
      'Monitor app store link directions, compare Apple App Store versus Google Play redirect counts, and inspect live click telemetry logs.',
    url: '/workspace',
  },
};

export default function WorkspacePage() {
  return <AnalyticsWorkspaceClient />;
}
