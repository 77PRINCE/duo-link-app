'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Smartphone,
  Play,
  Monitor,
  QrCode,
  Edit3,
  Activity,
  Search,
  Layers,
  Zap,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import {
  ClickEventRecord,
  DevicePlatform,
  DuoLinkRecord,
  PRESET_ORDER,
  STUDIO_PRESETS,
} from '@/lib/presets';
import { AnimatedCounter } from './AnimatedCounter';

interface WorkspaceSectionProps {
  isSignedIn: boolean;
  userName: string;
  links: DuoLinkRecord[];
  loadingLinks: boolean;
  selectedSlugForLog: string | null;
  clickEvents: ClickEventRecord[];
  loadingClicks: boolean;
  simulatingHit: string | null;
  onSelectLinkForLog: (slug: string) => void;
  onEditLink: (link: DuoLinkRecord) => void;
  onCopyLiveLink: (slug: string) => void;
  onDeleteLink: (slug: string) => Promise<void>;
  onSimulateHit: (link: DuoLinkRecord, platform: DevicePlatform) => Promise<void>;
  onOpenSignIn: () => void;
}

export function WorkspaceSection({
  isSignedIn,
  userName,
  links,
  loadingLinks,
  selectedSlugForLog,
  clickEvents,
  loadingClicks,
  simulatingHit,
  onSelectLinkForLog,
  onEditLink,
  onCopyLiveLink,
  onDeleteLink,
  onSimulateHit,
  onOpenSignIn,
}: WorkspaceSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [qrSlug, setQrSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.slug.toLowerCase().includes(q) ||
        item.appName.toLowerCase().includes(q) ||
        item.iosUrl.toLowerCase().includes(q) ||
        item.androidUrl.toLowerCase().includes(q)
      );
    });
  }, [links, searchQuery, statusFilter]);

  const totals = useMemo(() => {
    return links.reduce(
      (acc, l) => {
        acc.ios += l.iosClicks;
        acc.android += l.androidClicks;
        acc.desktop += l.desktopClicks;
        return acc;
      },
      { ios: 0, android: 0, desktop: 0 }
    );
  }, [links]);

  const totalClicks = totals.ios + totals.android + totals.desktop;
  const liveOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://duolink.to';

  const handleCopy = (slug: string) => {
    onCopyLiveLink(slug);
    setCopiedSlug(slug);
    window.setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 2000);
  };

  const handleConfirmDelete = async (slug: string) => {
    setDeletingSlug(slug);
    try {
      await onDeleteLink(slug);
    } finally {
      setDeletingSlug(null);
      setConfirmDeleteSlug(null);
    }
  };

  return (
    <section
      id="workspace"
      aria-labelledby="workspace-heading"
      className="relative z-20 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pb-24"
    >
      <div className="hud-edge snow-cap-card glass-panel rounded-xl p-6 sm:p-8 flex flex-col gap-6">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-glass-border">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-body text-label-xs text-mint-signal">
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>
                {isSignedIn ? `${userName} Studio Workspace` : 'Live Routing Directory & Telemetry'}
              </span>
            </div>
            <h2
              id="workspace-heading"
              className="font-display uppercase text-headline-panel text-ink-primary"
            >
              {isSignedIn ? 'Your Saved Duo Links & Click Telemetry' : 'Test Live Routes or Unlock Your Workspace'}
            </h2>
            <p className="font-body text-body-sm text-ink-muted max-w-2xl">
              {isSignedIn
                ? 'Every published link has a live smart-routing URL (/l/slug) with automatic iOS, Android, and desktop QR detection plus atomic click telemetry.'
                : 'Open any studio preset live routing page right now, or sign in with Google to claim custom slugs and track iOS vs. Android redirect analytics.'}
            </p>
          </div>

          {isSignedIn ? (
            <div className="flex flex-wrap items-center gap-5 font-mono text-mono-sm tabular-nums">
              <div className="flex flex-col">
                <span className="font-body text-label-xs text-ink-muted">Active links</span>
                <span className="text-ink-primary font-bold text-base">
                  <AnimatedCounter value={links.length} formatLocale />
                </span>
              </div>
              <div className="h-7 w-px bg-glass-border" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="font-body text-label-xs text-ink-muted">Recorded hits</span>
                <span className="text-mint-signal font-bold text-base">
                  <AnimatedCounter value={totalClicks} formatLocale />
                </span>
              </div>
              <div className="h-7 w-px bg-glass-border" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="font-body text-label-xs text-ink-muted">iOS / Play / Web</span>
                <span className="text-neon-cyan font-bold text-base">
                  <AnimatedCounter value={totals.ios} formatLocale /> /{' '}
                  <AnimatedCounter value={totals.android} formatLocale /> /{' '}
                  <AnimatedCounter value={totals.desktop} formatLocale />
                </span>
              </div>
              <Link
                href="/workspace"
                className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>Open Full Analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Sign in to save links</span>
            </button>
          )}
        </div>

        {/* Guest Showcase of Live Preset Routes */}
        {!isSignedIn ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRESET_ORDER.map((key) => {
              const preset = STUDIO_PRESETS[key];
              return (
                <div
                  key={preset.key}
                  className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-5 flex flex-col justify-between gap-4 hover:border-glass-border-bright transition-colors"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display uppercase text-title-card text-ink-primary">
                        {preset.appName}
                      </span>
                      <span className="font-mono text-mono-sm text-mint-signal tabular-nums">
                        {preset.previewLatencyMs}ms
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-neon-cyan truncate">
                      duolink.to/{preset.slug}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-mono-sm text-ink-muted tabular-nums pt-1">
                      <span>{preset.previewIosPct}% iOS</span>
                      <span aria-hidden="true">·</span>
                      <span>{preset.previewAndroidPct}% Play</span>
                      <span aria-hidden="true">·</span>
                      <span>{100 - preset.previewIosPct - preset.previewAndroidPct}% Desktop</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-glass-border">
                    <Link
                      href={`/l/${preset.slug}`}
                      className="inline-flex items-center gap-1.5 font-body text-label-xs text-ink-primary hover:text-mint-signal transition-colors whitespace-nowrap"
                    >
                      <span>Open live router</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopy(preset.slug)}
                      className="inline-flex items-center gap-1.5 font-body text-label-xs text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap"
                    >
                      {copiedSlug === preset.slug ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-mint-signal" aria-hidden="true" />
                          <span className="text-mint-signal">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Signed-in Workspace Grid: Saved Links + Click Telemetry Log */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Links List Column */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* Filter & Search Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search
                    className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by slug or app name..."
                    aria-label="Filter saved links"
                    className="w-full rounded-sm bg-glass-input border border-glass-border pl-9 pr-3 py-2 font-body text-body-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none"
                  />
                </div>

                <div
                  className="inline-flex rounded-full bg-glass-input border border-glass-border p-1 gap-1"
                  role="tablist"
                  aria-label="Filter link status"
                >
                  {(['all', 'published', 'draft'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === status}
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-full px-3 py-1 font-body text-label-xs capitalize transition-colors whitespace-nowrap ${
                        statusFilter === status
                          ? 'bg-pill-light text-pill-dark'
                          : 'text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Loading / Empty / Populated States */}
              {loadingLinks ? (
                <div className="flex flex-col gap-3">
                  {[1, 2].map((i) => (
                    <div
                      key={i}
                      className="glass-subcard rounded-md p-4 h-28 animate-pulse border border-glass-border"
                    />
                  ))}
                </div>
              ) : filteredLinks.length === 0 ? (
                <div className="glass-subcard rounded-md p-8 flex flex-col items-center text-center gap-3">
                  <Layers className="w-8 h-8 text-ink-muted" aria-hidden="true" />
                  <h3 className="font-display uppercase text-title-card text-ink-primary">
                    {links.length === 0 ? 'No saved Duo Links yet' : 'No matching links found'}
                  </h3>
                  <p className="font-body text-body-sm text-ink-muted max-w-sm">
                    {links.length === 0
                      ? 'Configure a slug and store URLs under Build a link and see it live above, then click Publish & copy or Save to workspace.'
                      : 'Try clearing your search filter or switching between Published and Draft tabs.'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filteredLinks.map((link) => {
                    const hits = link.iosClicks + link.androidClicks + link.desktopClicks;
                    const isSelected = selectedSlugForLog === link.slug;
                    const liveUrl = `${liveOrigin}/l/${link.slug}`;

                    return (
                      <article
                        key={link.slug}
                        className={`hud-edge-sm snow-cap-card glass-subcard rounded-md p-4 flex flex-col gap-3 transition-colors ${
                          isSelected
                            ? 'border-neon-cyan/60'
                            : 'hover:border-glass-border-bright'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex flex-col gap-0.5 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => onSelectLinkForLog(link.slug)}
                                className="font-display uppercase text-title-card text-ink-primary hover:text-mint-signal transition-colors text-left"
                              >
                                {link.appName}
                              </button>
                              <span
                                className={`font-mono text-mono-sm ${
                                  link.status === 'published'
                                    ? 'text-mint-signal'
                                    : 'text-amber-300'
                                }`}
                              >
                                {link.status === 'published' ? 'Published' : 'Draft'}
                              </span>
                            </div>
                            <span className="font-mono text-mono-sm text-neon-cyan truncate">
                              duolink.to/{link.slug}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onEditLink(link)}
                              title="Load into builder"
                              className="inline-flex items-center gap-1 rounded-full glass-subcard px-3 py-1.5 font-body text-label-xs text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(link.slug)}
                              title="Copy live routing URL"
                              className="inline-flex items-center gap-1 rounded-full glass-subcard px-3 py-1.5 font-body text-label-xs text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap"
                            >
                              {copiedSlug === link.slug ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-mint-signal" aria-hidden="true" />
                                  <span className="text-mint-signal">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setQrSlug(qrSlug === link.slug ? null : link.slug)}
                              title="Toggle QR code"
                              aria-label={`Toggle QR code for ${link.slug}`}
                              className="inline-flex items-center justify-center rounded-full glass-subcard p-1.5 text-ink-secondary hover:text-ink-primary transition-colors"
                            >
                              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <Link
                              href={`/l/${link.slug}`}
                              title="Open live routing page"
                              className="inline-flex items-center gap-1 rounded-full bg-pill-light text-pill-dark px-3 py-1.5 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>

                        {/* Inline QR preview when toggled */}
                        {qrSlug === link.slug && (
                          <div className="rounded-sm bg-glass-input border border-glass-border p-3.5 flex flex-wrap items-center gap-4">
                            <div className="bg-white p-2 rounded-sm shrink-0">
                              <QRCodeSVG value={liveUrl} size={84} level="M" />
                            </div>
                            <div className="flex flex-col gap-1 min-w-0 flex-1">
                              <span className="font-body text-label-xs text-ink-primary">
                                Live Scannable QR Route
                              </span>
                              <span className="font-mono text-mono-sm text-neon-cyan break-all">
                                {liveUrl}
                              </span>
                              <span className="font-body text-label-xs text-ink-muted">
                                Scan with iOS or Android to jump straight to the matching app store.
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Metrics + Simulate Real Click Telemetry Controls */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-glass-border">
                          <div className="flex items-center gap-2 font-mono text-mono-sm text-ink-muted tabular-nums">
                            <span className="text-ink-primary">
                              <AnimatedCounter value={hits} suffix=" hits" formatLocale />
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              <AnimatedCounter value={link.iosClicks} suffix=" iOS" formatLocale />
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              <AnimatedCounter value={link.androidClicks} suffix=" Play" formatLocale />
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              <AnimatedCounter value={link.desktopClicks} suffix=" Web" formatLocale />
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-mint-signal">
                              <AnimatedCounter value={link.avgLatencyMs} suffix="ms" />
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-body text-label-xs text-ink-muted mr-1">
                              Log test hit:
                            </span>
                            {(['ios', 'android', 'desktop'] as DevicePlatform[]).map((platform) => {
                              const hitKey = `${link.slug}:${platform}`;
                              const busy = simulatingHit === hitKey;
                              return (
                                <button
                                  key={platform}
                                  type="button"
                                  disabled={Boolean(simulatingHit)}
                                  onClick={() => onSimulateHit(link, platform)}
                                  className="inline-flex items-center gap-1 rounded-sm bg-glass-input border border-glass-border px-2.5 py-1 font-mono text-mono-sm text-ink-secondary hover:border-neon-cyan hover:text-ink-primary transition-colors disabled:opacity-50"
                                >
                                  {platform === 'ios' && (
                                    <Smartphone className="w-3 h-3 text-mint-signal" aria-hidden="true" />
                                  )}
                                  {platform === 'android' && (
                                    <Play className="w-3 h-3 text-neon-cyan" aria-hidden="true" />
                                  )}
                                  {platform === 'desktop' && (
                                    <Monitor className="w-3 h-3 text-neon-violet" aria-hidden="true" />
                                  )}
                                  <span>{busy ? '...' : platform === 'ios' ? 'iOS' : platform === 'android' ? 'Play' : 'Web'}</span>
                                </button>
                              );
                            })}

                            {confirmDeleteSlug === link.slug ? (
                              <div className="inline-flex items-center gap-1 ml-1">
                                <button
                                  type="button"
                                  disabled={deletingSlug === link.slug}
                                  onClick={() => handleConfirmDelete(link.slug)}
                                  className="rounded-sm bg-rose-500/20 border border-rose-400/50 px-2.5 py-1 font-body text-label-xs text-rose-200 hover:bg-rose-500/30 transition-colors"
                                >
                                  {deletingSlug === link.slug ? 'Deleting...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSlug(null)}
                                  className="rounded-sm bg-glass-input border border-glass-border px-2 py-1 font-body text-label-xs text-ink-muted hover:text-ink-primary"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSlug(link.slug)}
                                aria-label={`Delete ${link.slug}`}
                                className="inline-flex items-center justify-center rounded-sm bg-glass-input border border-glass-border p-1.5 text-ink-muted hover:text-rose-300 hover:border-rose-400/40 transition-colors ml-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Live Routing Event Telemetry Log */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-5 flex flex-col gap-4 h-full">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-glass-border">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-mint-signal" aria-hidden="true" />
                    <h3 className="font-display uppercase text-title-card text-ink-primary">
                      Route Telemetry Feed
                    </h3>
                  </div>
                  {selectedSlugForLog && (
                    <span className="font-mono text-mono-sm text-neon-cyan truncate">
                      /{selectedSlugForLog}
                    </span>
                  )}
                </div>

                {!selectedSlugForLog ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-2">
                    <Zap className="w-6 h-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-body text-body-sm text-ink-muted max-w-xs">
                      Publish a link or select one from your workspace to inspect live routing hits.
                    </p>
                  </div>
                ) : loadingClicks ? (
                  <div className="flex flex-col gap-2.5">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-14 rounded-sm bg-glass-input/70 border border-glass-border animate-pulse"
                      />
                    ))}
                  </div>
                ) : clickEvents.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-2">
                    <Activity className="w-6 h-6 text-ink-muted" aria-hidden="true" />
                    <p className="font-body text-body-sm text-ink-secondary">
                      No routing hits recorded for <span className="font-mono text-neon-cyan">/{selectedSlugForLog}</span> yet.
                    </p>
                    <p className="font-body text-label-xs text-ink-muted max-w-xs">
                      Use the iOS, Play, or Web buttons on the left or open the live router page to log real Firestore telemetry.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {clickEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-sm bg-glass-input border border-glass-border p-3 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-body text-label-xs text-ink-primary">
                            {ev.platform === 'ios' && (
                              <Smartphone className="w-3.5 h-3.5 text-mint-signal" aria-hidden="true" />
                            )}
                            {ev.platform === 'android' && (
                              <Play className="w-3.5 h-3.5 text-neon-cyan" aria-hidden="true" />
                            )}
                            {ev.platform === 'desktop' && (
                              <Monitor className="w-3.5 h-3.5 text-neon-violet" aria-hidden="true" />
                            )}
                            <span className="capitalize">
                              {ev.platform === 'ios'
                                ? 'iOS App Store'
                                : ev.platform === 'android'
                                ? 'Google Play'
                                : 'Desktop Fallback'}
                            </span>
                          </span>
                          <span className="font-mono text-mono-sm text-mint-signal tabular-nums">
                            {ev.latencyMs}ms
                          </span>
                        </div>
                        <p className="font-mono text-mono-sm text-ink-muted truncate">
                          {ev.targetUrl}
                        </p>
                        <span className="font-mono text-[11px] text-ink-muted/80 tabular-nums">
                          {new Date(ev.createdAtMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
