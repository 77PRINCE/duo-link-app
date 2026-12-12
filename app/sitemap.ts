import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/siteUrl';
import { PRESET_ORDER, STUDIO_PRESETS } from '@/lib/presets';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];

  const presetRoutes: MetadataRoute.Sitemap = PRESET_ORDER.map((key) => ({
    url: `${baseUrl}/l/${STUDIO_PRESETS[key].slug}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...presetRoutes];
}
