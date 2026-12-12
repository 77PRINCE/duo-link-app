'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Rocket,
  Link2,
  Smartphone,
  Play,
  Monitor,
  QrCode,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Zap,
} from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';
import { ParticleMeshCanvas } from './ParticleMeshCanvas';
import { WinterAtmosphere } from './WinterAtmosphere';
import { SantaHatBadge } from './SantaHatBadge';
import { GoogleAuthModal } from './GoogleAuthModal';
import { WorkspaceSection } from './WorkspaceSection';
import { LandingFaqSection } from './LandingFaqSection';
import { SiteFooter } from './SiteFooter';
import { DuoLinkAppIcon, DuoLinkLogo } from './BrandAsset';
import { UserWelcomeStrip } from './UserWelcomeStrip';
import { AnimatedCounter } from './AnimatedCounter';
import {
  ClickEventRecord,
  DevicePlatform,
  DuoLinkRecord,
  PRESET_ORDER,
  PresetKey,
  STUDIO_PRESETS,
  deriveAppNameFromSlug,
  isValidAndroidUrl,
  isValidIosUrl,
  isValidSlugFormat,
  sanitizeSlug,
} from '@/lib/presets';
import {
  SlugAvailability,
  checkSlugAvailability,
  deleteDuoLink,
  getLinkClicks,
  recordRoutingHit,
  saveOrPublishLink,
  subscribeToUserLinks,
} from '@/lib/linksService';

type NavTab = 'sandbox' | 'presets' | 'telemetry' | 'faq';

