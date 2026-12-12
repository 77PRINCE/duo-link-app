'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Link2 } from 'lucide-react';
import { DUO_LINK_ASSETS } from '@/lib/presets';

export function DuoLinkAppIcon({
  className = 'w-10 h-10',
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-[22%] bg-gradient-to-br from-neon-blue via-neon-cyan to-neon-violet border border-glass-border-bright flex items-center justify-center text-white shrink-0`}
      >
        <Link2 className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <span
      className={`${className} relative inline-block overflow-hidden rounded-[22%] border border-glass-border-bright bg-[#0D1038] shadow-[0_6px_18px_rgba(59,130,246,0.3)] shrink-0`}
    >
      <Image
        src={DUO_LINK_ASSETS.iconUrl}
        alt="Duo Link icon"
        fill
        sizes="48px"
        priority={priority}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="object-cover object-center scale-[1.26]"
      />
    </span>
  );
}

export function DuoLinkLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <DuoLinkAppIcon className="w-8 h-8" priority />
      <span className="font-display uppercase text-[25px] leading-none tracking-[0.04em] text-ink-primary">
        Duo Link
      </span>
    </span>
  );
}
