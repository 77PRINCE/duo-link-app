const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strips NUL bytes and unsafe ASCII control characters while bounding length.
 */
export function sanitizeTextInput(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_REGEX, '').trim().slice(0, maxLen);
}

/**
 * Strictly validates an external navigation URL before placing it in href/src.
 * Blocks javascript:, data:, vbscript:, file:, and embedded credentials.
 */
export function sanitizeExternalUrl(
  rawUrl: string | null | undefined,
  allowedHosts?: readonly string[]
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.replace(CONTROL_CHARS_REGEX, '').trim();
  if (!trimmed || trimmed.length > 500) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase();
  if (!host) return null;

  if (allowedHosts && allowedHosts.length > 0) {
    const allowed = allowedHosts.some(
      (allowedHost) => host === allowedHost || host.endsWith(`.${allowedHost}`)
    );
    if (!allowed) return null;
  }

  return parsed.toString();
}

export const APPLE_STORE_HOSTS = ['apps.apple.com', 'itunes.apple.com'] as const;
export const GOOGLE_PLAY_HOSTS = ['play.google.com'] as const;

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) when exporting CSV.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '').replace(CONTROL_CHARS_REGEX, '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Checks whether an IPv4 address belongs to loopback, link-local, metadata, or RFC1918 private ranges.
 */
function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p))) return false;
  const nums = parts.map(Number);
  if (nums.some((n) => n < 0 || n > 255)) return true;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Cloud metadata / link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // Carrier-grade NAT
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

/**
 * Server-side SSRF guard for outbound webhook URLs.
 * Allows only public HTTPS endpoints and rejects loopback, link-local, metadata, and private hosts.
 */
export function isSafeWebhookUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return false;

  // Block localhost, local network names, and cloud metadata hostnames
  if (
    host === 'localhost' ||
    host === 'metadata.google.internal' ||
    host === 'metadata' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }

  // Block IPv6 loopback, link-local, unique-local, and mapped IPv4
  if (host.includes(':')) {
    if (
      host === '::1' ||
      host === '::' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:')
    ) {
      return false;
    }
  }

  if (isPrivateIpv4(host)) {
    return false;
  }

  return true;
}