export function DuoLinkApp() {
  const { user, authReady, signingIn, authError, signInWithGoogle, logOut, clearAuthError } =
    useFirebaseAuth();

  // Active nav highlight
  const [activeNav, setActiveNav] = useState<NavTab>('sandbox');

  // Workbench builder state (defaults to Starfall Tactics matching Stitch design)
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [activePresetKey, setActivePresetKey] = useState<PresetKey | null>('starfall');
  const [slugRaw, setSlugRaw] = useState(STUDIO_PRESETS.starfall.slug);
  const [appName, setAppName] = useState(STUDIO_PRESETS.starfall.appName);
  const [iosUrl, setIosUrl] = useState(STUDIO_PRESETS.starfall.iosUrl);
  const [androidUrl, setAndroidUrl] = useState(STUDIO_PRESETS.starfall.androidUrl);
  const [activeDevice, setActiveDevice] = useState<DevicePlatform>('ios');
  const [simSwapping, setSimSwapping] = useState(false);

  // Slug availability (debounced Firestore lookup)
  const [slugLookup, setSlugLookup] = useState<{
    slug: string;
    status: SlugAvailability;
  } | null>(null);

  // Auth modal + pending gated action
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'publish' | 'draft' | 'signin'>('publish');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Persisted user workspace links & telemetry logs
  const [linksState, setLinksState] = useState<{
    uid: string | null;
    items: DuoLinkRecord[];
  }>({ uid: null, items: [] });
  const [selectedSlugOverride, setSelectedSlugOverride] = useState<string | null>(null);
  const [clicksState, setClicksState] = useState<{
    key: string;
    items: ClickEventRecord[];
  }>({ key: '', items: [] });
  const [simulatingHit, setSimulatingHit] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<'publish' | 'draft' | null>(null);

  // Toast state
  const [toast, setToast] = useState<{
    title: string;
    description: string;
    tone: 'success' | 'error';
  } | null>(null);
  const [copiedBadge, setCopiedBadge] = useState(false);

  // 3D pointer tilt state
  const workbenchStageRef = useRef<HTMLElement | null>(null);
  const workbenchCardRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const cleanedSlug = useMemo(() => sanitizeSlug(slugRaw), [slugRaw]);
  const slugFormatValid = useMemo(() => isValidSlugFormat(cleanedSlug), [cleanedSlug]);
  const iosOk = useMemo(() => isValidIosUrl(iosUrl), [iosUrl]);
  const androidOk = useMemo(() => isValidAndroidUrl(androidUrl), [androidUrl]);

  const activePreset = activePresetKey ? STUDIO_PRESETS[activePresetKey] : STUDIO_PRESETS.starfall;

  const showToast = useCallback(
    (title: string, description: string, tone: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ title, description, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3600);
    },
    []
  );

  // Subscribe to signed-in user's Firestore links (bounded query)
  const uid = user?.uid ?? null;
  const userLinks = useMemo(
    () => (authReady && uid && linksState.uid === uid ? linksState.items : []),
    [authReady, uid, linksState]
  );
  const loadingLinks = Boolean(authReady && uid && linksState.uid !== uid);

  const selectedSlugForLog = useMemo(() => {
    if (!authReady || !uid || userLinks.length === 0) return null;
    if (selectedSlugOverride && userLinks.some((l) => l.slug === selectedSlugOverride)) {
      return selectedSlugOverride;
    }
    return userLinks[0].slug;
  }, [authReady, uid, userLinks, selectedSlugOverride]);

  useEffect(() => {
    if (!authReady || !uid) {
      return;
    }

    const unsubscribe = subscribeToUserLinks(
      uid,
      (links) => {
        setLinksState({ uid, items: links });
      },
      (err) => {
        setLinksState({ uid, items: [] });
        showToast('Workspace sync error', err.message.slice(0, 100), 'error');
      }
    );

    return unsubscribe;
  }, [authReady, uid, showToast]);

  // Load bounded click events for selected link
  const selectedLinkVersion = useMemo(() => {
    if (!selectedSlugForLog) return 0;
    return userLinks.find((l) => l.slug === selectedSlugForLog)?.updatedAtMs ?? 0;
  }, [userLinks, selectedSlugForLog]);

  const clicksKey =
    authReady && uid && selectedSlugForLog
      ? `${uid}:${selectedSlugForLog}:${selectedLinkVersion}`
      : '';

  const clickEvents = useMemo(
    () => (clicksKey && clicksState.key === clicksKey ? clicksState.items : []),
    [clicksKey, clicksState]
  );
  const loadingClicks = Boolean(clicksKey && clicksState.key !== clicksKey);

  useEffect(() => {
    if (!authReady || !uid || !selectedSlugForLog || !clicksKey) {
      return;
    }
    let cancelled = false;
    getLinkClicks(selectedSlugForLog, uid)
      .then((events) => {
        if (!cancelled) {
          setClicksState({ key: clicksKey, items: events });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setClicksState({ key: clicksKey, items: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, selectedSlugForLog, clicksKey]);

  // Debounced live Firestore slug availability check
  const slugLookupKey = `${cleanedSlug}:${uid ?? 'guest'}`;
  const slugAvailability: SlugAvailability = !slugFormatValid
    ? 'invalid'
    : slugLookup && slugLookup.slug === slugLookupKey
    ? slugLookup.status
    : 'available';
  const checkingSlug = Boolean(
    slugFormatValid && (!slugLookup || slugLookup.slug !== slugLookupKey)
  );

  useEffect(() => {
    if (!slugFormatValid) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      checkSlugAvailability(cleanedSlug, uid).then((status) => {
        if (!cancelled) {
          setSlugLookup({ slug: slugLookupKey, status });
        }
      });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cleanedSlug, slugFormatValid, uid, slugLookupKey]);

  // 3D layered pointer tilt on workbench (respecting prefers-reduced-motion)
  useEffect(() => {
    const stage = workbenchStageRef.current;
    const card = workbenchCardRef.current;
    if (!stage || !card) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const handleMove = (e: MouseEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateY = (x * 6).toFixed(2);
      const rotateX = (-y * 6).toFixed(2);
      card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    };

    const handleLeave = () => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg)';
    };

    stage.addEventListener('mousemove', handleMove, { passive: true });
    stage.addEventListener('mouseleave', handleLeave);
    return () => {
      stage.removeEventListener('mousemove', handleMove);
      stage.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  const triggerSimSwap = useCallback(() => {
    setSimSwapping(true);
    window.setTimeout(() => setSimSwapping(false), 150);
  }, []);

  const applyPreset = useCallback(
    (key: PresetKey) => {
      const preset = STUDIO_PRESETS[key];
      if (!preset) return;
      setActivePresetIndex(PRESET_ORDER.indexOf(key));
      setActivePresetKey(key);
      setSlugRaw(preset.slug);
      setAppName(preset.appName);
      setIosUrl(preset.iosUrl);
      setAndroidUrl(preset.androidUrl);
      triggerSimSwap();
    },
    [triggerSimSwap]
  );

  const cyclePresets = useCallback(() => {
    const nextIndex = (activePresetIndex + 1) % PRESET_ORDER.length;
    applyPreset(PRESET_ORDER[nextIndex]);
  }, [activePresetIndex, applyPreset]);

  const copyLiveRouteUrl = useCallback(
    async (slugToCopy: string) => {
      const liveUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/l/${slugToCopy}`
          : `https://duolink.to/${slugToCopy}`;
      try {
        await navigator.clipboard.writeText(liveUrl);
      } catch {
        // Fallback if clipboard API restricted in iframe
      }
    },
    []
  );

  const executePersistAction = useCallback(
    async (action: 'publish' | 'draft', activeUser: typeof user) => {
      if (!activeUser) return;
      if (!slugFormatValid) {
        showToast(
          'Choose a valid slug',
          'Use 2–50 lowercase letters, numbers, or hyphens.',
          'error'
        );
        return;
      }
      if (slugAvailability === 'taken') {
        showToast(
          'Slug already claimed',
          `duolink.to/${cleanedSlug} belongs to another workspace.`,
          'error'
        );
        return;
      }
      if (!iosOk || !androidOk) {
        showToast(
          'Check store URLs',
          'Both Apple App Store and Google Play URLs must be valid HTTPS store routes.',
          'error'
        );
        return;
      }

      setSubmittingAction(action);
      try {
        const saved = await saveOrPublishLink({
          slug: cleanedSlug,
          appName: appName.trim() || deriveAppNameFromSlug(cleanedSlug),
          iosUrl: iosUrl.trim(),
          androidUrl: androidUrl.trim(),
          fallbackUrl: '',
          status: action === 'publish' ? 'published' : 'draft',
          ownerId: activeUser.uid,
          ownerName: activeUser.displayName || 'Studio Creator',
        });

        setSlugLookup({ slug: `${saved.slug}:${activeUser.uid}`, status: 'owned' });
        setSelectedSlugOverride(saved.slug);

        if (action === 'publish') {
          await copyLiveRouteUrl(saved.slug);
          showToast('Published & copied!', `duolink.to/${saved.slug} is live`, 'success');
        } else {
          showToast('Saved to workspace', `Draft duolink.to/${saved.slug} stored safely`, 'success');
        }
      } catch (err) {
        showToast(
          'Could not save link',
          err instanceof Error ? err.message : 'Please try another slug.',
          'error'
        );
      } finally {
        setSubmittingAction(null);
      }
    },
    [
      slugFormatValid,
      slugAvailability,
      cleanedSlug,
      iosOk,
      androidOk,
      appName,
      iosUrl,
      androidUrl,
      copyLiveRouteUrl,
      showToast,
    ]
  );

  const handleGatedAction = useCallback(
    (action: 'publish' | 'draft') => {
      if (user) {
        void executePersistAction(action, user);
      } else {
        clearAuthError();
        setPendingAction(action);
        setAuthModalOpen(true);
      }
    },
    [user, executePersistAction, clearAuthError]
  );

  const handleContinueWithGoogle = useCallback(async () => {
    const signedInUser = await signInWithGoogle();
    if (!signedInUser) return;
    setAuthModalOpen(false);
    if (pendingAction === 'publish' || pendingAction === 'draft') {
      await executePersistAction(pendingAction, signedInUser);
    } else {
      showToast('Signed in via Google', 'Your Duo Link Studio workspace is ready.', 'success');
    }
  }, [signInWithGoogle, pendingAction, executePersistAction, showToast]);

  const handleSimulateHit = useCallback(
    async (link: DuoLinkRecord, platform: DevicePlatform) => {
      const hitKey = `${link.slug}:${platform}`;
      setSimulatingHit(hitKey);
      const t0 = performance.now();
      const targetUrl =
        platform === 'ios'
          ? link.iosUrl
          : platform === 'android'
          ? link.androidUrl
          : `${typeof window !== 'undefined' ? window.location.origin : 'https://duolink.to'}/l/${link.slug}?view=desktop`;
      const simulatedLatency = Math.max(
        48,
        Math.min(185, Math.round(92 + (performance.now() - t0) * 10 + Math.random() * 28))
      );

      try {
        await recordRoutingHit(link, platform, targetUrl, simulatedLatency);
        setSelectedSlugOverride(link.slug);
        showToast(
          `Logged ${platform.toUpperCase()} route hit`,
          `duolink.to/${link.slug} resolved in ${simulatedLatency}ms`,
          'success'
        );
      } catch (err) {
        showToast(
          'Telemetry write failed',
          err instanceof Error ? err.message : 'Unable to log routing hit.',
          'error'
        );
      } finally {
        setSimulatingHit(null);
      }
    },
    [showToast]
  );

  const handleDeleteLink = useCallback(
    async (slugToDelete: string) => {
      try {
        await deleteDuoLink(slugToDelete);
        showToast('Link removed', `duolink.to/${slugToDelete} deleted from workspace`, 'success');
      } catch (err) {
        showToast(
          'Delete failed',
          err instanceof Error ? err.message : 'Unable to delete link.',
          'error'
        );
      }
    },
    [showToast]
  );

  const handleEditSavedLink = useCallback(
    (link: DuoLinkRecord) => {
      setActivePresetKey(null);
      setSlugRaw(link.slug);
      setAppName(link.appName);
      setIosUrl(link.iosUrl);
      setAndroidUrl(link.androidUrl);
      setSelectedSlugOverride(link.slug);
      triggerSimSwap();
      document.getElementById('workbench')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [triggerSimSwap]
  );

  // Telemetry widgets reflect real Firestore clicks if the signed-in user has recorded any; otherwise active preset preview
  const telemetrySummary = useMemo(() => {
    const realTotals = userLinks.reduce(
      (acc, link) => {
        acc.ios += link.iosClicks;
        acc.android += link.androidClicks;
        acc.desktop += link.desktopClicks;
        acc.latencySum += link.avgLatencyMs;
        return acc;
      },
      { ios: 0, android: 0, desktop: 0, latencySum: 0 }
    );
    const totalHits = realTotals.ios + realTotals.android + realTotals.desktop;

    if (user && totalHits > 0) {
      const iosPct = Math.round((realTotals.ios / totalHits) * 100);
      const androidPct = Math.round((realTotals.android / totalHits) * 100);
      const desktopPct = Math.max(0, 100 - iosPct - androidPct);
      const avgLatency = Math.round(realTotals.latencySum / Math.max(1, userLinks.length));
      const bars = [
        Math.max(22, Math.min(95, Math.round(iosPct * 0.7 + 18))),
        Math.max(25, Math.min(95, Math.round(androidPct * 0.8 + 22))),
        Math.max(35, Math.min(100, Math.round(Math.max(iosPct, androidPct) + 25))),
        Math.max(24, Math.min(92, Math.round(desktopPct * 1.1 + 32))),
        Math.max(20, Math.min(88, Math.round((iosPct + androidPct) * 0.55))),
      ];
      return {
        iosPct,
        androidPct,
        latencyMs: avgLatency,
        uptimePct: 99,
        bars,
        isLiveData: true,
      };
    }

    return {
      iosPct: activePreset.previewIosPct,
      androidPct: activePreset.previewAndroidPct,
      latencyMs: activePreset.previewLatencyMs,
      uptimePct: activePreset.previewUptimePct,
      bars: activePreset.previewBars,
      isLiveData: false,
    };
  }, [user, userLinks, activePreset]);

  const currentOwnedLink = useMemo(
    () => userLinks.find((l) => l.slug === cleanedSlug) || null,
    [userLinks, cleanedSlug]
  );

  // Simulator derived content
  const simContent = useMemo(() => {
    const safeSlug = cleanedSlug || 'your-app';
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://duolink.to';
    if (activeDevice === 'ios') {
      return {
        osBadge: 'iOS 18 • Direct Store Redirect',
        title: 'Opens Apple App Store automatically',
        url: iosUrl.trim() || 'https://apps.apple.com/',
        qrValue: `${origin}/l/${safeSlug}`,
      };
    }
    if (activeDevice === 'android') {
      return {
        osBadge: 'Android 15 • Direct Play Redirect',
        title: 'Opens Google Play Store automatically',
        url: androidUrl.trim() || 'https://play.google.com/',
        qrValue: `${origin}/l/${safeSlug}`,
      };
    }
    return {
      osBadge: 'Desktop • Landing + QR Fallback',
      title: 'Shows smart QR code & both store buttons',
      url: `https://duolink.to/${safeSlug}?view=desktop`,
      qrValue: `${origin}/l/${safeSlug}`,
    };
  }, [activeDevice, cleanedSlug, iosUrl, androidUrl]);

  const firstName = user?.displayName?.split(' ')[0] || 'Studio';
  const strokeDashoffset = Math.round(119.4 * (1 - telemetrySummary.uptimePct / 100));

  return (
    <div className="relative min-h-screen bg-hex-canvas flex flex-col overflow-x-hidden">
      {/* Top-Right Snow-Freeze Layer (z-5, between hex background and wave mesh) + Smooth Snowfall (z-30) */}
      <WinterAtmosphere />

      {/* Middle Interactive 3D Particle Mesh Layer (z-10, above top-right freeze and below UI) */}
      <ParticleMeshCanvas />

      {/* Floating Hyper Island Navigation Bar with Christmas Red Hat at Top-Right */}
      <header className="w-full px-4 sm:px-6 pt-6 flex justify-center sticky top-0 z-40">
        <div className="relative hyper-island rounded-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 sm:gap-6 lg:gap-8">
          <SantaHatBadge />
          {/* Official Duo Link Brand Logo */}
          <a
            href="#workbench"
            onClick={() => setActiveNav('sandbox')}
            className="flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-signal rounded-full shrink-0"
          >
            <DuoLinkLogo />
          </a>

          {/* Centered Clean Nav Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <a
              href="#workbench"
              onClick={() => setActiveNav('sandbox')}
              className={`relative py-1 font-body text-label-md transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'sandbox'
                  ? 'text-mint-signal border-b-2 border-mint-signal'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              Sandbox
            </a>
            <a
              href="#presets"
              onClick={() => setActiveNav('presets')}
              className={`relative py-1 font-body text-label-md transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'presets'
                  ? 'text-mint-signal border-b-2 border-mint-signal'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              Presets
            </a>
            <Link
              href="/workspace"
              className="py-1 font-body text-label-md text-ink-muted hover:text-mint-signal transition-colors whitespace-nowrap shrink-0"
            >
              Workspace
            </Link>
            <a
              href="#faq"
              onClick={() => setActiveNav('faq')}
              className={`relative py-1 font-body text-label-md transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'faq'
                  ? 'text-mint-signal border-b-2 border-mint-signal'
                  : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              FAQ
            </a>
            <Link
              href="/contact"
              className="py-1 font-body text-label-md text-ink-muted hover:text-mint-signal transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </Link>
          </nav>

          {/* Right Guest Status & Optional Google Sign-In */}
          <div className="relative flex items-center gap-2.5 shrink-0">
            <span
              id="header-auth-status"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full glass-subcard px-3 py-1 font-body text-label-xs text-ink-secondary whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-mint-signal" aria-hidden="true" />
              {user ? `Signed in · ${firstName}` : 'Guest'}
            </span>

            {user ? (
              <div className="relative">
                <button
                  id="header-signin-btn"
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-3.5 py-1.5 font-body text-label-xs hover:opacity-95 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-signal whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Studio account</span>
                </button>

                <AnimatePresence>
                  {accountMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-56 glass-panel rounded-md p-3 flex flex-col gap-2 z-50 border border-glass-border-bright"
                    >
                      <div className="flex flex-col pb-2 border-b border-glass-border">
                        <span className="font-body text-label-xs text-ink-primary truncate">
                          {user.displayName || 'Studio Creator'}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted truncate">
                          {user.email}
                        </span>
                      </div>
                      <Link
                        href="/workspace"
                        onClick={() => setAccountMenuOpen(false)}
                        className="rounded-sm px-2.5 py-1.5 font-body text-label-xs text-mint-signal hover:bg-white/5 transition-colors flex items-center justify-between"
                      >
                        <span>Analytics Workspace</span>
                        <span className="font-mono text-mint-signal tabular-nums">
                          {userLinks.length}
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          setAccountMenuOpen(false);
                          await logOut();
                          showToast('Signed out', 'Returned to guest sandbox mode.', 'success');
                        }}
                        className="inline-flex items-center gap-2 rounded-sm px-2.5 py-1.5 font-body text-label-xs text-rose-300 hover:bg-rose-500/10 transition-colors text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                id="header-signin-btn"
                type="button"
                onClick={() => {
                  clearAuthError();
                  setPendingAction('signin');
                  setAuthModalOpen(true);
                }}
                className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-3.5 py-1.5 font-body text-label-xs hover:opacity-95 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-signal whitespace-nowrap shrink-0"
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
        currentPage="home"
        pageContext="Build a link and see it live · Instant iOS, Google Play & Desktop QR routing"
        linksCount={user ? userLinks.length : undefined}
        totalRedirects={
          user
            ? userLinks.reduce(
                (sum, l) => sum + l.iosClicks + l.androidClicks + l.desktopClicks,
                0
              )
            : undefined
        }
        onOpenSignIn={() => {
          clearAuthError();
          setPendingAction('signin');
          setAuthModalOpen(true);
        }}
      />

      {/* Main Asymmetric Hero + 3D Layered Glassmorphism Workbench */}
      <main className="relative z-20 flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pt-6 pb-16 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Hero Pitch + Dual Pill CTAs + Bottom-Left Telemetry Widgets */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.2, 0, 0, 1] }}
            className="lg:col-span-5 flex flex-col gap-8"
          >
            <div className="flex flex-col gap-4">
              <span className="font-body text-label-md text-mint-signal tracking-wide">
                Smart app routing • Zero upfront login
              </span>

              <h1 className="font-display uppercase text-display-hero-mobile lg:text-display-hero hero-green-glass text-balance">
                One link. Every app store.
              </h1>

              <div className="flex flex-col gap-2.5 max-w-full">
                <p className="font-body text-body-lead text-ink-secondary text-pretty max-w-prose">
                  Share one smart URL everywhere. Preview
                </p>
                <span className="obelisk-routing-callout">
                  instant native store routing
                </span>
                <p className="font-body text-body-lead text-ink-secondary text-pretty max-w-prose">
                  across the Apple App Store, Google Play, and desktop QR fallback before you sign in.
                </p>
              </div>
            </div>

            {/* Dual Pill CTAs (Solid White Pill + Dark Glass Pill) */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                id="hero-publish-btn"
                type="button"
                disabled={submittingAction !== null}
                onClick={() => handleGatedAction('publish')}
                className="snow-cap-btn inline-flex items-center justify-center gap-2 rounded-full bg-pill-light text-pill-dark px-6 py-3 font-body text-label-md hover:opacity-95 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {submittingAction === 'publish' ? (
                  <Loader2 className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />
                ) : (
                  <Rocket className="w-[18px] h-[18px]" aria-hidden="true" />
                )}
                <span>Publish &amp; copy link</span>
              </button>
              <button
                id="hero-cycle-btn"
                type="button"
                onClick={cyclePresets}
                className="hud-edge-sm snow-cap-btn inline-flex items-center justify-center gap-2 rounded-full glass-subcard px-6 py-3 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan whitespace-nowrap shrink-0"
              >
                <span>Cycle studio presets</span>
              </button>
            </div>

            {/* Bottom-Left Live Telemetry Widgets (Bar Chart + Circular Ring) */}
            <motion.div
              id="telemetry"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.08, ease: [0.2, 0, 0, 1] }}
              className="grid grid-cols-2 gap-4 pt-2"
            >
              {/* Mini Bar Chart Glass Card */}
              <div className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-4 flex flex-col gap-3 hover:border-glass-border-bright transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-body text-label-xs text-ink-secondary">Store split</span>
                  <span className="font-mono text-mono-sm text-mint-signal">
                    {telemetrySummary.isLiveData ? 'Synced' : 'Live'}
                  </span>
                </div>
                <div className="flex items-end gap-2 h-12 pt-1" aria-hidden="true">
                  <div
                    className="flex-1 bg-neon-blue/35 rounded-t transition-all duration-300"
                    style={{ height: `${telemetrySummary.bars[0]}%` }}
                  />
                  <div
                    className="flex-1 bg-neon-cyan/55 rounded-t transition-all duration-300"
                    style={{ height: `${telemetrySummary.bars[1]}%` }}
                  />
                  <div
                    className="flex-1 bg-mint-signal rounded-t transition-all duration-300"
                    style={{ height: `${telemetrySummary.bars[2]}%` }}
                  />
                  <div
                    className="flex-1 bg-neon-violet/70 rounded-t transition-all duration-300"
                    style={{ height: `${telemetrySummary.bars[3]}%` }}
                  />
                  <div
                    className="flex-1 bg-neon-blue/65 rounded-t transition-all duration-300"
                    style={{ height: `${telemetrySummary.bars[4]}%` }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-mono-sm text-ink-muted tabular-nums">
                  <span>
                    <AnimatedCounter value={telemetrySummary.iosPct} suffix="% iOS" />
                  </span>
                  <span>
                    <AnimatedCounter value={telemetrySummary.androidPct} suffix="% Play" />
                  </span>
                </div>
              </div>

              {/* Circular Progress Ring Glass Card */}
              <div className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-4 flex items-center justify-between gap-3 hover:border-glass-border-bright transition-colors">
                <div className="flex flex-col gap-1">
                  <span className="font-body text-label-xs text-ink-secondary">Edge latency</span>
                  <span className="font-display uppercase text-headline-panel text-ink-primary tabular-nums">
                    <AnimatedCounter value={telemetrySummary.latencyMs} suffix="ms" />
                  </span>
                  <span className="font-body text-label-xs text-ink-muted">Direct route</span>
                </div>
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                    <circle
                      cx="24"
                      cy="24"
                      r="19"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="19"
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="5"
                      strokeDasharray="119.4"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="transition-[stroke-dashoffset] duration-300 ease-out"
                    />
                  </svg>
                  <span className="absolute font-mono text-mono-sm text-ink-primary tabular-nums">
                    <AnimatedCounter value={telemetrySummary.uptimePct} suffix="%" />
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.section>

          {/* Right Column: 3D Layered Frosted Glassmorphism Workbench & Glowing Device Showcase */}
          <motion.section
            ref={workbenchStageRef}
            id="workbench"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.16, ease: [0.2, 0, 0, 1] }}
            className="relative lg:col-span-7 workbench-3d-stage"
          >
            {/* Frosted-glass refraction orbs behind card edges */}
            <div
              className="glass-orb-mint w-36 h-36 rounded-full absolute -top-8 -left-8 pointer-events-none opacity-80"
              aria-hidden="true"
            />
            <div
              className="glass-orb-violet w-44 h-44 rounded-full absolute -bottom-10 -right-8 pointer-events-none opacity-80"
              aria-hidden="true"
            />

            <div
              ref={workbenchCardRef}
              id="workbench-3d"
              className="hud-edge snow-cap-card workbench-3d-card glass-panel rounded-xl p-6 flex flex-col gap-5"
            >
              {/* Workbench Header & Live Slug Badge */}
              <div className="layer-z-1 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-glass-border">
                <div className="flex items-center gap-3">
                  <DuoLinkAppIcon />
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-display uppercase text-headline-panel text-ink-primary">
                      Build a link and see it live
                    </h2>
                    <p className="font-body text-body-sm text-ink-muted">
                      Edit any field or switch presets to test device routing.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const targetSlug = cleanedSlug || 'starfall';
                    void copyLiveRouteUrl(targetSlug);
                    setCopiedBadge(true);
                    window.setTimeout(() => setCopiedBadge(false), 1800);
                    showToast('Link copied', `Copied live route for duolink.to/${targetSlug}`, 'success');
                  }}
                  title="Copy live routing link"
                  className="hud-edge-sm inline-flex items-center gap-2 rounded-full bg-glass-input border border-glass-border px-3.5 py-1.5 hover:border-neon-cyan transition-colors"
                >
                  {copiedBadge ? (
                    <Check className="w-4 h-4 text-mint-signal shrink-0" aria-hidden="true" />
                  ) : (
                    <Link2 className="w-4 h-4 text-neon-cyan shrink-0" aria-hidden="true" />
                  )}
                  <span id="live-slug-badge" className="font-mono text-mono-md text-ink-primary">
                    duolink.to/{cleanedSlug || 'your-app'}
                  </span>
                </button>
              </div>

              {/* Studio Preset Selector Pills */}
              <div id="presets" className="flex flex-wrap items-center gap-2">
                <span className="font-body text-label-xs text-ink-muted mr-1">Presets:</span>
                {PRESET_ORDER.map((key) => {
                  const preset = STUDIO_PRESETS[key];
                  const isActive = activePresetKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-preset={key}
                      onClick={() => applyPreset(key)}
                      className={`preset-pill rounded-full px-3.5 py-1.5 font-body text-label-xs transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-pill-light text-pill-dark'
                          : 'glass-subcard text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Dark Glass Inputs with HUD Edge Brackets & Live Validation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-1.5 md:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-label-xs text-ink-secondary">
                      Custom Duo Link slug
                    </span>
                    <span
                      id="slug-status-badge"
                      className={`inline-flex items-center gap-1.5 font-mono text-mono-sm ${
                        checkingSlug
                          ? 'text-ink-muted'
                          : slugAvailability === 'available' || slugAvailability === 'owned'
                          ? 'text-mint-signal'
                          : 'text-rose-400'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          checkingSlug
                            ? 'bg-ink-muted'
                            : slugAvailability === 'available' || slugAvailability === 'owned'
                            ? 'bg-mint-signal'
                            : 'bg-rose-400'
                        }`}
                        aria-hidden="true"
                      />
                      {checkingSlug
                        ? 'Checking...'
                        : slugAvailability === 'owned'
                        ? 'Yours — ready to update'
                        : slugAvailability === 'available'
                        ? 'Available'
                        : slugAvailability === 'taken'
                        ? 'Taken — try another'
                        : 'Min 2 chars (a-z, 0-9, -)'}
                    </span>
                  </div>
                  <div
                    id="slug-input-wrap"
                    className="hud-edge-sm flex items-center rounded-sm bg-glass-input border border-glass-border focus-within:border-neon-cyan"
                  >
                    <span className="px-3.5 py-2.5 font-mono text-mono-sm text-ink-muted border-r border-glass-border select-none shrink-0">
                      duolink.to/
                    </span>
                    <input
                      id="input-slug"
                      type="text"
                      value={slugRaw}
                      maxLength={50}
                      onChange={(e) => {
                        setActivePresetKey(null);
                        setSlugRaw(e.target.value);
                        setAppName(deriveAppNameFromSlug(sanitizeSlug(e.target.value)));
                      }}
                      placeholder="your-app"
                      className="w-full border-0 bg-transparent px-3.5 py-2.5 font-mono text-mono-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-0"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">
                    Apple App Store URL
                  </span>
                  <div className="hud-edge-sm relative flex items-center rounded-sm">
                    <Smartphone
                      aria-hidden="true"
                      className="w-4 h-4 absolute left-3 text-ink-muted pointer-events-none"
                    />
                    <input
                      id="input-ios"
                      type="url"
                      value={iosUrl}
                      maxLength={500}
                      onChange={(e) => {
                        setActivePresetKey(null);
                        setIosUrl(e.target.value);
                      }}
                      inputMode="url"
                      className="w-full rounded-sm bg-glass-input border border-glass-border pl-9 pr-3.5 py-2.5 font-mono text-mono-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none focus:ring-0"
                    />
                  </div>
                  <span
                    id="ios-url-feedback"
                    className={`font-mono text-mono-sm ${
                      iosOk ? 'text-mint-signal' : 'text-amber-300'
                    }`}
                  >
                    {iosOk ? 'Valid apps.apple.com route' : 'Use an https://apps.apple.com/... URL'}
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-xs text-ink-secondary">
                    Google Play URL
                  </span>
                  <div className="hud-edge-sm relative flex items-center rounded-sm">
                    <Play
                      aria-hidden="true"
                      className="w-4 h-4 absolute left-3 text-ink-muted pointer-events-none"
                    />
                    <input
                      id="input-android"
                      type="url"
                      value={androidUrl}
                      maxLength={500}
                      onChange={(e) => {
                        setActivePresetKey(null);
                        setAndroidUrl(e.target.value);
                      }}
                      inputMode="url"
                      className="w-full rounded-sm bg-glass-input border border-glass-border pl-9 pr-3.5 py-2.5 font-mono text-mono-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none focus:ring-0"
                    />
                  </div>
                  <span
                    id="android-url-feedback"
                    className={`font-mono text-mono-sm ${
                      androidOk ? 'text-mint-signal' : 'text-amber-300'
                    }`}
                  >
                    {androidOk
                      ? 'Valid play.google.com route'
                      : 'Use an https://play.google.com/store/apps/... URL'}
                  </span>
                </label>
              </div>

              {/* Glowing 3D Layered Glass Device Simulator */}
              <div
                id="sim-card-3d"
                className={`hud-edge snow-cap-card layer-z-2 glass-phone-frame rounded-lg p-5 flex flex-col gap-4 ${
                  simSwapping ? 'sim-swap' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-display uppercase text-title-card text-ink-primary">
                    Live visitor simulation
                  </span>
                  <div
                    className="inline-flex rounded-full bg-glass-input border border-glass-border p-1 gap-1"
                    role="tablist"
                    aria-label="Visitor device simulator"
                  >
                    {(
                      [
                        { id: 'ios', label: 'iOS' },
                        { id: 'android', label: 'Android' },
                        { id: 'desktop', label: 'Desktop' },
                      ] as const
                    ).map((tab) => {
                      const selected = activeDevice === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          data-device={tab.id}
                          onClick={() => {
                            setActiveDevice(tab.id);
                            triggerSimSwap();
                          }}
                          className={`device-tab inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-body text-label-xs transition-colors whitespace-nowrap shrink-0 ${
                            selected
                              ? 'bg-pill-light text-pill-dark'
                              : 'bg-transparent text-ink-secondary hover:text-ink-primary'
                          }`}
                        >
                          {tab.id === 'ios' && (
                            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {tab.id === 'android' && (
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {tab.id === 'desktop' && (
                            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="hud-edge-sm glass-subcard rounded-md p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-sm bg-glass-input border border-glass-border-bright flex items-center justify-center text-neon-cyan shrink-0">
                      {activeDevice === 'ios' && (
                        <Smartphone className="w-5 h-5" aria-hidden="true" />
                      )}
                      {activeDevice === 'android' && (
                        <Play className="w-5 h-5" aria-hidden="true" />
                      )}
                      {activeDevice === 'desktop' && (
                        <QrCode className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          id="sim-os-badge"
                          className="rounded-full bg-mint-bg text-mint-signal px-2.5 py-0.5 font-body text-label-xs"
                        >
                          {simContent.osBadge}
                        </span>
                        <span className="font-mono text-mono-sm text-ink-muted tabular-nums">
                          <AnimatedCounter value={telemetrySummary.latencyMs} prefix="~" suffix="ms" />
                        </span>
                      </div>
                      <h3
                        id="sim-title"
                        className="font-display uppercase text-title-card text-ink-primary"
                      >
                        {simContent.title}
                      </h3>
                      <p id="sim-url" className="font-mono text-mono-sm text-neon-cyan break-all">
                        {simContent.url}
                      </p>
                    </div>
                  </div>

                  {activeDevice === 'desktop' && (
                    <div className="hidden sm:flex bg-white p-1.5 rounded-sm shrink-0 shadow-md">
                      <QRCodeSVG value={simContent.qrValue} size={64} level="M" />
                    </div>
                  )}
                </div>

                {/* Live Simulator Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="font-mono text-[11px] text-ink-muted">
                    {currentOwnedLink ? (
                      <>
                        Live in workspace ·{' '}
                        <AnimatedCounter
                          value={
                            currentOwnedLink.iosClicks +
                            currentOwnedLink.androidClicks +
                            currentOwnedLink.desktopClicks
                          }
                          suffix=" recorded hits"
                          formatLocale
                        />
                      </>
                    ) : (
                      'Interactive preview · Ready to publish'
                    )}
                  </span>
                  <div className="flex items-center gap-3">
                    {currentOwnedLink && (
                      <button
                        type="button"
                        disabled={Boolean(simulatingHit)}
                        onClick={() => handleSimulateHit(currentOwnedLink, activeDevice)}
                        className="inline-flex items-center gap-1 font-body text-label-xs text-mint-signal hover:opacity-90 transition-opacity whitespace-nowrap disabled:opacity-50"
                      >
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {simulatingHit ? 'Logging...' : `Log ${activeDevice.toUpperCase()} hit`}
                        </span>
                      </button>
                    )}
                    <Link
                      href={`/l/${cleanedSlug || 'starfall'}`}
                      className="inline-flex items-center gap-1 font-body text-label-xs text-neon-cyan hover:text-ink-primary transition-colors whitespace-nowrap"
                    >
                      <span>Open live router</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Footer Gated Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <span className="font-body text-body-sm text-ink-muted">
                  {user
                    ? 'Signed in via Google. Changes sync directly to your workspace.'
                    : 'Explore freely. Google sign-in triggers only when publishing.'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    id="save-draft-btn"
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => handleGatedAction('draft')}
                    className="snow-cap-btn rounded-full glass-subcard px-4 py-2 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {submittingAction === 'draft' ? 'Saving...' : 'Save to workspace'}
                  </button>
                  <button
                    id="publish-btn"
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => handleGatedAction('publish')}
                    className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-70"
                  >
                    {submittingAction === 'publish' ? (
                      <Loader2 className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />
                    ) : (
                      <Rocket className="w-[18px] h-[18px]" aria-hidden="true" />
                    )}
                    <span>Publish &amp; copy</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        </div>
      </main>

      {/* Below-the-Fold Workspace & Live Telemetry Console */}
      <WorkspaceSection
        isSignedIn={Boolean(user)}
        userName={firstName}
        links={userLinks}
        loadingLinks={loadingLinks}
        selectedSlugForLog={selectedSlugForLog}
        clickEvents={clickEvents}
        loadingClicks={loadingClicks}
        simulatingHit={simulatingHit}
        onSelectLinkForLog={(slug) => setSelectedSlugOverride(slug)}
        onEditLink={handleEditSavedLink}
        onCopyLiveLink={(slug) => {
          void copyLiveRouteUrl(slug);
          showToast('Live route copied', `Copied link for duolink.to/${slug}`, 'success');
        }}
        onDeleteLink={handleDeleteLink}
        onSimulateHit={handleSimulateHit}
        onOpenSignIn={() => {
          clearAuthError();
          setPendingAction('signin');
          setAuthModalOpen(true);
        }}
      />

      {/* Simplistic Landing Page FAQ Accordion */}
      <LandingFaqSection />

      {/* Shared Glassmorphism Footer */}
      <SiteFooter />

      {/* Confirmation Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            id="publish-toast"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 glass-panel rounded-md px-5 py-3.5 flex items-center gap-3 border border-glass-border-bright max-w-sm"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-mint-signal shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-body text-label-md text-ink-primary">{toast.title}</span>
              <span
                id="toast-desc"
                className={`font-mono text-mono-sm truncate ${
                  toast.tone === 'success' ? 'text-neon-cyan' : 'text-rose-300'
                }`}
              >
                {toast.description}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Just-in-Time Google Sign-In Glass Modal */}
      <GoogleAuthModal
        open={authModalOpen}
        slug={cleanedSlug || 'starfall'}
        intent={pendingAction}
        signingIn={signingIn}
        errorMessage={authError}
        onClose={() => {
          clearAuthError();
          setAuthModalOpen(false);
        }}
        onContinueWithGoogle={handleContinueWithGoogle}
      />
    </div>
  );
}
