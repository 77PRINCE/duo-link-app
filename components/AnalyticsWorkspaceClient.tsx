'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Link2,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Rocket,
  Search,
  Smartphone,
  Terminal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';
import { ParticleMeshCanvas } from './ParticleMeshCanvas';
import { WinterAtmosphere } from './WinterAtmosphere';
import { SantaHatBadge } from './SantaHatBadge';
import { DuoLinkLogo } from './BrandAsset';
import { UserWelcomeStrip } from './UserWelcomeStrip';
import { SiteFooter } from './SiteFooter';
import { GoogleAuthModal } from './GoogleAuthModal';
import {
  ClickEventRecord,
  DevicePlatform,
  DuoLinkRecord,
  STUDIO_PRESETS,
  deriveAppNameFromSlug,
  isValidAndroidUrl,
  isValidIosUrl,
  isValidSlugFormat,
  sanitizeSlug,
} from '@/lib/presets';
import {
  deleteDuoLink,
  getRecentWorkspaceClicks,
  recordRoutingHit,
  saveOrPublishLink,
  subscribeToUserLinks,
} from '@/lib/linksService';
import { sanitizeCsvCell } from '@/lib/security';
import { AnimatedCounter } from './AnimatedCounter';

type WorkspaceTab = 'overview' | 'routes' | 'logs';
type TimeWindow = '24h' | '7d' | '30d' | 'all';
type PlatformFilter = 'all' | DevicePlatform;

interface TimeBucket {
  label: string;
  ios: number;
  android: number;
  desktop: number;
  total: number;
}

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

function computeSimulatedLatency(elapsedMs: number): number {
  return Math.max(42, Math.min(180, Math.round(88 + elapsedMs * 8 + Math.random() * 24)));
}

