'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  motion,
  AnimatePresence,
  useAnimationFrame,
  useMotionValue,
  useSpring,
} from 'motion/react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Clock,
  Globe,
  LogIn,
  ArrowLeft,
  Sparkles,
  Lock,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { ParticleMeshCanvas } from './ParticleMeshCanvas';
import { WinterAtmosphere } from './WinterAtmosphere';
import { SantaHatBadge } from './SantaHatBadge';
import { DuoLinkAppIcon, DuoLinkLogo } from './BrandAsset';
import {
  SiteFooter,
  WHATSAPP_CONTACT_URL,
  WHATSAPP_NUMBER_DISPLAY,
} from './SiteFooter';
import { ContactFaqAccordion } from './ContactFaqAccordion';
import { GoogleAuthModal } from './GoogleAuthModal';
import { UserWelcomeStrip } from './UserWelcomeStrip';
import { useFirebaseAuth } from './FirebaseProvider';
import {
  ContactMessageRecord,
  ContactTopic,
  getUserContactMessages,
  saveContactMessageToFirestore,
} from '@/lib/contactService';

const TOPICS: { id: ContactTopic; label: string }[] = [
  { id: 'support', label: 'Support' },
  { id: 'custom-domain', label: 'Custom Domain' },
  { id: 'partnership', label: 'Partnership' },
  { id: 'feedback', label: 'Feedback' },
];

