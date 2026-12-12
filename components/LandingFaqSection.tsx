'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { WHATSAPP_CONTACT_URL } from './SiteFooter';
import { LANDING_FAQ_ITEMS } from '@/lib/faqData';

export function LandingFaqSection() {
  const [openId, setOpenId] = useState<string | null>(LANDING_FAQ_ITEMS[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="landing-faq-heading"
      className="relative z-20 w-full max-w-[1280px] mx-auto px-6 sm:px-8 pb-16 pt-2"
    >
      <div className="snow-cap-card glass-panel rounded-xl px-6 py-7 sm:px-8 sm:py-8 flex flex-col gap-6 border border-glass-border">
        {/* Clean Minimal Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-glass-border">
          <div className="flex flex-col gap-1.5">
            <h2
              id="landing-faq-heading"
              className="font-display uppercase text-headline-panel text-ink-primary text-balance"
            >
              Frequently Asked Questions
            </h2>
            <p className="font-body text-body-sm text-ink-secondary">
              Straight answers on smart store routing, QR fallbacks, and workspace links.
            </p>
          </div>

          <a
            href={WHATSAPP_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-body text-label-xs text-mint-signal hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 w-fit"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ask on WhatsApp</span>
          </a>
        </div>

        {/* Simplistic Question -> Dropdown Answer List */}
        <div className="divide-y divide-glass-border">
          {LANDING_FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const buttonId = `landing-faq-btn-${item.id}`;
            const panelId = `landing-faq-panel-${item.id}`;

            return (
              <div key={item.id} className="first:pt-0 last:pb-0">
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full py-4 sm:py-4.5 flex items-center justify-between gap-4 text-left group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan rounded-sm"
                >
                  <span
                    className={`font-body font-medium text-[15px] sm:text-[16px] leading-snug transition-colors ${
                      isOpen
                        ? 'text-ink-primary'
                        : 'text-ink-secondary group-hover:text-ink-primary'
                    }`}
                  >
                    {item.question}
                  </span>

                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isOpen
                        ? 'text-mint-signal bg-mint-signal/12'
                        : 'text-ink-muted group-hover:text-ink-primary'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-4 sm:pb-5 pr-8 font-body text-body-sm sm:text-[14px] leading-relaxed text-ink-muted max-w-3xl">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
