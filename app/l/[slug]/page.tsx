import type { Metadata } from 'next';
import { LiveRouteClient } from '@/components/LiveRouteClient';
import { deriveAppNameFromSlug, findPresetBySlug, sanitizeSlug } from '@/lib/presets';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const clean = sanitizeSlug(slug) || 'app';
  const preset = findPresetBySlug(clean);
  const appName = preset?.appName || deriveAppNameFromSlug(clean);

  const title = `${appName} — Download for iOS & Android`;
  const description = `Open ${appName} directly on the Apple App Store or Google Play, or scan the Duo Link QR code from desktop.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/l/${clean}`,
    },
    robots: {
      index: Boolean(preset),
      follow: true,
    },
    openGraph: {
      title: `${title} | Duo Link`,
      description,
      url: `/l/${clean}`,
    },
  };
}

export default async function LiveRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <LiveRouteClient slug={slug} />;
}