const emptySubscribe = () => () => {};
function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ContactPageClient() {
  const { user, authReady, signingIn, authError, signInWithGoogle, clearAuthError } =
    useFirebaseAuth();

  const prefersReducedMotion = useSyncExternalStore(
    emptySubscribe,
    getReducedMotionSnapshot,
    () => false
  );

  // Form state (user edits override signed-in defaults cleanly without setState in useEffect)
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [topic, setTopic] = useState<ContactTopic>('support');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const name = nameInput ?? (user?.displayName || '');
  const email = emailInput ?? (user?.email || '');

  // Stability state: wobbly when idle, completely rock-solid when mouse is on it or typing/focused
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<number | null>(null);

  // Submission & auth modal state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    ticketId: string;
    receivedAt: string;
    savedToCloud: boolean;
    whatsappHref: string;
  } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Signed-in user's persisted inquiry history
  const uid = user?.uid ?? null;
  const [historyState, setHistoryState] = useState<{
    uid: string | null;
    items: ContactMessageRecord[];
  }>({ uid: null, items: [] });

  const history = useMemo(
    () => (authReady && uid && historyState.uid === uid ? historyState.items : []),
    [authReady, uid, historyState]
  );

  useEffect(() => {
    if (!authReady || !uid) return;
    let cancelled = false;
    getUserContactMessages(uid)
      .then((items) => {
        if (!cancelled) {
          setHistoryState({ uid, items });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistoryState({ uid, items: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const markTyping = () => {
    setIsTyping(true);
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = window.setTimeout(() => {
      setIsTyping(false);
    }, 1800);
  };

  const isStable = prefersReducedMotion || isHovered || isFocused || isTyping || submitting;
  const isStableRef = useRef(isStable);
  useEffect(() => {
    isStableRef.current = isStable;
  }, [isStable]);

  // Organic multi-axis wobbly spring motion when idle; settles smoothly to 0 when hovered/focused/typing
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawRotate = useMotionValue(0);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawScale = useMotionValue(1);

  const springConfig = { stiffness: 150, damping: 20, mass: 0.9 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);
  const rotate = useSpring(rawRotate, springConfig);
  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);
  const scale = useSpring(rawScale, { stiffness: 180, damping: 22 });

  // Counter-phase floating orbs behind the glass card
  const rawOrb1X = useMotionValue(0);
  const rawOrb1Y = useMotionValue(0);
  const rawOrb2X = useMotionValue(0);
  const rawOrb2Y = useMotionValue(0);

  const orb1X = useSpring(rawOrb1X, { stiffness: 90, damping: 18 });
  const orb1Y = useSpring(rawOrb1Y, { stiffness: 90, damping: 18 });
  const orb2X = useSpring(rawOrb2X, { stiffness: 90, damping: 18 });
  const orb2Y = useSpring(rawOrb2Y, { stiffness: 90, damping: 18 });

  const phaseRef = useRef(0);

  useAnimationFrame((_, delta) => {
    if (isStableRef.current) {
      rawX.set(0);
      rawY.set(0);
      rawRotate.set(0);
      rawRotateX.set(0);
      rawRotateY.set(0);
      rawScale.set(1);
      rawOrb1X.set(0);
      rawOrb1Y.set(0);
      rawOrb2X.set(0);
      rawOrb2Y.set(0);
      return;
    }

    // Advance phase smoothly (clamped delta so tab switches never jump)
    const dt = Math.min(delta, 40) / 1000;
    phaseRef.current += dt;
    const t = phaseRef.current;

    // Alive, playful multi-harmonic liquid wobble
    rawX.set(Math.cos(t * 1.1) * 6 + Math.sin(t * 2.1) * 2.5);
    rawY.set(Math.sin(t * 1.55) * 10 + Math.cos(t * 0.85) * 4);
    rawRotate.set(Math.sin(t * 1.35) * 1.9 + Math.cos(t * 2.3) * 0.65);
    rawRotateX.set(Math.cos(t * 1.4) * 4.2);
    rawRotateY.set(Math.sin(t * 1.15) * 4.8);
    rawScale.set(1 + Math.sin(t * 1.8) * 0.014);

    // Orbs breathe in counter-phase
    rawOrb1X.set(Math.sin(t * 1.2) * 14);
    rawOrb1Y.set(Math.cos(t * 1.4) * 12);
    rawOrb2X.set(Math.cos(t * 1.05) * -16);
    rawOrb2Y.set(Math.sin(t * 1.3) * -12);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 5) {
      setFormError('Please write a brief message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          topic,
          message: trimmedMessage,
          website: honeypot,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        ticketId?: string;
        receivedAt?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.ticketId) {
        setFormError(data.error || 'Could not send your message. Please try again.');
        return;
      }

      let savedToCloud = false;
      if (user) {
        try {
          const saved = await saveContactMessageToFirestore({
            ticketId: data.ticketId,
            ownerId: user.uid,
            senderName: trimmedName,
            topic,
            message: trimmedMessage,
          });
          savedToCloud = true;
          setHistoryState((prev) => ({
            uid: user.uid,
            items: [saved, ...(prev.uid === user.uid ? prev.items : [])],
          }));
        } catch {
          savedToCloud = false;
        }
      }

      const waText = encodeURIComponent(
        `Hi Duo Link! [Ticket ${data.ticketId}]\nName: ${trimmedName}\nTopic: ${topic}\nMessage: ${trimmedMessage}`
      );
      setReceipt({
        ticketId: data.ticketId,
        receivedAt: data.receivedAt || new Date().toISOString(),
        savedToCloud,
        whatsappHref: `https://wa.me/237670858875?text=${waText}`,
      });
      setMessage('');
    } catch {
      setFormError('Network error while sending your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Studio';

  return (
    <div className="relative min-h-screen bg-hex-canvas flex flex-col overflow-x-hidden">
      <WinterAtmosphere />
      <ParticleMeshCanvas />

      {/* Floating Hyper Island Navigation Bar with Christmas Red Hat at Top-Right */}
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
              href="/#workbench"
              className="py-1 font-body text-label-md text-ink-muted hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Sandbox
            </Link>
            <Link
              href="/#presets"
              className="py-1 font-body text-label-md text-ink-muted hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Presets
            </Link>
            <Link
              href="/workspace"
              className="py-1 font-body text-label-md text-ink-muted hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Workspace
            </Link>
            <Link
              href="/contact"
              aria-current="page"
              className="relative py-1 font-body text-label-md text-mint-signal border-b-2 border-mint-signal whitespace-nowrap shrink-0"
            >
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full glass-subcard px-3 py-1.5 font-body text-label-xs text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Builder</span>
            </Link>
            {!user ? (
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
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full glass-subcard px-3 py-1 font-body text-label-xs text-mint-signal whitespace-nowrap">
                {firstName}
              </span>
            )}
          </div>
        </div>
      </header>

      <UserWelcomeStrip
        currentPage="contact"
        pageContext="Contact & Support · Direct team line"
        onOpenSignIn={() => {
          clearAuthError();
          setAuthModalOpen(true);
        }}
      />

      {/* Main Simplistic Contact Stage */}
      <main
        id="contact-us-container"
        className="relative z-20 flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pt-8 pb-20 flex flex-col justify-center"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Simplistic Editorial Intro */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
            className="lg:col-span-5 flex flex-col gap-7"
          >
            <div className="flex flex-col gap-4">
              <span className="font-body text-label-md text-mint-signal tracking-wide">
                Direct team line • Custom domains &amp; routing
              </span>
              <h1 className="font-display uppercase text-display-hero-mobile lg:text-display-hero hero-green-glass text-balance">
                Say hello to Duo Link.
              </h1>
              <p className="font-body text-body-lead text-ink-secondary text-pretty max-w-prose">
                Need a branded routing domain, high-volume app launch support, or a custom integration? Message us directly on WhatsApp or send a quick note below.
              </p>
              <div className="pt-1">
                <a
                  href={WHATSAPP_CONTACT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="snow-cap-btn inline-flex items-center gap-2.5 rounded-full bg-pill-light text-pill-dark px-6 py-3 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>WhatsApp {WHATSAPP_NUMBER_DISPLAY}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Quiet Unboxed Direct Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-mint-signal">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span className="font-body text-label-xs">Response time</span>
                </div>
                <span className="font-display uppercase text-title-card text-ink-primary">
                  Under 24 hours
                </span>
                <span className="font-body text-body-sm text-ink-muted">
                  Mon–Fri, studio engineering team
                </span>
              </div>

              <div className="hud-edge-sm snow-cap-card glass-subcard rounded-md p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-neon-cyan">
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  <span className="font-body text-label-xs">Custom domains</span>
                </div>
                <span className="font-display uppercase text-title-card text-ink-primary">
                  app.yourdomain.com
                </span>
                <span className="font-body text-body-sm text-ink-muted">
                  Guided CNAME DNS setup with managed HTTPS
                </span>
              </div>
            </div>
          </motion.section>

          {/* Right Column: Dynamic Alive Wobbly Glass Card (Locks Stable on Hover / Focus / Typing) */}
          <section className="relative lg:col-span-7 workbench-3d-stage">
            {/* Counter-phase breathing refraction orbs */}
            <motion.div
              style={{ x: orb1X, y: orb1Y }}
              className="glass-orb-mint w-36 h-36 rounded-full absolute -top-8 -left-8 pointer-events-none opacity-80"
              aria-hidden="true"
            />
            <motion.div
              style={{ x: orb2X, y: orb2Y }}
              className="glass-orb-violet w-44 h-44 rounded-full absolute -bottom-10 -right-8 pointer-events-none opacity-80"
              aria-hidden="true"
            />

            <motion.div
              style={{
                x,
                y,
                rotate,
                rotateX,
                rotateY,
                scale,
                transformStyle: 'preserve-3d',
              }}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onFocusCapture={() => setIsFocused(true)}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsFocused(false);
                }
              }}
              className={`hud-edge snow-cap-card glass-panel rounded-xl p-6 sm:p-7 flex flex-col gap-5 transition-colors duration-200 ${
                isStable ? 'border-neon-cyan/45' : ''
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-glass-border">
                <div className="flex items-center gap-3">
                  <DuoLinkAppIcon />
                  <div className="flex flex-col gap-0.5">
                    <h2 className="font-display uppercase text-headline-panel text-ink-primary">
                      Send a message
                    </h2>
                    <p className="font-body text-body-sm text-ink-muted">
                      Hover or click any field to steady the card while you type.
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-mono-sm transition-colors ${
                    isStable ? 'text-neon-cyan' : 'text-mint-signal'
                  }`}
                >
                  {isStable ? (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Steady</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Alive</span>
                    </>
                  )}
                </span>
              </div>

              <AnimatePresence mode="wait">
                {receipt ? (
                  <motion.div
                    key="receipt"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="py-6 flex flex-col items-center text-center gap-4"
                  >
                    <div className="w-12 h-12 rounded-full bg-mint-bg border border-mint-signal/50 flex items-center justify-center text-mint-signal">
                      <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-display uppercase text-headline-panel text-ink-primary">
                        Message received
                      </h3>
                      <p className="font-body text-body-lead text-ink-secondary max-w-md">
                        Thanks for reaching out. Your ticket reference is{' '}
                        <span className="font-mono text-neon-cyan">{receipt.ticketId}</span>.
                      </p>
                      <p className="font-body text-body-sm text-ink-muted">
                        {receipt.savedToCloud
                          ? 'Saved to your Duo Link workspace history.'
                          : 'Validated and queued by the Duo Link contact service.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <a
                        href={receipt.whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span>Continue on WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setReceipt(null)}
                        className="rounded-full glass-subcard px-5 py-2.5 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap"
                      >
                        Send another message
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-4"
                    noValidate
                  >
                    {/* Invisible honeypot field for spam protection */}
                    <input
                      type="text"
                      name="website"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="sr-only"
                    />

                    {/* Topic Selector */}
                    <div className="flex flex-col gap-2">
                      <span className="font-body text-label-xs text-ink-secondary">Topic</span>
                      <div
                        className="flex flex-wrap gap-2"
                        role="radiogroup"
                        aria-label="Inquiry topic"
                      >
                        {TOPICS.map((item) => {
                          const active = topic === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setTopic(item.id)}
                              className={`rounded-full px-3.5 py-1.5 font-body text-label-xs transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? 'bg-pill-light text-pill-dark'
                                  : 'glass-subcard text-ink-secondary hover:text-ink-primary'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Name & Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="flex flex-col gap-1.5">
                        <span className="font-body text-label-xs text-ink-secondary">
                          Your name
                        </span>
                        <div className="hud-edge-sm rounded-sm">
                          <input
                            type="text"
                            required
                            maxLength={80}
                            value={name}
                            onChange={(e) => {
                              setNameInput(e.target.value);
                              markTyping();
                            }}
                            placeholder="Alex Rivera"
                            className="w-full rounded-sm bg-glass-input border border-glass-border px-3.5 py-2.5 font-body text-body-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none"
                          />
                        </div>
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="font-body text-label-xs text-ink-secondary">
                          Work email
                        </span>
                        <div className="hud-edge-sm relative flex items-center rounded-sm">
                          <Mail
                            className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="email"
                            required
                            maxLength={160}
                            value={email}
                            onChange={(e) => {
                              setEmailInput(e.target.value);
                              markTyping();
                            }}
                            placeholder="alex@studio.app"
                            className="w-full rounded-sm bg-glass-input border border-glass-border pl-9 pr-3.5 py-2.5 font-mono text-mono-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none"
                          />
                        </div>
                      </label>
                    </div>

                    {/* Message */}
                    <label className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-body text-label-xs text-ink-secondary">
                          Message
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {message.length}/1500
                        </span>
                      </div>
                      <div className="hud-edge-sm rounded-sm">
                        <textarea
                          required
                          rows={4}
                          maxLength={1500}
                          value={message}
                          onChange={(e) => {
                            setMessage(e.target.value);
                            markTyping();
                          }}
                          placeholder="Tell us about your app, custom domain, or routing workflow..."
                          className="w-full rounded-sm bg-glass-input border border-glass-border px-3.5 py-2.5 font-body text-body-sm text-ink-primary placeholder:text-ink-muted focus:border-neon-cyan focus:outline-none resize-none"
                        />
                      </div>
                    </label>

                    {formError && (
                      <div
                        role="alert"
                        className="rounded-sm bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 flex items-center gap-2 font-body text-body-sm text-rose-200"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{formError}</span>
                      </div>
                    )}

                    {/* Submit Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="font-body text-label-xs text-ink-muted">
                        {user
                          ? 'Signed in · Ticket will also be saved to your workspace.'
                          : 'No login required to reach out.'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={`https://wa.me/237670858875?text=${encodeURIComponent(
                            message.trim()
                              ? `Hi Duo Link! (${topic})${name.trim() ? ` - ${name.trim()}` : ''}: ${message.trim()}`
                              : `Hi Duo Link! I'd like to talk about ${topic}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="snow-cap-btn inline-flex items-center gap-2 rounded-full glass-subcard px-4 py-2.5 font-body text-label-md text-mint-signal hover:border-glass-border-bright transition-colors whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Open WhatsApp</span>
                        </a>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="snow-cap-btn inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-6 py-2.5 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-70"
                        >
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Send className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{submitting ? 'Sending...' : 'Send message'}</span>
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </section>
        </div>

        {/* Compact Persisted Inquiry History (Only when signed in and user has submitted tickets) */}
        {user && history.length > 0 && (
          <section className="mt-12 snow-cap-card glass-subcard rounded-lg p-6 border border-glass-border flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-glass-border">
              <h2 className="font-display uppercase text-title-card text-ink-primary">
                Your Recent Inquiries
              </h2>
              <span className="font-mono text-mono-sm text-mint-signal tabular-nums">
                {history.length} saved
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {history.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="rounded-sm bg-glass-input border border-glass-border p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-mono-sm">
                    <span className="text-neon-cyan">{item.ticketId}</span>
                    <span className="text-ink-muted capitalize">{item.topic}</span>
                  </div>
                  <p className="font-body text-body-sm text-ink-secondary line-clamp-2">
                    {item.message}
                  </p>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {new Date(item.createdAtMs).toLocaleDateString()} · Received
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
        {/* Dynamic Gradient Interactive FAQ Accordion */}
        <ContactFaqAccordion
          onAskAboutTopic={(selectedTopic, promptText) => {
            setReceipt(null);
            setTopic(selectedTopic);
            setMessage(promptText);
            setFormError(null);
            markTyping();
            document
              .getElementById('contact-us-container')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </main>

      <SiteFooter />

      <GoogleAuthModal
        open={authModalOpen}
        slug="studio"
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