export function AnalyticsWorkspaceClient() {
  const { user, authReady, signingIn, authError, signInWithGoogle, logOut, clearAuthError } =
    useFirebaseAuth();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('7d');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [slugFilter, setSlugFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredBucketIndex, setHoveredBucketIndex] = useState<number | null>(null);
  const [inspectedEvent, setInspectedEvent] = useState<ClickEventRecord | null>(null);

  // Links & Clicks state synced from Firestore
  const uid = user?.uid ?? null;
  const [linksState, setLinksState] = useState<{
    uid: string | null;
    items: DuoLinkRecord[];
  }>({ uid: null, items: [] });

  const [clicksState, setClicksState] = useState<{
    key: string;
    items: ClickEventRecord[];
    loadedAt: number;
  }>(() => ({ key: '', items: [], loadedAt: Date.now() }));
  const [refreshNonce, setRefreshNonce] = useState(0);

  // Interactive UI controls
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [qrSlug, setQrSlug] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [simulatingHit, setSimulatingHit] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  // Inline Quick Create form state
  const [newSlugRaw, setNewSlugRaw] = useState('');
  const [newAppName, setNewAppName] = useState('');
  const [newIosUrl, setNewIosUrl] = useState(STUDIO_PRESETS.starfall.iosUrl);
  const [newAndroidUrl, setNewAndroidUrl] = useState(STUDIO_PRESETS.starfall.androidUrl);
  const [creatingLink, setCreatingLink] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    title: string;
    description: string;
    tone: 'success' | 'error';
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (title: string, description: string, tone: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ title, description, tone });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const userLinks = useMemo(
    () => (authReady && uid && linksState.uid === uid ? linksState.items : []),
    [authReady, uid, linksState]
  );
  const loadingLinks = Boolean(authReady && uid && linksState.uid !== uid);

  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubscribe = subscribeToUserLinks(
      uid,
      (items) => setLinksState({ uid, items }),
      (err) => {
        setLinksState({ uid, items: [] });
        showToast('Workspace sync error', err.message.slice(0, 100), 'error');
      }
    );
    return unsubscribe;
  }, [authReady, uid, showToast]);

  // Deterministic version key so we only refresh aggregated clicks when links change or user clicks Refresh
  const linksFingerprint = useMemo(
    () => userLinks.map((l) => `${l.slug}:${l.updatedAtMs}`).join('|'),
    [userLinks]
  );
  const clicksFetchKey =
    authReady && uid && userLinks.length > 0
      ? `${uid}:${linksFingerprint}:${refreshNonce}`
      : '';

  const allClicks = useMemo(
    () => (clicksFetchKey && clicksState.key === clicksFetchKey ? clicksState.items : []),
    [clicksFetchKey, clicksState]
  );
  const loadingClicks = Boolean(clicksFetchKey && clicksState.key !== clicksFetchKey);

  useEffect(() => {
    if (!authReady || !uid || !clicksFetchKey) return;
    let cancelled = false;
    const slugs = userLinks.map((l) => l.slug);

    getRecentWorkspaceClicks(slugs, uid)
      .then((events) => {
        if (!cancelled) {
          setClicksState({ key: clicksFetchKey, items: events, loadedAt: Date.now() });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setClicksState({ key: clicksFetchKey, items: [], loadedAt: Date.now() });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, clicksFetchKey, userLinks]);

  // Aggregate lifetime redirections directly from Firestore link counters
  const lifetimeTotals = useMemo(() => {
    return userLinks.reduce(
      (acc, link) => {
        acc.ios += link.iosClicks;
        acc.android += link.androidClicks;
        acc.desktop += link.desktopClicks;
        acc.latencySum += link.avgLatencyMs;
        if (link.status === 'published') acc.published += 1;
        return acc;
      },
      { ios: 0, android: 0, desktop: 0, latencySum: 0, published: 0 }
    );
  }, [userLinks]);

  const totalLifetimeRedirects =
    lifetimeTotals.ios + lifetimeTotals.android + lifetimeTotals.desktop;
  const avgLatencyMs =
    userLinks.length > 0
      ? Math.round(lifetimeTotals.latencySum / userLinks.length)
      : 0;

  const anchorNowMs = clicksState.loadedAt;

  // Filtered click events based on time window, platform, slug, and search query
  const filteredEvents = useMemo(() => {
    const cutoff =
      timeWindow === '24h'
        ? anchorNowMs - 24 * HOUR_MS
        : timeWindow === '7d'
        ? anchorNowMs - 7 * DAY_MS
        : timeWindow === '30d'
        ? anchorNowMs - 30 * DAY_MS
        : 0;

    const q = searchQuery.trim().toLowerCase();
    return allClicks.filter((ev) => {
      if (cutoff > 0 && ev.createdAtMs < cutoff) return false;
      if (platformFilter !== 'all' && ev.platform !== platformFilter) return false;
      if (slugFilter !== 'all' && ev.slug !== slugFilter) return false;
      if (
        q &&
        !ev.slug.toLowerCase().includes(q) &&
        !ev.targetUrl.toLowerCase().includes(q) &&
        !ev.platform.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allClicks, anchorNowMs, timeWindow, platformFilter, slugFilter, searchQuery]);

  // Supabase-style time-series bucket aggregation
  const timeSeries = useMemo<TimeBucket[]>(() => {
    const bucketCount = timeWindow === '24h' ? 12 : timeWindow === '7d' ? 7 : 10;
    const spanMs =
      timeWindow === '24h'
        ? 24 * HOUR_MS
        : timeWindow === '7d'
        ? 7 * DAY_MS
        : 30 * DAY_MS;
    const stepMs = spanMs / bucketCount;
    const startMs = anchorNowMs - spanMs;

    const buckets: TimeBucket[] = Array.from({ length: bucketCount }, (_, idx) => {
      const ts = startMs + idx * stepMs + stepMs / 2;
      const d = new Date(ts);
      const label =
        timeWindow === '24h'
          ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return { label, ios: 0, android: 0, desktop: 0, total: 0 };
    });

    for (const ev of filteredEvents) {
      let idx = Math.floor((ev.createdAtMs - startMs) / stepMs);
      if (timeWindow === 'all') {
        idx = Math.max(0, Math.min(bucketCount - 1, idx));
      }
      if (idx >= 0 && idx < bucketCount) {
        buckets[idx][ev.platform] += 1;
        buckets[idx].total += 1;
      }
    }

    return buckets;
  }, [filteredEvents, anchorNowMs, timeWindow]);

  const maxBucketTotal = useMemo(
    () => Math.max(1, ...timeSeries.map((b) => b.total)),
    [timeSeries]
  );

  // Filtered routes table
  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...userLinks]
      .filter((link) => {
        if (!q) return true;
        return (
          link.slug.toLowerCase().includes(q) ||
          link.appName.toLowerCase().includes(q) ||
          link.iosUrl.toLowerCase().includes(q) ||
          link.androidUrl.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          b.iosClicks +
          b.androidClicks +
          b.desktopClicks -
          (a.iosClicks + a.androidClicks + a.desktopClicks)
      );
  }, [userLinks, searchQuery]);

  const liveOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://duolink.to';

  const handleCopySlug = async (slug: string) => {
    const url = `${liveOrigin}/l/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard restriction
    }
    setCopiedSlug(slug);
    showToast('Live route copied', `Copied ${url}`, 'success');
    window.setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 1800);
  };

  const handleSimulateHit = useCallback(
    async (link: DuoLinkRecord, platform: DevicePlatform) => {
      const hitKey = `${link.slug}:${platform}`;
      setSimulatingHit(hitKey);
      const startTime = Date.now();
      const targetUrl =
        platform === 'ios'
          ? link.iosUrl
          : platform === 'android'
          ? link.androidUrl
          : `${liveOrigin}/l/${link.slug}?view=desktop`;
      const latency = computeSimulatedLatency(Date.now() - startTime);

      try {
        await recordRoutingHit(link, platform, targetUrl, latency);
        showToast(
          `Recorded ${platform.toUpperCase()} redirect`,
          `/${link.slug} resolved in ${latency}ms`,
          'success'
        );
      } catch (err) {
        showToast(
          'Telemetry write failed',
          err instanceof Error ? err.message : 'Unable to record redirect.',
          'error'
        );
      } finally {
        setSimulatingHit(null);
      }
    },
    [liveOrigin, showToast]
  );

  const handleDelete = async (slug: string) => {
    setDeletingSlug(slug);
    try {
      await deleteDuoLink(slug);
      showToast('Link deleted', `Removed /${slug} from your workspace`, 'success');
      if (slugFilter === slug) setSlugFilter('all');
    } catch (err) {
      showToast(
        'Delete failed',
        err instanceof Error ? err.message : 'Could not delete link.',
        'error'
      );
    } finally {
      setDeletingSlug(null);
      setConfirmDeleteSlug(null);
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreateError(null);

    const cleanSlug = sanitizeSlug(newSlugRaw);
    if (!isValidSlugFormat(cleanSlug)) {
      setCreateError('Slug must be 2–50 lowercase letters, numbers, or hyphens.');
      return;
    }
    if (!isValidIosUrl(newIosUrl)) {
      setCreateError('Please enter a valid https://apps.apple.com/... URL.');
      return;
    }
    if (!isValidAndroidUrl(newAndroidUrl)) {
      setCreateError('Please enter a valid https://play.google.com/store/apps/... URL.');
      return;
    }

    setCreatingLink(true);
    try {
      const saved = await saveOrPublishLink({
        slug: cleanSlug,
        appName: newAppName.trim() || deriveAppNameFromSlug(cleanSlug),
        iosUrl: newIosUrl.trim(),
        androidUrl: newAndroidUrl.trim(),
        fallbackUrl: '',
        status: 'published',
        ownerId: user.uid,
        ownerName: user.displayName || 'Studio Creator',
      });
      setCreateDrawerOpen(false);
      setNewSlugRaw('');
      setNewAppName('');
      showToast('Smart link published', `duolink.to/${saved.slug} is now live`, 'success');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to publish link.');
    } finally {
      setCreatingLink(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['timestamp_iso', 'slug', 'platform', 'latency_ms', 'target_url'];
    const rows = filteredEvents.map((ev) => [
      sanitizeCsvCell(new Date(ev.createdAtMs).toISOString()),
      sanitizeCsvCell(ev.slug),
      sanitizeCsvCell(ev.platform),
      sanitizeCsvCell(ev.latencyMs),
      sanitizeCsvCell(ev.targetUrl),
    ]);
    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `duo-link-redirects-${timeWindow}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast('CSV exported', `Downloaded ${filteredEvents.length} redirect events`, 'success');
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Studio';
  const iosShare =
    totalLifetimeRedirects > 0
      ? Math.round((lifetimeTotals.ios / totalLifetimeRedirects) * 100)
      : 0;
  const androidShare =
    totalLifetimeRedirects > 0
      ? Math.round((lifetimeTotals.android / totalLifetimeRedirects) * 100)
      : 0;
  const desktopShare =
    totalLifetimeRedirects > 0 ? Math.max(0, 100 - iosShare - androidShare) : 0;

  return (
    <div className="relative min-h-screen bg-hex-canvas flex flex-col overflow-x-hidden">
      <WinterAtmosphere />
      <ParticleMeshCanvas />

      {/* Top Floating Hyper Island Navigation Bar */}
      <header className="w-full px-4 sm:px-6 pt-6 flex justify-center sticky top-0 z-40">
        <div className="relative hyper-island rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 sm:gap-6 lg:gap-8">
          <SantaHatBadge />
          <Link
            href="/"
            className="flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-signal rounded-full shrink-0"
          >
            <DuoLinkLogo />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="py-1 font-body text-label-md text-ink-muted hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Builder
            </Link>
            <Link
              href="/workspace"
              aria-current="page"
              className="relative py-1 font-body text-label-md text-mint-signal border-b-2 border-mint-signal whitespace-nowrap shrink-0"
            >
              Analytics Workspace
            </Link>
            <Link
              href="/contact"
              className="py-1 font-body text-label-md text-ink-muted hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCreateError(null);
                    setCreateDrawerOpen(true);
                  }}
                  className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-3.5 py-1.5 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New Link</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logOut();
                    showToast('Signed out', 'Returned to guest view.', 'success');
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex items-center justify-center rounded-full glass-subcard p-2 text-ink-secondary hover:text-rose-300 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setAuthModalOpen(true);
                }}
                className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-3.5 py-1.5 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-neon-blue shrink-0" aria-hidden="true" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Site-Wide Personalized Welcome Banner */}
      <UserWelcomeStrip
        currentPage="workspace"
        pageContext="Analytics Workspace · Link direction monitoring & click telemetry"
        linksCount={user ? userLinks.length : undefined}
        totalRedirects={user ? totalLifetimeRedirects : undefined}
        onOpenSignIn={() => {
          clearAuthError();
          setAuthModalOpen(true);
        }}
      />

      {/* Main Analytics Workspace Canvas */}
      <main className="relative z-20 flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pt-6 pb-20">
        {!authReady ? (
          <div className="hud-edge snow-cap-card glass-panel rounded-xl p-12 flex flex-col items-center justify-center gap-4 text-center">
            <Loader2 className="w-8 h-8 text-mint-signal animate-spin" aria-hidden="true" />
            <p className="font-mono text-mono-md text-ink-secondary">
              Initializing your Duo Link Analytics Workspace...
            </p>
          </div>
        ) : !user ? (
          /* Signed-Out State: Clean Supabase-Inspired Onboarding Card */
          <div className="hud-edge snow-cap-card glass-panel rounded-xl p-8 sm:p-12 flex flex-col items-center text-center gap-6">
            <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-mint-signal/25 via-neon-cyan/20 to-neon-violet/25 border border-glass-border-bright flex items-center justify-center text-mint-signal">
              <BarChart3 className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2 max-w-xl">
              <h1 className="font-display uppercase text-display-hero-mobile text-ink-primary text-balance">
                Personal Link Redirection Analytics
              </h1>
              <p className="font-body text-body-lead text-ink-secondary text-pretty">
                Sign in with your Google account to unlock your personal studio console—monitor
                iOS App Store vs. Google Play redirection counts, inspect time-series traffic
                charts, and filter live redirect logs.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setAuthModalOpen(true);
                }}
                className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-6 py-3 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
              <Link
                href="/"
                className="snow-cap-btn inline-flex items-center gap-2 rounded-full glass-subcard px-6 py-3 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
              >
                <span>Back to Sandbox Builder</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Signed-In Supabase-Style Analytics Studio */
          <div className="hud-edge snow-cap-card glass-panel rounded-xl overflow-hidden flex flex-col lg:flex-row min-h-[680px]">
            {/* Left Sidebar Rail (248px on desktop) */}
            <aside className="w-full lg:w-[248px] shrink-0 border-b lg:border-b-0 lg:border-r border-glass-border bg-[#0B0E17]/70 p-4 sm:p-5 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-5">
                {/* Project Header */}
                <div className="flex flex-col gap-1 pb-4 border-b border-glass-border">
                  <span className="font-mono text-[11px] text-mint-signal">
                    Personal Studio
                  </span>
                  <h1 className="font-display uppercase text-title-card text-ink-primary truncate">
                    {firstName}&apos;s Analytics
                  </h1>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {lifetimeTotals.published} published · {userLinks.length} total
                  </span>
                </div>

                {/* Navigation Views */}
                <nav
                  aria-label="Workspace sections"
                  className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
                >
                  {(
                    [
                      { id: 'overview', label: 'Traffic Overview', icon: BarChart3 },
                      { id: 'routes', label: 'Link Routes', icon: Layers },
                      { id: 'logs', label: 'Redirect Logs', icon: Terminal },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`inline-flex items-center justify-between gap-2.5 rounded-md px-3 py-2.5 font-body text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                          active
                            ? 'bg-mint-signal/15 text-mint-signal border border-mint-signal/35'
                            : 'text-ink-secondary hover:bg-white/5 hover:text-ink-primary border border-transparent'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </span>
                        {item.id === 'routes' && (
                          <span className="font-mono text-[11px] tabular-nums opacity-80">
                            {userLinks.length}
                          </span>
                        )}
                        {item.id === 'logs' && (
                          <span className="font-mono text-[11px] tabular-nums opacity-80">
                            {filteredEvents.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Quick Filter by Link Slug */}
                {userLinks.length > 0 && (
                  <div className="hidden lg:flex flex-col gap-2 pt-3 border-t border-glass-border">
                    <span className="font-body text-label-xs text-ink-muted">
                      Filter by route
                    </span>
                    <div className="flex flex-col gap-1 max-h-52 overflow-y-auto pr-1">
                      <button
                        type="button"
                        onClick={() => setSlugFilter('all')}
                        className={`flex items-center justify-between rounded-sm px-2.5 py-1.5 font-mono text-[12px] transition-colors text-left ${
                          slugFilter === 'all'
                            ? 'bg-white/10 text-ink-primary'
                            : 'text-ink-muted hover:text-ink-secondary'
                        }`}
                      >
                        <span>All routes</span>
                        <span className="tabular-nums">{totalLifetimeRedirects}</span>
                      </button>
                      {userLinks.map((l) => {
                        const hits = l.iosClicks + l.androidClicks + l.desktopClicks;
                        return (
                          <button
                            key={l.slug}
                            type="button"
                            onClick={() => setSlugFilter(l.slug)}
                            className={`flex items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 font-mono text-[12px] transition-colors text-left ${
                              slugFilter === l.slug
                                ? 'bg-neon-cyan/15 text-neon-cyan'
                                : 'text-ink-muted hover:text-ink-secondary'
                            }`}
                          >
                            <span className="truncate">/{l.slug}</span>
                            <span className="tabular-nums shrink-0">{hits}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Rail Actions */}
              <div className="hidden lg:flex flex-col gap-2 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => {
                    setCreateError(null);
                    setCreateDrawerOpen(true);
                  }}
                  className="snow-cap-btn w-full inline-flex items-center justify-center gap-2 rounded-md bg-pill-light text-pill-dark px-3.5 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Create smart link</span>
                </button>
                <Link
                  href="/"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-glass-border px-3.5 py-2 font-body text-label-xs text-ink-secondary hover:text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
                >
                  <span>Open Visual Builder</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </aside>

            {/* Right Main Content Viewport */}
            <div className="flex-1 min-w-0 p-5 sm:p-7 flex flex-col gap-6">
              {/* Top Breadcrumb & Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-glass-border">
                <div className="flex items-center gap-2 font-mono text-[12px] text-ink-muted min-w-0">
                  <span className="text-ink-secondary truncate">{firstName}&apos;s Workspace</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-mint-signal capitalize">{activeTab}</span>
                  {slugFilter !== 'all' && (
                    <>
                      <span aria-hidden="true">/</span>
                      <span className="text-neon-cyan truncate">/{slugFilter}</span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Time Window Segmented Control */}
                  <div
                    role="tablist"
                    aria-label="Analytics time range"
                    className="inline-flex rounded-md bg-glass-input border border-glass-border p-0.5"
                  >
                    {(['24h', '7d', '30d', 'all'] as TimeWindow[]).map((win) => (
                      <button
                        key={win}
                        type="button"
                        role="tab"
                        aria-selected={timeWindow === win}
                        onClick={() => setTimeWindow(win)}
                        className={`rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase transition-colors whitespace-nowrap ${
                          timeWindow === win
                            ? 'bg-pill-light text-pill-dark font-bold'
                            : 'text-ink-muted hover:text-ink-primary'
                        }`}
                      >
                        {win}
                      </button>
                    ))}
                  </div>

                  {/* Platform Filter */}
                  <div
                    role="tablist"
                    aria-label="Platform filter"
                    className="inline-flex rounded-md bg-glass-input border border-glass-border p-0.5"
                  >
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'ios', label: 'iOS' },
                        { id: 'android', label: 'Play' },
                        { id: 'desktop', label: 'Web' },
                      ] as const
                    ).map((plat) => (
                      <button
                        key={plat.id}
                        type="button"
                        role="tab"
                        aria-selected={platformFilter === plat.id}
                        onClick={() => setPlatformFilter(plat.id)}
                        className={`rounded-sm px-2.5 py-1 font-body text-[12px] transition-colors whitespace-nowrap ${
                          platformFilter === plat.id
                            ? 'bg-mint-signal/20 text-mint-signal font-semibold'
                            : 'text-ink-muted hover:text-ink-primary'
                        }`}
                      >
                        {plat.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRefreshNonce((n) => n + 1)}
                    title="Refresh telemetry"
                    aria-label="Refresh telemetry"
                    className="inline-flex items-center gap-1.5 rounded-md bg-glass-input border border-glass-border px-2.5 py-1.5 font-body text-[12px] text-ink-secondary hover:text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingClicks ? 'animate-spin text-mint-signal' : ''}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={filteredEvents.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-md bg-glass-input border border-glass-border px-2.5 py-1.5 font-body text-[12px] text-ink-secondary hover:text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap disabled:opacity-45"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Empty Workspace State (0 links created yet) */}
              {!loadingLinks && userLinks.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 gap-5">
                  <div className="w-14 h-14 rounded-lg bg-glass-input border border-glass-border-bright flex items-center justify-center text-mint-signal">
                    <Rocket className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1.5 max-w-md">
                    <h2 className="font-display uppercase text-headline-panel text-ink-primary">
                      Launch your first monitored Duo Link
                    </h2>
                    <p className="font-body text-body-sm text-ink-muted">
                      Publish your first smart app-store URL to start recording live iOS App Store,
                      Google Play, and Desktop QR redirection analytics right here.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateError(null);
                        setCreateDrawerOpen(true);
                      }}
                      className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Create your first link</span>
                    </button>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 rounded-full glass-subcard px-5 py-2.5 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
                    >
                      <span>Use Interactive Builder</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* OVERVIEW TAB */}
                  {activeTab === 'overview' && (
                    <div className="flex flex-col gap-6">
                      {/* 4-Column Flat KPI Strip */}
                      <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-glass-border rounded-lg overflow-hidden border border-glass-border">
                        <div className="bg-[#0D111D]/90 p-4 flex flex-col gap-1">
                          <span className="font-body text-label-xs text-ink-muted">
                            Total Redirections
                          </span>
                          <span className="font-display text-[34px] leading-none text-ink-primary tabular-nums">
                            <AnimatedCounter value={totalLifetimeRedirects} formatLocale />
                          </span>
                          <span className="font-mono text-[11px] text-mint-signal tabular-nums">
                            <AnimatedCounter value={filteredEvents.length} formatLocale /> logged in{' '}
                            {timeWindow}
                          </span>
                        </div>

                        <div className="bg-[#0D111D]/90 p-4 flex flex-col gap-1">
                          <span className="font-body text-label-xs text-ink-muted">
                            Apple App Store (iOS)
                          </span>
                          <span className="font-display text-[34px] leading-none text-mint-signal tabular-nums">
                            <AnimatedCounter value={lifetimeTotals.ios} formatLocale />
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            <AnimatedCounter value={iosShare} suffix="% of total store routes" />
                          </span>
                        </div>

                        <div className="bg-[#0D111D]/90 p-4 flex flex-col gap-1">
                          <span className="font-body text-label-xs text-ink-muted">
                            Google Play (Android)
                          </span>
                          <span className="font-display text-[34px] leading-none text-neon-cyan tabular-nums">
                            <AnimatedCounter value={lifetimeTotals.android} formatLocale />
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            <AnimatedCounter value={androidShare} suffix="% of total store routes" />
                          </span>
                        </div>

                        <div className="bg-[#0D111D]/90 p-4 flex flex-col gap-1">
                          <span className="font-body text-label-xs text-ink-muted">
                            Avg Edge Resolution
                          </span>
                          <span className="font-display text-[34px] leading-none text-ink-primary tabular-nums">
                            {avgLatencyMs > 0 ? (
                              <AnimatedCounter value={avgLatencyMs} suffix="ms" />
                            ) : (
                              '—'
                            )}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                            <AnimatedCounter value={lifetimeTotals.desktop} formatLocale /> desktop QR (
                            <AnimatedCounter value={desktopShare} suffix="%" />)
                          </span>
                        </div>
                      </div>

                      {/* Supabase-Style Stacked Bar Traffic Chart */}
                      <div className="rounded-lg border border-glass-border bg-[#0C101B]/85 p-5 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <h2 className="font-body font-semibold text-[15px] text-ink-primary">
                              Redirection Volume Over Time
                            </h2>
                            <p className="font-body text-[12px] text-ink-muted">
                              Stacked by destination platform · Hover any bar for exact breakdown
                            </p>
                          </div>

                          <div className="flex items-center gap-4 font-mono text-[11px] text-ink-secondary">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-[2px] bg-mint-signal" aria-hidden="true" />
                              iOS
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-[2px] bg-neon-cyan" aria-hidden="true" />
                              Play
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-[2px] bg-neon-violet" aria-hidden="true" />
                              Desktop
                            </span>
                          </div>
                        </div>

                        {/* Chart Viewport */}
                        {loadingClicks ? (
                          <div className="h-52 flex items-end gap-2 pt-6">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <div
                                key={i}
                                className="flex-1 bg-white/5 rounded-t animate-pulse"
                                style={{ height: `${28 + ((i * 19) % 58)}%` }}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="relative pt-4">
                            {/* Hover Summary Line */}
                            <div className="h-6 mb-2 flex items-center justify-between font-mono text-[12px] text-ink-muted tabular-nums">
                              {hoveredBucketIndex !== null && timeSeries[hoveredBucketIndex] ? (
                                <span className="text-ink-primary">
                                  {timeSeries[hoveredBucketIndex].label} —{' '}
                                  <span className="text-mint-signal">
                                    {timeSeries[hoveredBucketIndex].ios} iOS
                                  </span>{' '}
                                  ·{' '}
                                  <span className="text-neon-cyan">
                                    {timeSeries[hoveredBucketIndex].android} Play
                                  </span>{' '}
                                  ·{' '}
                                  <span className="text-purple-300">
                                    {timeSeries[hoveredBucketIndex].desktop} Desktop
                                  </span>{' '}
                                  ({timeSeries[hoveredBucketIndex].total} total)
                                </span>
                              ) : (
                                <span>
                                  Showing {filteredEvents.length} recorded redirect events ({timeWindow})
                                </span>
                              )}
                              <span>Peak: {maxBucketTotal}</span>
                            </div>

                            {/* Grid + Bars */}
                            <div className="relative h-48 border-b border-l border-glass-border px-2 pt-3 flex items-end gap-2">
                              {/* Horizontal Guide Lines */}
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-1/4 border-t border-dashed border-white/6"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-2/4 border-t border-dashed border-white/6"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 top-3/4 border-t border-dashed border-white/6"
                              />

                              {timeSeries.map((bucket, idx) => {
                                const heightPct =
                                  bucket.total > 0
                                    ? Math.max(8, Math.round((bucket.total / maxBucketTotal) * 100))
                                    : 2;
                                const iosPct =
                                  bucket.total > 0 ? (bucket.ios / bucket.total) * 100 : 0;
                                const androidPct =
                                  bucket.total > 0 ? (bucket.android / bucket.total) * 100 : 0;
                                const desktopPct =
                                  bucket.total > 0 ? (bucket.desktop / bucket.total) * 100 : 0;
                                const active = hoveredBucketIndex === idx;

                                return (
                                  <div
                                    key={`${bucket.label}-${idx}`}
                                    onMouseEnter={() => setHoveredBucketIndex(idx)}
                                    onMouseLeave={() => setHoveredBucketIndex(null)}
                                    className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                                  >
                                    <div
                                      className={`w-full max-w-[38px] rounded-t-sm overflow-hidden flex flex-col justify-end transition-opacity ${
                                        bucket.total === 0
                                          ? 'bg-white/10'
                                          : active
                                          ? 'opacity-100 ring-1 ring-white/40'
                                          : 'opacity-85 group-hover:opacity-100'
                                      }`}
                                      style={{ height: `${heightPct}%` }}
                                    >
                                      {desktopPct > 0 && (
                                        <div
                                          className="w-full bg-neon-violet"
                                          style={{ height: `${desktopPct}%` }}
                                        />
                                      )}
                                      {androidPct > 0 && (
                                        <div
                                          className="w-full bg-neon-cyan"
                                          style={{ height: `${androidPct}%` }}
                                        />
                                      )}
                                      {iosPct > 0 && (
                                        <div
                                          className="w-full bg-mint-signal"
                                          style={{ height: `${iosPct}%` }}
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* X-Axis Labels */}
                            <div className="flex items-center justify-between gap-2 px-2 pt-2 font-mono text-[10px] text-ink-muted tabular-nums">
                              {timeSeries.map((bucket, idx) => (
                                <span
                                  key={`label-${bucket.label}-${idx}`}
                                  className={`flex-1 text-center truncate ${
                                    idx % 2 === 1 && timeSeries.length > 8 ? 'hidden sm:block' : ''
                                  }`}
                                >
                                  {bucket.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Two-Column Breakdown: Direction Split + Top Performing Routes */}
                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                        {/* Direction Split */}
                        <div className="xl:col-span-5 rounded-lg border border-glass-border bg-[#0C101B]/85 p-5 flex flex-col gap-4">
                          <div className="flex items-center justify-between">
                            <h3 className="font-body font-semibold text-[15px] text-ink-primary">
                              Store Direction Split
                            </h3>
                            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                              {totalLifetimeRedirects.toLocaleString()} hits
                            </span>
                          </div>

                          {/* Segmented Progress Bar */}
                          <div className="w-full h-3 rounded-full bg-white/8 overflow-hidden flex">
                            <div
                              className="h-full bg-mint-signal transition-all duration-300"
                              style={{ width: `${iosShare}%` }}
                            />
                            <div
                              className="h-full bg-neon-cyan transition-all duration-300"
                              style={{ width: `${androidShare}%` }}
                            />
                            <div
                              className="h-full bg-neon-violet transition-all duration-300"
                              style={{ width: `${desktopShare}%` }}
                            />
                          </div>

                          <div className="divide-y divide-glass-border">
                            {[
                              {
                                label: 'Apple App Store (iOS)',
                                count: lifetimeTotals.ios,
                                pct: iosShare,
                                color: 'text-mint-signal',
                                Icon: Smartphone,
                              },
                              {
                                label: 'Google Play (Android)',
                                count: lifetimeTotals.android,
                                pct: androidShare,
                                color: 'text-neon-cyan',
                                Icon: Play,
                              },
                              {
                                label: 'Desktop QR Fallback',
                                count: lifetimeTotals.desktop,
                                pct: desktopShare,
                                color: 'text-purple-300',
                                Icon: Monitor,
                              },
                            ].map(({ label, count, pct, color, Icon }) => (
                              <div
                                key={label}
                                className="py-2.5 flex items-center justify-between gap-3"
                              >
                                <span className="inline-flex items-center gap-2 font-body text-[13px] text-ink-secondary">
                                  <Icon className={`w-3.5 h-3.5 ${color}`} aria-hidden="true" />
                                  <span>{label}</span>
                                </span>
                                <span className="font-mono text-[12px] text-ink-primary tabular-nums">
                                  <AnimatedCounter value={count} formatLocale />{' '}
                                  <span className="text-ink-muted">
                                    (<AnimatedCounter value={pct} suffix="%" />)
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Live Test Hit Trigger on Top Route */}
                          {userLinks[0] && (
                            <div className="pt-3 border-t border-glass-border flex flex-wrap items-center justify-between gap-2">
                              <span className="font-body text-[12px] text-ink-muted">
                                Test live hit on{' '}
                                <span className="font-mono text-neon-cyan">/{userLinks[0].slug}</span>:
                              </span>
                              <div className="flex items-center gap-1.5">
                                {(['ios', 'android', 'desktop'] as DevicePlatform[]).map((plat) => (
                                  <button
                                    key={plat}
                                    type="button"
                                    disabled={Boolean(simulatingHit)}
                                    onClick={() => handleSimulateHit(userLinks[0], plat)}
                                    className="rounded-sm bg-glass-input border border-glass-border px-2.5 py-1 font-mono text-[11px] text-ink-secondary hover:border-neon-cyan hover:text-ink-primary transition-colors disabled:opacity-50"
                                  >
                                    {simulatingHit === `${userLinks[0].slug}:${plat}`
                                      ? '...'
                                      : plat === 'ios'
                                      ? '+iOS'
                                      : plat === 'android'
                                      ? '+Play'
                                      : '+Web'}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Top Performing Routes Table */}
                        <div className="xl:col-span-7 rounded-lg border border-glass-border bg-[#0C101B]/85 p-5 flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-body font-semibold text-[15px] text-ink-primary">
                              Top Monitored Routes
                            </h3>
                            <button
                              type="button"
                              onClick={() => setActiveTab('routes')}
                              className="font-body text-[12px] text-mint-signal hover:opacity-90 transition-opacity whitespace-nowrap"
                            >
                              Manage all routes
                            </button>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-glass-border font-mono text-[11px] text-ink-muted">
                                  <th className="py-2 pr-3 font-normal">Route</th>
                                  <th className="py-2 px-2 font-normal text-right">iOS</th>
                                  <th className="py-2 px-2 font-normal text-right">Play</th>
                                  <th className="py-2 px-2 font-normal text-right">Web</th>
                                  <th className="py-2 pl-2 font-normal text-right">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-glass-border/70 font-mono text-[12px] tabular-nums">
                                {filteredRoutes.slice(0, 6).map((route) => {
                                  const total =
                                    route.iosClicks + route.androidClicks + route.desktopClicks;
                                  return (
                                    <tr
                                      key={route.slug}
                                      className="hover:bg-white/[0.03] transition-colors"
                                    >
                                      <td className="py-2.5 pr-3">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSlugFilter(route.slug);
                                            setActiveTab('logs');
                                          }}
                                          className="flex flex-col text-left group"
                                        >
                                          <span className="font-body font-medium text-[13px] text-ink-primary group-hover:text-mint-signal transition-colors">
                                            {route.appName}
                                          </span>
                                          <span className="text-[11px] text-neon-cyan">
                                            /{route.slug}
                                          </span>
                                        </button>
                                      </td>
                                      <td className="py-2.5 px-2 text-right text-mint-signal">
                                        <AnimatedCounter value={route.iosClicks} formatLocale />
                                      </td>
                                      <td className="py-2.5 px-2 text-right text-neon-cyan">
                                        <AnimatedCounter value={route.androidClicks} formatLocale />
                                      </td>
                                      <td className="py-2.5 px-2 text-right text-purple-300">
                                        <AnimatedCounter value={route.desktopClicks} formatLocale />
                                      </td>
                                      <td className="py-2.5 pl-2 text-right font-bold text-ink-primary">
                                        <AnimatedCounter value={total} formatLocale />
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ROUTES DATA GRID TAB */}
                  {activeTab === 'routes' && (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[220px] max-w-md">
                          <Search
                            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search slug, app name, or store URL..."
                            aria-label="Search routes"
                            className="w-full rounded-md bg-glass-input border border-glass-border pl-9 pr-3 py-2 font-body text-[13px] text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCreateError(null);
                            setCreateDrawerOpen(true);
                          }}
                          className="snow-cap-btn inline-flex items-center gap-1.5 rounded-md bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>New Smart Link</span>
                        </button>
                      </div>

                      <div className="rounded-lg border border-glass-border bg-[#0C101B]/85 overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[740px]">
                          <thead>
                            <tr className="border-b border-glass-border font-mono text-[11px] text-ink-muted bg-white/[0.02]">
                              <th className="py-3 px-4 font-normal">App &amp; Slug</th>
                              <th className="py-3 px-3 font-normal">Status</th>
                              <th className="py-3 px-3 font-normal text-right">iOS</th>
                              <th className="py-3 px-3 font-normal text-right">Play</th>
                              <th className="py-3 px-3 font-normal text-right">Desktop</th>
                              <th className="py-3 px-3 font-normal text-right">Latency</th>
                              <th className="py-3 px-4 font-normal text-right">Actions &amp; Simulate</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-glass-border/70">
                            {filteredRoutes.map((link) => {
                              const liveUrl = `${liveOrigin}/l/${link.slug}`;
                              return (
                                <tr
                                  key={link.slug}
                                  className="hover:bg-white/[0.025] transition-colors align-middle"
                                >
                                  <td className="py-3 px-4">
                                    <div className="flex flex-col">
                                      <span className="font-body font-semibold text-[14px] text-ink-primary">
                                        {link.appName}
                                      </span>
                                      <span className="font-mono text-[12px] text-neon-cyan">
                                        duolink.to/{link.slug}
                                      </span>
                                    </div>
                                    {qrSlug === link.slug && (
                                      <div className="mt-2.5 p-2.5 rounded-md bg-glass-input border border-glass-border inline-flex items-center gap-3">
                                        <div className="bg-white p-1.5 rounded-sm">
                                          <QRCodeSVG value={liveUrl} size={68} level="M" />
                                        </div>
                                        <span className="font-mono text-[11px] text-ink-muted max-w-[180px] break-all">
                                          {liveUrl}
                                        </span>
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 font-mono text-[12px]">
                                    <span
                                      className={
                                        link.status === 'published'
                                          ? 'text-mint-signal'
                                          : 'text-amber-300'
                                      }
                                    >
                                      {link.status === 'published' ? 'Published' : 'Draft'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono text-[13px] text-mint-signal tabular-nums">
                                    <AnimatedCounter value={link.iosClicks} formatLocale />
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono text-[13px] text-neon-cyan tabular-nums">
                                    <AnimatedCounter value={link.androidClicks} formatLocale />
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono text-[13px] text-purple-300 tabular-nums">
                                    <AnimatedCounter value={link.desktopClicks} formatLocale />
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono text-[12px] text-ink-secondary tabular-nums">
                                    <AnimatedCounter value={link.avgLatencyMs} suffix="ms" />
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                      {(['ios', 'android', 'desktop'] as DevicePlatform[]).map(
                                        (plat) => (
                                          <button
                                            key={plat}
                                            type="button"
                                            disabled={Boolean(simulatingHit)}
                                            onClick={() => handleSimulateHit(link, plat)}
                                            title={`Simulate ${plat} redirect hit`}
                                            className="rounded-sm bg-glass-input border border-glass-border px-2 py-1 font-mono text-[11px] text-ink-secondary hover:border-neon-cyan hover:text-ink-primary transition-colors disabled:opacity-50"
                                          >
                                            {simulatingHit === `${link.slug}:${plat}`
                                              ? '...'
                                              : plat === 'ios'
                                              ? '+iOS'
                                              : plat === 'android'
                                              ? '+Play'
                                              : '+Web'}
                                          </button>
                                        )
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleCopySlug(link.slug)}
                                        aria-label={`Copy ${link.slug}`}
                                        className="rounded-sm bg-glass-input border border-glass-border p-1.5 text-ink-secondary hover:text-ink-primary transition-colors"
                                      >
                                        {copiedSlug === link.slug ? (
                                          <Check className="w-3.5 h-3.5 text-mint-signal" aria-hidden="true" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setQrSlug(qrSlug === link.slug ? null : link.slug)
                                        }
                                        aria-label={`Show QR for ${link.slug}`}
                                        className="rounded-sm bg-glass-input border border-glass-border p-1.5 text-ink-secondary hover:text-ink-primary transition-colors"
                                      >
                                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                      <Link
                                        href={`/l/${link.slug}`}
                                        aria-label={`Open live route ${link.slug}`}
                                        className="rounded-sm bg-glass-input border border-glass-border p-1.5 text-neon-cyan hover:border-neon-cyan transition-colors"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                      </Link>
                                      {confirmDeleteSlug === link.slug ? (
                                        <button
                                          type="button"
                                          disabled={deletingSlug === link.slug}
                                          onClick={() => handleDelete(link.slug)}
                                          className="rounded-sm bg-rose-500/20 border border-rose-400/50 px-2 py-1 font-body text-[11px] text-rose-200 hover:bg-rose-500/30"
                                        >
                                          {deletingSlug === link.slug ? '...' : 'Confirm'}
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteSlug(link.slug)}
                                          aria-label={`Delete ${link.slug}`}
                                          className="rounded-sm bg-glass-input border border-glass-border p-1.5 text-ink-muted hover:text-rose-300 hover:border-rose-400/40 transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* SUPABASE-STYLE REDIRECT LOGS EXPLORER TAB */}
                  {activeTab === 'logs' && (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[220px] max-w-md">
                          <Search
                            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filter logs by slug, platform, or target URL..."
                            aria-label="Filter redirect logs"
                            className="w-full rounded-md bg-glass-input border border-glass-border pl-9 pr-3 py-2 font-mono text-[12px] text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none"
                          />
                        </div>

                        {slugFilter !== 'all' && (
                          <button
                            type="button"
                            onClick={() => setSlugFilter('all')}
                            className="inline-flex items-center gap-1.5 rounded-md bg-neon-cyan/15 border border-neon-cyan/40 px-3 py-1.5 font-mono text-[11px] text-neon-cyan hover:opacity-90"
                          >
                            <span>Route: /{slugFilter}</span>
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                        <div
                          className={`${
                            inspectedEvent ? 'xl:col-span-8' : 'xl:col-span-12'
                          } rounded-lg border border-glass-border bg-[#0C101B]/85 overflow-x-auto`}
                        >
                          {filteredEvents.length === 0 ? (
                            <div className="p-10 flex flex-col items-center justify-center text-center gap-2">
                              <Activity className="w-6 h-6 text-ink-muted" aria-hidden="true" />
                              <p className="font-body text-body-sm text-ink-secondary">
                                No redirect logs match the current filters.
                              </p>
                              <p className="font-body text-[12px] text-ink-muted">
                                Switch the time window or trigger a test hit in Link Routes to log
                                real Firestore redirection telemetry.
                              </p>
                            </div>
                          ) : (
                            <table className="w-full text-left border-collapse min-w-[600px]">
                              <thead>
                                <tr className="border-b border-glass-border font-mono text-[11px] text-ink-muted bg-white/[0.02]">
                                  <th className="py-2.5 px-3.5 font-normal">Timestamp</th>
                                  <th className="py-2.5 px-3 font-normal">Status</th>
                                  <th className="py-2.5 px-3 font-normal">Route</th>
                                  <th className="py-2.5 px-3 font-normal">Direction</th>
                                  <th className="py-2.5 px-3 font-normal text-right">Latency</th>
                                  <th className="py-2.5 px-3.5 font-normal">Destination</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-glass-border/60 font-mono text-[12px] tabular-nums">
                                {filteredEvents.map((ev) => {
                                  const selected = inspectedEvent?.id === ev.id;
                                  return (
                                    <tr
                                      key={ev.id}
                                      onClick={() => setInspectedEvent(selected ? null : ev)}
                                      className={`cursor-pointer transition-colors ${
                                        selected ? 'bg-mint-signal/10' : 'hover:bg-white/[0.03]'
                                      }`}
                                    >
                                      <td className="py-2.5 px-3.5 text-ink-muted whitespace-nowrap">
                                        {new Date(ev.createdAtMs).toLocaleString([], {
                                          month: 'short',
                                          day: 'numeric',
                                          hour: '2-digit',
                                          minute: '2-digit',
                                          second: '2-digit',
                                        })}
                                      </td>
                                      <td className="py-2.5 px-3 text-mint-signal whitespace-nowrap">
                                        302
                                      </td>
                                      <td className="py-2.5 px-3 text-neon-cyan whitespace-nowrap">
                                        /{ev.slug}
                                      </td>
                                      <td className="py-2.5 px-3 text-ink-primary whitespace-nowrap">
                                        {ev.platform === 'ios'
                                          ? 'Apple Store'
                                          : ev.platform === 'android'
                                          ? 'Google Play'
                                          : 'Desktop QR'}
                                      </td>
                                      <td className="py-2.5 px-3 text-right text-ink-secondary whitespace-nowrap">
                                        {ev.latencyMs}ms
                                      </td>
                                      <td className="py-2.5 px-3.5 text-ink-muted max-w-[240px] truncate">
                                        {ev.targetUrl}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>

                        {/* Supabase-Style Event Inspector Panel */}
                        {inspectedEvent && (
                          <div className="xl:col-span-4 rounded-lg border border-glass-border bg-[#0A0D16]/95 p-4 flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-glass-border">
                              <span className="font-mono text-[12px] text-mint-signal">
                                Event Inspector
                              </span>
                              <button
                                type="button"
                                onClick={() => setInspectedEvent(null)}
                                aria-label="Close inspector"
                                className="text-ink-muted hover:text-ink-primary"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                            <dl className="flex flex-col gap-2.5 font-mono text-[12px]">
                              <div className="flex justify-between gap-2">
                                <dt className="text-ink-muted">event_id</dt>
                                <dd className="text-ink-primary truncate">{inspectedEvent.id}</dd>
                              </div>
                              <div className="flex justify-between gap-2">
                                <dt className="text-ink-muted">route_slug</dt>
                                <dd className="text-neon-cyan">/{inspectedEvent.slug}</dd>
                              </div>
                              <div className="flex justify-between gap-2">
                                <dt className="text-ink-muted">platform</dt>
                                <dd className="text-mint-signal uppercase">
                                  {inspectedEvent.platform}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-2">
                                <dt className="text-ink-muted">latency_ms</dt>
                                <dd className="text-ink-primary tabular-nums">
                                  {inspectedEvent.latencyMs}ms
                                </dd>
                              </div>
                              <div className="flex flex-col gap-1 pt-2 border-t border-glass-border">
                                <dt className="text-ink-muted">resolved_target</dt>
                                <dd className="text-ink-secondary break-all bg-glass-input border border-glass-border rounded-sm p-2">
                                  {inspectedEvent.targetUrl}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />

      {/* Quick Create Link Modal */}
      <AnimatePresence>
        {createDrawerOpen && user && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06080E]/75 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-create-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !creatingLink) {
                setCreateDrawerOpen(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="hud-edge glass-panel rounded-xl p-6 w-full max-w-lg flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-glass-border">
                <div className="flex flex-col gap-0.5">
                  <h2
                    id="quick-create-title"
                    className="font-display uppercase text-headline-panel text-ink-primary"
                  >
                    Create Monitored Duo Link
                  </h2>
                  <p className="font-body text-body-sm text-ink-muted">
                    Claim a slug and begin tracking iOS, Google Play, and desktop redirections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateDrawerOpen(false)}
                  aria-label="Close create dialog"
                  className="rounded-full glass-subcard p-2 text-ink-secondary hover:text-ink-primary"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleQuickCreate} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">Custom slug</span>
                  <div className="flex items-center rounded-sm bg-glass-input border border-glass-border focus-within:border-neon-cyan">
                    <span className="px-3 py-2 font-mono text-mono-sm text-ink-muted border-r border-glass-border">
                      duolink.to/
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={newSlugRaw}
                      onChange={(e) => {
                        setNewSlugRaw(e.target.value);
                        if (!newAppName) {
                          setNewAppName(deriveAppNameFromSlug(sanitizeSlug(e.target.value)));
                        }
                      }}
                      placeholder="my-app-launch"
                      className="w-full bg-transparent px-3 py-2 font-mono text-mono-sm text-ink-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">App name</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={newAppName}
                    onChange={(e) => setNewAppName(e.target.value)}
                    placeholder="My Mobile App"
                    className="w-full rounded-sm bg-glass-input border border-glass-border px-3 py-2 font-body text-body-sm text-ink-primary focus:border-neon-cyan focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">
                    Apple App Store URL
                  </span>
                  <input
                    type="url"
                    required
                    maxLength={500}
                    value={newIosUrl}
                    onChange={(e) => setNewIosUrl(e.target.value)}
                    className="w-full rounded-sm bg-glass-input border border-glass-border px-3 py-2 font-mono text-mono-sm text-ink-primary focus:border-neon-cyan focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">
                    Google Play URL
                  </span>
                  <input
                    type="url"
                    required
                    maxLength={500}
                    value={newAndroidUrl}
                    onChange={(e) => setNewAndroidUrl(e.target.value)}
                    className="w-full rounded-sm bg-glass-input border border-glass-border px-3 py-2 font-mono text-mono-sm text-ink-primary focus:border-neon-cyan focus:outline-none"
                  />
                </label>

                {createError && (
                  <p
                    role="alert"
                    className="rounded-sm bg-rose-500/15 border border-rose-400/40 px-3 py-2 font-body text-body-sm text-rose-200"
                  >
                    {createError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={creatingLink}
                    onClick={() => setCreateDrawerOpen(false)}
                    className="rounded-full glass-subcard px-4 py-2 font-body text-label-md text-ink-primary hover:border-glass-border-bright"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingLink}
                    className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2 font-body text-label-md hover:opacity-95 disabled:opacity-60"
                  >
                    {creatingLink ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Link2 className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{creatingLink ? 'Publishing...' : 'Publish Link'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 glass-panel rounded-md px-5 py-3.5 flex items-center gap-3 border border-glass-border-bright max-w-sm"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-mint-signal shrink-0" aria-hidden="true" />
            ) : (
              <Zap className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-body text-label-md text-ink-primary">{toast.title}</span>
              <span className="font-mono text-mono-sm text-neon-cyan truncate">
                {toast.description}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <GoogleAuthModal
        open={authModalOpen}
        slug="workspace"
        intent="signin"
        signingIn={signingIn}
        errorMessage={authError}
        onClose={() => {
          clearAuthError();
          setAuthModalOpen(false);
        }}
        onContinueWithGoogle={async () => {
          const signedIn = await signInWithGoogle();
          if (signedIn) setAuthModalOpen(false);
        }}
      />
    </div>
  );
}
