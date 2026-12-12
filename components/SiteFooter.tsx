'use client';

import Link from 'next/link';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { DuoLinkLogo } from './BrandAsset';

export const WHATSAPP_NUMBER_DISPLAY = '+237 670 858 875';
export const WHATSAPP_CONTACT_URL =
  'https://wa.me/237670858875?text=Hi%20Duo%20Link%2C%20I%27d%20like%20to%20get%20in%20touch!';

export function SiteFooter() {
  return (
    <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pb-10 pt-2">
      <div className="snow-cap-card glass-subcard rounded-lg px-6 py-6 sm:px-8 flex flex-col gap-6 border border-glass-border">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Brand & Tagline */}
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className="inline-flex items-center w-fit focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-signal rounded-sm"
            >
              <DuoLinkLogo />
            </Link>
            <p className="font-body text-body-sm text-ink-muted max-w-sm">
              One smart link for Apple App Store, Google Play, and desktop QR routing.
            </p>
          </div>

          {/* Clean Single-Line Navigation Links */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            <Link
              href="/#workbench"
              className="font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Sandbox
            </Link>
            <Link
              href="/#presets"
              className="font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Presets
            </Link>
            <Link
              href="/workspace"
              className="font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Analytics Workspace
            </Link>
            <Link
              href="/#faq"
              className="font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </Link>
            <Link
              href="/l/starfall"
              className="inline-flex items-center gap-1 font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              <span>Live Demo</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="font-body text-label-md text-ink-secondary hover:text-ink-primary transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </Link>
            <a
              href={WHATSAPP_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-body text-label-md text-mint-signal hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </nav>
        </div>

        {/* Quiet Copyright Divider Row */}
        <div className="pt-4 border-t border-glass-border flex flex-wrap items-center justify-between gap-3 font-body text-label-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span>© {new Date().getFullYear()} Duo Link</span>
            <span aria-hidden="true">·</span>
            <span>Smart App Routing</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[12px] text-ink-muted">
            <span>WhatsApp {WHATSAPP_NUMBER_DISPLAY}</span>
            <span aria-hidden="true">·</span>
            <span>iOS / Android / Desktop QR</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
