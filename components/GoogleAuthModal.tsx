'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Loader2, ShieldCheck, LogIn } from 'lucide-react';

interface GoogleAuthModalProps {
  open: boolean;
  slug: string;
  intent: 'publish' | 'draft' | 'signin';
  signingIn: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onContinueWithGoogle: () => void;
}

export function GoogleAuthModal({
  open,
  slug,
  intent,
  signingIn,
  errorMessage,
  onClose,
  onContinueWithGoogle,
}: GoogleAuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !signingIn) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, signingIn, onClose]);

  const title =
    intent === 'draft'
      ? 'Sign in with Google to save draft'
      : intent === 'signin'
      ? 'Sign in to Duo Link Studio'
      : 'Sign in with Google to publish';

  const subtitle =
    intent === 'draft'
      ? 'Save this Duo Link draft safely in your private workspace.'
      : intent === 'signin'
      ? 'Access your saved slugs, live links, and routing analytics.'
      : 'Your Duo Link draft is ready to go live.';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#06080E]/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-glass-title"
          aria-describedby="modal-glass-desc modal-glass-body"
          onClick={(e) => {
            if (e.target === e.currentTarget && !signingIn) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="hud-edge glass-panel rounded-lg p-6 w-full max-w-md text-ink-primary"
          >
            <header className="flex items-start justify-between gap-4 mb-4">
              <div className="flex flex-col gap-1">
                <h2
                  id="modal-glass-title"
                  className="font-display uppercase text-headline-panel text-ink-primary"
                >
                  {title}
                </h2>
                <p id="modal-glass-desc" className="font-body text-body-sm text-ink-muted">
                  {subtitle}
                </p>
              </div>
              <button
                id="modal-close-btn"
                type="button"
                disabled={signingIn}
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center rounded-full glass-subcard p-2 text-ink-secondary hover:text-ink-primary transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            <div id="modal-glass-body" className="flex flex-col gap-4 mb-6">
              <div className="rounded-sm bg-glass-input border border-glass-border px-4 py-3 flex items-center justify-between gap-2">
                <span className="font-body text-label-xs text-ink-muted">Draft slug</span>
                <span
                  id="modal-draft-slug"
                  className="font-mono text-mono-md text-neon-cyan truncate"
                >
                  duolink.to/{slug || 'your-app'}
                </span>
              </div>

              <p className="font-body text-body-sm text-ink-secondary">
                Sign in once with Google to claim this slug, copy your live link, and unlock iOS
                vs. Android click analytics.
              </p>

              <div className="flex items-center gap-2 font-body text-label-xs text-mint-signal">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Verified Google account required to claim custom routes</span>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-sm bg-rose-500/15 border border-rose-400/40 px-3.5 py-2.5 font-body text-body-sm text-rose-200"
                >
                  {errorMessage}
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                id="modal-keep-exploring-btn"
                type="button"
                disabled={signingIn}
                onClick={onClose}
                className="rounded-full glass-subcard px-4 py-2 font-body text-label-md text-ink-primary hover:border-glass-border-bright transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                Keep exploring
              </button>
              <button
                id="modal-google-continue-btn"
                type="button"
                disabled={signingIn}
                onClick={onContinueWithGoogle}
                className="inline-flex items-center gap-2 rounded-full bg-pill-light text-pill-dark px-5 py-2 font-body text-label-md hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-70"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <LogIn className="w-4 h-4 text-neon-blue shrink-0" aria-hidden="true" />
                )}
                <span>{signingIn ? 'Connecting...' : 'Continue with Google'}</span>
              </button>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
