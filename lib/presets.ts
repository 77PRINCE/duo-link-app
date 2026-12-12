export type DevicePlatform = 'ios' | 'android' | 'desktop';
export type LinkStatus = 'draft' | 'published';
export type PresetKey = 'starfall' | 'pixel' | 'lumen';

export interface StudioPreset {
  key: PresetKey;
  label: string;
  appName: string;
  slug: string;
  iosUrl: string;
  androidUrl: string;
  fallbackUrl: string;
  previewIosPct: number;
  previewAndroidPct: number;
  previewBars: number[];
  previewLatencyMs: number;
  previewUptimePct: number;
}

export interface DuoLinkRecord {
  slug: string;
  appName: string;
  iosUrl: string;
  androidUrl: string;
  fallbackUrl: string;
  status: LinkStatus;
  ownerId: string;
  ownerName: string;
  iosClicks: number;
  androidClicks: number;
  desktopClicks: number;
  avgLatencyMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ClickEventRecord {
  id: string;
  slug: string;
  ownerId: string;
  platform: DevicePlatform;
  latencyMs: number;
  targetUrl: string;
  createdAtMs: number;
}

export const DUO_LINK_ASSETS = {
  logoUrl:
    'https://lh3.googleusercontent.com/aida/ALJJyrDPZpYW0yW0zZRlDqpJTUiJTG1ISRwyQuceX46p7IA_3LY0afN3sio2J9IrTjbOIyIQAnv7NDBJe5anFXslES-uPV1Prgk4El5pdpzVCnoKhVTww2A08EeSJ3WvTiLTQdjapmGEA87fnYVb9soV9Y7VDnlC_giRi7ja-YzWbhzwE7sStD9uVBVB9j7OrvG6fLn-3qw5v7S-EfsGMpu9n0n72AMTeR1YPz0ON3eivHejHD4F0n5XFmUlZdnV',
  iconUrl:
    'https://lh3.googleusercontent.com/aida/ALJJyrD61mQ9zoi_zbrfmoiODeo60gZAGh-UQU2yxO6oLGmA4WvHnqjYcvL9HCc1xywbVbR5ya66_KZoKtfrSXoWyGOKTM2xz-m24pF7kb88COcmQ35yCjv-Y-t9CBLikAU92mwxFeeQqXlXgvJV27iFmHAzwx_GRHMSUe-b-TqLRosZOavhB8GadbA7dBIYFmspH-CNHxCI3zsBkeNaxRb94zMXyREXmMkeVuVFXprlPWukJ6XufUGTdskOl8ig',
};

export const PRESET_ORDER: PresetKey[] = ['starfall', 'pixel', 'lumen'];

export const STUDIO_PRESETS: Record<PresetKey, StudioPreset> = {
  starfall: {
    key: 'starfall',
    label: 'Starfall Tactics',
    appName: 'Starfall Tactics',
    slug: 'starfall',
    iosUrl: 'https://apps.apple.com/app/starfall-tactics/id984120',
    androidUrl: 'https://play.google.com/store/apps/details?id=com.starfall.tactics',
    fallbackUrl: '',
    previewIosPct: 54,
    previewAndroidPct: 39,
    previewBars: [42, 67, 92, 75, 50],
    previewLatencyMs: 110,
    previewUptimePct: 98,
  },
  pixel: {
    key: 'pixel',
    label: 'Pixel Drift',
    appName: 'Pixel Drift Arcade',
    slug: 'pixel-drift',
    iosUrl: 'https://apps.apple.com/app/pixel-drift-arcade/id551902',
    androidUrl: 'https://play.google.com/store/apps/details?id=io.pixeldrift.racer',
    fallbackUrl: '',
    previewIosPct: 48,
    previewAndroidPct: 46,
    previewBars: [55, 80, 74, 90, 62],
    previewLatencyMs: 96,
    previewUptimePct: 99,
  },
  lumen: {
    key: 'lumen',
    label: 'Lumen Notes',
    appName: 'Lumen Notes',
    slug: 'lumen',
    iosUrl: 'https://apps.apple.com/app/lumen-notes/id774011',
    androidUrl: 'https://play.google.com/store/apps/details?id=app.lumennotes.md',
    fallbackUrl: '',
    previewIosPct: 62,
    previewAndroidPct: 31,
    previewBars: [48, 72, 96, 60, 44],
    previewLatencyMs: 104,
    previewUptimePct: 98,
  },
};

export const RESERVED_SLUGS = ['app', 'admin', 'google', 'apple', 'test', 'api', 'login'];

// Verbatim patterns & bounds synchronized with firebase-blueprint.json & firestore.rules
export const SLUG_REGEX = /^[a-z0-9][a-z0-9_-]{0,48}[a-z0-9]$/;
export const IOS_URL_REGEX = /^https:\/\/(apps|itunes)\.apple\.com\/.+$/i;
export const ANDROID_URL_REGEX = /^https:\/\/play\.google\.com\/store\/apps\/.+$/i;
export const FALLBACK_URL_REGEX = /^https:\/\/.+$/i;

export const MAX_SLUG_LEN = 50;
export const MAX_APP_NAME_LEN = 80;
export const MAX_URL_LEN = 500;
export const MAX_OWNER_NAME_LEN = 100;

export function sanitizeSlug(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, MAX_SLUG_LEN);
  return cleaned;
}

export function isValidSlugFormat(slug: string): boolean {
  return (
    slug.length >= 2 &&
    slug.length <= MAX_SLUG_LEN &&
    SLUG_REGEX.test(slug) &&
    !RESERVED_SLUGS.includes(slug)
  );
}

export function isValidIosUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.length >= 24 && trimmed.length <= MAX_URL_LEN && IOS_URL_REGEX.test(trimmed);
}

export function isValidAndroidUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.length >= 36 && trimmed.length <= MAX_URL_LEN && ANDROID_URL_REGEX.test(trimmed);
}

export function deriveAppNameFromSlug(slug: string): string {
  const presetMatch = Object.values(STUDIO_PRESETS).find((p) => p.slug === slug);
  if (presetMatch) return presetMatch.appName;
  const formatted = slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return (formatted || 'My Mobile App').slice(0, MAX_APP_NAME_LEN);
}

export function findPresetBySlug(slug: string): StudioPreset | undefined {
  return Object.values(STUDIO_PRESETS).find((preset) => preset.slug === slug);
}
