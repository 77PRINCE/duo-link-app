'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Link2 } from 'lucide-react';
import { DUO_LINK_ASSETS } from '@/lib/presets';

export function DuoLinkLogo() {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="inline-flex items-center gap-2 font-display uppercase text-title-card tracking-wide text-ink-primary whitespace-nowrap shrink-0">
        <span className="w-7 h-7 rounded-sm bg-mint-bg border border-mint-signal/40 flex items-center justify-center text-mint-signal">
          <Link2 className="w-4 h-4" aria-hidden="true" />
        </span>
        Duo Link
      </span>
    );
  }

  return (
    <Image
      src={DUO_LINK_ASSETS.logoUrl}
      alt="Duo Link — One link. The right destination."
      width={128}
      height={32}
      priority
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-8 w-auto object-contain"
    />
  );
}

export function DuoLinkAppIcon({ className = 'w-10 h-10' }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-sm bg-gradient-to-br from-mint-signal/25 via-neon-cyan/20 to-neon-violet/30 border border-glass-border-bright flex items-center justify-center text-mint-signal shrink-0`}
      >
        <Link2 className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={DUO_LINK_ASSETS.iconUrl}
      alt="Duo Link app icon"
      width={40}
      height={40}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} rounded-sm object-cover border border-glass-border-bright shrink-0`}
    />
  );
}
