'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BarChart3, ArrowUpRight, LogIn, Plus, Sparkles } from 'lucide-react';
import { useFirebaseAuth } from './FirebaseProvider';
import { AnimatedCounter } from './AnimatedCounter';

const emptySubscribe = () => () => {};

function getGreetingLabel(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

interface UserWelcomeStripProps {
  currentPage: 'home' | 'workspace' | 'contact' | 'route';
  pageContext: string;
  linksCount?: number;
  totalRedirects?: number;
  onOpenSignIn?: () => void;
}

export function UserWelcomeStrip({
  currentPage,
  pageContext,
  linksCount,
  totalRedirects,
  onOpenSignIn,
}: UserWelcomeStripProps) {
  const { user, authReady } = useFirebaseAuth();
  const [avatarFailed, setAvatarFailed] = useState(false);

  const greeting = useSyncExternalStore(emptySubscribe, getGreetingLabel, () => 'Welcome back');

  const displayName = user?.displayName?.trim() || 'Studio Creator';
  const firstName = displayName.split(' ')[0] || 'Creator';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'DL';

  const photoUrl =
    user?.photoURL && /^https:\/\/lh3\.googleusercontent\.com\//i.test(user.photoURL)
      ? user.photoURL
      : null;

  return (
    <section
      aria-label="Personalized account welcome"
      className="relative z-20 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pt-5"
    >
      <div className="snow-cap-card glass-subcard rounded-lg px-4 py-3 sm:px-5 sm:py-3.5 border border-glass-border flex flex-wrap items-center justify-between gap-4">
        {/* Left: User Identity & Warm Greeting */}
        <div className="flex items-center gap-3.5 min-w-0">
          {user ? (
            photoUrl && !avatarFailed ? (
              <div className="relative w-10 h-10 rounded-full overflow-hidden border border-mint-signal/45 shrink-0 bg-glass-input">
                <Image
                  src={photoUrl}
                  alt={displayName}
                  fill
                  sizes="40px"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-mint-signal/25 via-neon-cyan/20 to-neon-violet/30 border border-mint-signal/40 flex items-center justify-center font-display text-lg text-ink-primary shrink-0">
                {initials}
              </div>
            )
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-blue/25 via-neon-cyan/20 to-neon-violet/25 border border-glass-border-bright flex items-center justify-center text-neon-cyan shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
          )}

          <div className="flex flex-col min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="font-body font-semibold text-[15px] text-ink-primary truncate">
                {user
                  ? `${greeting}, ${displayName}`
                  : authReady
                  ? `${greeting} — Welcome to Duo Link Studio`
                  : 'Welcome to Duo Link Studio'}
              </p>
              {user && (
                <span className="font-mono text-[12px] text-mint-signal whitespace-nowrap">
                  {firstName}&apos;s Workspace
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-[12px] text-ink-muted">
              <span>{pageContext}</span>
              {user?.email && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-ink-secondary truncate max-w-[220px]">
                    {user.email}
                  </span>
                </>
              )}
              {user && typeof linksCount === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
                    <AnimatedCounter value={linksCount} formatLocale />{' '}
                    {linksCount === 1 ? 'link' : 'links'}
                  </span>
                </>
              )}
              {user && typeof totalRedirects === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-neon-cyan tabular-nums">
                    <AnimatedCounter value={totalRedirects} suffix=" redirects" formatLocale />
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Single Contextual Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            currentPage === 'workspace' ? (
              <Link
                href="/#workbench"
                className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create smart link</span>
              </Link>
            ) : (
              <Link
                href="/workspace"
                className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <BarChart3 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Open Analytics Workspace</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )
          ) : onOpenSignIn ? (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 text-neon-blue" aria-hidden="true" />
              <span>Sign in for personal workspace</span>
            </button>
          ) : (
            <Link
              href="/workspace"
              className="snow-cap-btn inline-flex items-center gap-1.5 rounded-full bg-pill-light text-pill-dark px-4 py-2 font-body text-label-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Open Workspace</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
