'use client';

import { useEffect, useState, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Smartphone,
  Play,
  Monitor,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { ParticleMeshCanvas } from './ParticleMeshCanvas';
import { WinterAtmosphere } from './WinterAtmosphere';
import { SantaHatBadge } from './SantaHatBadge';
import { DuoLinkAppIcon, DuoLinkLogo } from './BrandAsset';
import { SiteFooter } from './SiteFooter';
import { UserWelcomeStrip } from './UserWelcomeStrip';
import { AnimatedCounter } from './AnimatedCounter';
import { useFirebaseAuth } from './FirebaseProvider';
import {
  DevicePlatform,
  DuoLinkRecord,
  findPresetBySlug,
  sanitizeSlug,
} from '@/lib/presets';
import { getPublicLink, recordRoutingHit } from '@/lib/linksService';
import {
  APPLE_STORE_HOSTS,
  GOOGLE_PLAY_HOSTS,
  sanitizeExternalUrl,
} from '@/lib/security';

const emptySubscribe = () => () => {};

function detectPlatform(): DevicePlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

interface RouteResolveState {
  slug: string;
  linkRecord: DuoLinkRecord | null;
  isPresetFallback: boolean;
  notFound: boolean;
  latencyMs: number;
}

export function LiveRouteClient({ slug }: { slug: string }) {
  const { user, authReady } = useFirebaseAuth();
  const clean = sanitizeSlug(slug);

  const detectedPlatform = useSyncExternalStore<DevicePlatform>(
    emptySubscribe,
    detectPlatform,
    () => 'desktop'
  );
  const [manualView, setManualView] = useState<DevicePlatform | null>(null);
  const selectedView = manualView ?? detectedPlatform;

  const [resolved, setResolved] = useState<RouteResolveState | null>(null);
  const [copied, setCopied] = useState(false);
  const loggedRef = useRef(false);

  const loading = !resolved || resolved.slug !== clean;
  const linkRecord = !loading ? resolved.linkRecord : null;
  const isPresetFallback = !loading ? resolved.isPresetFallback : false;
  const notFound = !loading ? resolved.notFound : false;
  const latencyMs = !loading ? resolved.latencyMs : 110;

  useEffect(() => {
    let cancelled = false;
    const t0 = performance.now();

    getPublicLink(clean)
      .then((found) => {
        if (cancelled) return;
        const elapsed = Math.max(24, Math.round(performance.now() - t0));

        if (found) {
          setResolved({
            slug: clean,
            linkRecord: found,
            isPresetFallback: false,
            notFound: false,
            latencyMs: elapsed,
          });
          return;
        }

        // Fall back to built-in studio presets so /l/starfall, /l/pixel-drift, /l/lumen always route cleanly
        const preset = findPresetBySlug(clean);
        if (preset) {
          setResolved({
            slug: clean,
            linkRecord: {
              slug: preset.slug,
              appName: preset.appName,
              iosUrl: preset.iosUrl,
              androidUrl: preset.androidUrl,
              fallbackUrl: preset.fallbackUrl,
              status: 'published',
              ownerId: 'preset',
              ownerName: 'Duo Link Studio',
              iosClicks: 0,
              androidClicks: 0,
              desktopClicks: 0,
              avgLatencyMs: preset.previewLatencyMs,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            },
            isPresetFallback: true,
            notFound: false,
            latencyMs: elapsed,
          });
          return;
        }

        setResolved({
          slug: clean,
          linkRecord: null,
          isPresetFallback: false,
          notFound: true,
          latencyMs: elapsed,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setResolved({
            slug: clean,
            linkRecord: null,
            isPresetFallback: false,
            notFound: true,
            latencyMs: 110,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clean]);

  // If the signed-in owner visits their own live published link, record a real atomic routing hit once
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !linkRecord ||
      isPresetFallback ||
      loggedRef.current ||
      linkRecord.ownerId !== user.uid
    ) {
      return;
    }
    loggedRef.current = true;
    const target =
      detectedPlatform === 'ios'
        ? linkRecord.iosUrl
        : detectedPlatform === 'android'
        ? linkRecord.androidUrl
        : typeof window !== 'undefined'
        ? window.location.href
        : `https://duolink.to/${linkRecord.slug}`;

    void recordRoutingHit(linkRecord, detectedPlatform, target, latencyMs).catch(() => {});
  }, [authReady, user, linkRecord, isPresetFallback, detectedPlatform, latencyMs]);

  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/l/${clean}`
      : `https://duolink.to/${clean}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="relative min-h-screen bg-hex-canvas flex flex-col overflow-x-hidden">
      <WinterAtmosphere />
      <ParticleMeshCanvas />

      <header className="w-full px-6 pt-6 flex justify-center sticky top-0 z-40">
        <div className="relative hyper-island rounded-full px-5 py-2.5 flex items-center justify-between gap-6">
          <SantaHatBadge />
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <DuoLinkLogo />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/workspace"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full glass-subcard px-3.5 py-1.5 font-body text-label-xs text-mint-signal hover:border-glass-border-bright transition-colors whitespace-nowrap"
            >
              <span>Workspace</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full glass-subcard px-3.5 py-1.5 font-body text-label-xs text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Builder</span>
            </Link>
          </div>
        </div>
      </header>

      <UserWelcomeStrip
        currentPage="route"
        pageContext={`Live smart route · duolink.to/${clean}`}
      />

      <main className="relative z-20 flex-1 w-full max-w-2xl mx-auto px-6 py-10 flex items-center justify-center">
        {loading ? (
          <div className="hud-edge glass-panel rounded-xl p-10 w-full flex flex-col items-center gap-4 text-center">
            <Loader2 className="w-8 h-8 text-mint-signal animate-spin" aria-hidden="true" />
            <p className="font-mono text-mono-md text-ink-secondary">
              Resolving route for duolink.to/{clean}...
            </p>
          </div>
        ) : notFound || !linkRecord ? (
          <div className="hud-edge glass-panel rounded-xl p-8 w-full flex flex-col items-center gap-5 text-center">
            <div className="w-12 h-12 rounded-sm bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-300">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display uppercase text-headline-panel text-ink-primary">
                Duo Link Not Found
              </h1>
              <p className="font-body text-body-lead text-ink-secondary">
                No published route exists yet for{' '}
                <span className="font-mono text-neon-cyan">duolink.to/{clean}</span>.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-6 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity"
            >
              <span>Claim this slug in Builder</span>
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
            className="hud-edge snow-cap-card glass-panel rounded-xl p-6 sm:p-8 w-full flex flex-col gap-6"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-glass-border">
              <div className="flex items-center gap-3.5">
                <DuoLinkAppIcon className="w-12 h-12" />
                <div className="flex flex-col">
                  <span className="font-body text-label-xs text-mint-signal">
                    {isPresetFallback ? 'Studio Preset Live Route' : 'Verified Live Duo Link'}
                  </span>
                  <h1 className="font-display uppercase text-headline-panel text-ink-primary">
                    {linkRecord.appName}
                  </h1>
                  <span className="font-mono text-mono-sm text-neon-cyan">
                    duolink.to/{linkRecord.slug}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-mint-signal tabular-nums">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  <AnimatedCounter value={latencyMs} suffix="ms" />
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-full glass-subcard px-3.5 py-1.5 font-body text-label-xs text-ink-primary hover:border-glass-border-bright transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-mint-signal" aria-hidden="true" />
                      <span className="text-mint-signal">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy route</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Detected Device + Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-body text-body-sm text-ink-secondary">
                Detected visitor platform:{' '}
                <strong className="text-ink-primary uppercase font-mono text-mono-sm">
                  {detectedPlatform}
                </strong>
              </span>
              <div
                className="inline-flex rounded-full bg-glass-input border border-glass-border p-1 gap-1"
                role="tablist"
                aria-label="Preview destination view"
              >
                {(['ios', 'android', 'desktop'] as DevicePlatform[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={selectedView === mode}
                    onClick={() => setManualView(mode)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-body text-label-xs transition-colors ${
                      selectedView === mode
                        ? 'bg-pill-light text-pill-dark'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {mode === 'ios' && <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />}
                    {mode === 'android' && <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                    {mode === 'desktop' && <Monitor className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{mode === 'ios' ? 'iOS' : mode === 'android' ? 'Android' : 'Desktop'}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Route Card */}
            <div className="hud-edge-sm glass-phone-frame rounded-lg p-5 flex flex-col sm:flex-row items-center gap-6">
              {selectedView === 'desktop' && (
                <div className="bg-white p-3 rounded-md shrink-0 shadow-lg">
                  <QRCodeSVG value={currentUrl} size={132} level="M" />
                </div>
              )}

              <div className="flex flex-col gap-3 flex-1 min-w-0 text-center sm:text-left">
                <span className="font-body text-label-xs text-mint-signal">
                  {selectedView === 'ios'
                    ? 'iOS Direct Store Handoff'
                    : selectedView === 'android'
                    ? 'Android Direct Play Handoff'
                    : 'Scan QR on Mobile or Pick Your Store'}
                </span>
                <h2 className="font-display uppercase text-title-card text-ink-primary">
                  {selectedView === 'ios'
                    ? `Install ${linkRecord.appName} on Apple App Store`
                    : selectedView === 'android'
                    ? `Install ${linkRecord.appName} on Google Play`
                    : `Download ${linkRecord.appName} on iOS or Android`}
                </h2>
                <p className="font-mono text-mono-sm text-neon-cyan break-all">
                  {selectedView === 'ios'
                    ? linkRecord.iosUrl
                    : selectedView === 'android'
                    ? linkRecord.androidUrl
                    : currentUrl}
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
                  {(selectedView === 'ios' || selectedView === 'desktop') &&
                    (() => {
                      const safeIosHref = sanitizeExternalUrl(
                        linkRecord.iosUrl,
                        APPLE_STORE_HOSTS
                      );
                      if (!safeIosHref) return null;
                      return (
                        <a
                          href={safeIosHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap"
                        >
                          <Smartphone className="w-4 h-4" aria-hidden="true" />
                          <span>Apple App Store</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      );
                    })()}
                  {(selectedView === 'android' || selectedView === 'desktop') &&
                    (() => {
                      const safeAndroidHref = sanitizeExternalUrl(
                        linkRecord.androidUrl,
                        GOOGLE_PLAY_HOSTS
                      );
                      if (!safeAndroidHref) return null;
                      return (
                        <a
                          href={safeAndroidHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`snow-cap-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-body text-label-md transition-colors whitespace-nowrap ${
                            selectedView === 'android'
                              ? 'bg-pill-light text-pill-dark hover:opacity-95'
                              : 'glass-subcard text-ink-primary hover:border-glass-border-bright'
                          }`}
                        >
                          <Play className="w-4 h-4" aria-hidden="true" />
                          <span>Google Play</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      );
                    })()}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
