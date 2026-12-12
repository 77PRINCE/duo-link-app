'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  Globe,
  Webhook,
  Smartphone,
  ArrowUpRight,
  Sparkles,
  Layers,
} from 'lucide-react';
import type { ContactTopic } from '@/lib/contactService';

type FaqCategory = 'all' | 'routing' | 'domains' | 'webhooks';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  categoryLabel: string;
  contactTopic: ContactTopic;
  question: string;
  answer: string;
  highlights: string[];
  gradientFrame: string;
  gradientSurface: string;
  accentText: string;
  iconBg: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'routing-detection',
    category: 'routing',
    categoryLabel: 'App Store Redirection',
    contactTopic: 'support',
    question: 'How does Duo Link detect iOS, Android, and desktop visitors automatically?',
    answer:
      'Every published route (/l/your-slug) evaluates the visitor platform on arrival and resolves the right native destination in ~110ms. iPhone and iPad visitors go straight to your Apple App Store listing, Android devices open Google Play directly, and desktop browsers render a branded landing card with a scannable QR code plus both store buttons.',
    highlights: ['Apple App Store (iOS)', 'Google Play (Android)', 'Desktop QR Fallback'],
    gradientFrame: 'from-mint-signal/70 via-neon-cyan/55 to-neon-blue/40',
    gradientSurface:
      'from-mint-signal/15 via-neon-cyan/10 to-transparent',
    accentText: 'text-mint-signal',
    iconBg: 'from-mint-signal/25 to-neon-cyan/25 border-mint-signal/40 text-mint-signal',
  },
  {
    id: 'routing-edit-live',
    category: 'routing',
    categoryLabel: 'App Store Redirection',
    contactTopic: 'support',
    question: 'Can I update my App Store or Google Play URLs after sharing or printing QR codes?',
    answer:
      'Yes. Because your Duo Link slug points to your live workspace configuration in Firestore, you can edit either destination store URL at any time from Build a link and see it live without breaking existing social links, ad campaigns, or printed QR codes.',
    highlights: ['Dynamic destination editing', 'Zero broken QR codes', 'Instant Firestore sync'],
    gradientFrame: 'from-neon-cyan/70 via-mint-signal/50 to-neon-violet/45',
    gradientSurface:
      'from-neon-cyan/15 via-mint-signal/10 to-transparent',
    accentText: 'text-neon-cyan',
    iconBg: 'from-neon-cyan/25 to-mint-signal/25 border-neon-cyan/40 text-neon-cyan',
  },
  {
    id: 'domain-connect',
    category: 'domains',
    categoryLabel: 'Custom Domains',
    contactTopic: 'custom-domain',
    question: 'How do I connect a branded custom domain like app.yourdomain.com?',
    answer:
      'Point a single CNAME record from your DNS provider (Cloudflare, Route 53, GoDaddy, or Namecheap) to our edge routing endpoint. Once verified, Duo Link automatically provisions TLS/SSL certificates so your short links and QR codes serve cleanly under your own brand with zero downtime.',
    highlights: ['Single CNAME DNS record', 'Automatic HTTPS / SSL', 'Branded short slugs'],
    gradientFrame: 'from-neon-blue/75 via-neon-cyan/60 to-neon-violet/50',
    gradientSurface:
      'from-neon-blue/15 via-neon-cyan/10 to-transparent',
    accentText: 'text-neon-cyan',
    iconBg: 'from-neon-blue/25 to-neon-cyan/25 border-neon-cyan/40 text-neon-cyan',
  },
  {
    id: 'domain-multiple-apps',
    category: 'domains',
    categoryLabel: 'Custom Domains',
    contactTopic: 'custom-domain',
    question: 'Can one custom domain host links for multiple apps or launch campaigns?',
    answer:
      'Yes. You can organize unlimited distinct slugs under a single studio domain—such as app.yourdomain.com/starfall, /pixel-drift, or campaign-specific slugs—each with its own independent Apple App Store route, Google Play route, and iOS vs. Android click telemetry feed.',
    highlights: ['Multi-slug studio routing', 'Per-slug click analytics', 'Draft & published modes'],
    gradientFrame: 'from-neon-cyan/65 via-neon-blue/60 to-mint-signal/45',
    gradientSurface:
      'from-neon-cyan/15 via-neon-blue/10 to-transparent',
    accentText: 'text-neon-cyan',
    iconBg: 'from-neon-cyan/25 to-neon-blue/25 border-neon-blue/45 text-neon-cyan',
  },
  {
    id: 'webhook-setup',
    category: 'webhooks',
    categoryLabel: 'Webhook Setup',
    contactTopic: 'partnership',
    question: 'How do I configure CONTACT_WEBHOOK_URL to receive instant form alerts?',
    answer:
      'Create an incoming HTTPS webhook URL in Slack, Discord, Zapier, Make, or a form-to-email relay, then add it to your environment secrets as CONTACT_WEBHOOK_URL. Every validated submission to /api/contact is automatically forwarded as structured JSON containing the ticketId, sender name, email, topic, message, and ISO timestamp.',
    highlights: ['Slack / Discord / Zapier ready', 'Structured JSON payload', 'Built-in spam & rate guard'],
    gradientFrame: 'from-neon-violet/75 via-neon-cyan/55 to-mint-signal/45',
    gradientSurface:
      'from-neon-violet/18 via-neon-cyan/10 to-transparent',
    accentText: 'text-purple-300',
    iconBg: 'from-neon-violet/30 to-neon-cyan/20 border-neon-violet/45 text-purple-300',
  },
  {
    id: 'webhook-backend',
    category: 'webhooks',
    categoryLabel: 'Webhook Setup',
    contactTopic: 'feedback',
    question: 'What happens if CONTACT_WEBHOOK_URL is not configured yet?',
    answer:
      'The Contact Us flow still runs end-to-end without any separate backend server. Our Next.js /api/contact route validates inputs, generates a unique DL-XXXXXX ticket reference, enforces rate limiting, and—when you are signed in with Google—persists your inquiry directly into your private Firestore workspace history.',
    highlights: ['Works without extra servers', 'Real DL-XXXXXX ticket IDs', 'Firestore history for users'],
    gradientFrame: 'from-neon-violet/70 via-neon-blue/55 to-mint-signal/50',
    gradientSurface:
      'from-neon-violet/16 via-neon-blue/10 to-transparent',
    accentText: 'text-purple-300',
    iconBg: 'from-neon-violet/25 to-mint-signal/20 border-neon-violet/45 text-purple-300',
  },
];

export const CONTACT_FAQ_ITEMS = FAQ_ITEMS;

const CATEGORY_TABS: {
  id: FaqCategory;
  label: string;
  activeGradient: string;
}[] = [
  {
    id: 'all',
    label: 'All Topics',
    activeGradient: 'from-mint-signal via-neon-cyan to-neon-violet',
  },
  {
    id: 'routing',
    label: 'App Store Routing',
    activeGradient: 'from-mint-signal to-neon-cyan',
  },
  {
    id: 'domains',
    label: 'Custom Domains',
    activeGradient: 'from-neon-cyan to-neon-blue',
  },
  {
    id: 'webhooks',
    label: 'Webhook Setup',
    activeGradient: 'from-neon-violet to-neon-cyan',
  },
];

interface ContactFaqAccordionProps {
  onAskAboutTopic: (topic: ContactTopic, promptText: string) => void;
}

export function ContactFaqAccordion({ onAskAboutTopic }: ContactFaqAccordionProps) {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>('all');
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const visibleItems = useMemo(() => {
    if (activeCategory === 'all') return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleSelectCategory = (category: FaqCategory) => {
    setActiveCategory(category);
    const nextList =
      category === 'all' ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === category);
    if (nextList.length > 0 && !nextList.some((item) => item.id === openId)) {
      setOpenId(nextList[0].id);
    }
  };

  return (
    <section
      aria-labelledby="contact-faq-heading"
      className="mt-16 w-full relative"
    >
      {/* Subtle multi-color gradient ambient wash behind FAQ container */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -inset-y-4 rounded-[32px] opacity-40 blur-3xl bg-gradient-to-r from-mint-signal/25 via-neon-cyan/20 to-neon-violet/25"
      />

      <div className="relative hud-edge snow-cap-card faq-gradient-shell rounded-xl p-6 sm:p-8 flex flex-col gap-6">
        {/* Subtle decorative dot pattern overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden faq-pattern-grid opacity-35"
        />

        {/* Header + Dynamic Gradient Category Filter Bar */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-glass-border">
          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center gap-2 font-body text-label-xs text-mint-signal tracking-wide">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Interactive knowledge base • Routing, domains &amp; webhooks</span>
            </span>
            <h2
              id="contact-faq-heading"
              className="font-display uppercase text-headline-panel sm:text-[40px] sm:leading-[40px] faq-gradient-heading text-balance"
            >
              Frequently Asked Questions
            </h2>
            <p className="font-body text-body-sm text-ink-secondary max-w-2xl">
              Quick answers on native iOS/Android store redirection, branded custom domains, and{' '}
              <span className="font-mono text-neon-cyan">CONTACT_WEBHOOK_URL</span> setup.
            </p>
          </div>

          {/* Interactive Gradient Segmented Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter FAQ topics"
            className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-glass-input/90 border border-glass-border p-1.5 w-fit"
          >
            {CATEGORY_TABS.map((tab) => {
              const isSelected = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCategory(tab.id)}
                  className={`relative rounded-full px-3.5 py-1.5 font-body text-label-xs transition-colors whitespace-nowrap shrink-0 ${
                    isSelected ? 'text-pill-dark' : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="faq-active-tab-gradient"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className={`absolute inset-0 rounded-full bg-gradient-to-r ${tab.activeGradient}`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 font-semibold">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accordion Items */}
        <div className="relative z-10 flex flex-col gap-3.5">
          {visibleItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.03 }}
                className={`rounded-lg p-[1px] transition-all duration-300 bg-gradient-to-r ${
                  isOpen
                    ? `${item.gradientFrame} shadow-[0_12px_36px_rgba(56,189,248,0.16)]`
                    : 'from-white/14 via-white/8 to-white/14 hover:from-mint-signal/45 hover:via-neon-cyan/40 hover:to-neon-violet/45'
                }`}
              >
                <div
                  className={`relative rounded-[19px] overflow-hidden bg-[#0E1220]/92 backdrop-blur-xl transition-colors duration-300`}
                >
                  {/* Dynamic gradient sheen inside the active/hovered card */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${item.gradientSurface} transition-opacity duration-300 ${
                      isOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="relative z-10 w-full px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neon-cyan"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-sm bg-gradient-to-br border flex items-center justify-center shrink-0 transition-transform duration-200 ${
                          item.iconBg
                        } ${isOpen ? 'scale-105' : ''}`}
                      >
                        {item.category === 'routing' && (
                          <Smartphone className="w-4 h-4" aria-hidden="true" />
                        )}
                        {item.category === 'domains' && (
                          <Globe className="w-4 h-4" aria-hidden="true" />
                        )}
                        {item.category === 'webhooks' && (
                          <Webhook className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                          <span className={item.accentText}>{item.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">0{idx + 1}</span>
                        </div>
                        <span className="font-body font-semibold text-[15px] sm:text-[16px] text-ink-primary leading-snug">
                          {item.question}
                        </span>
                      </div>
                    </div>

                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        isOpen
                          ? 'bg-pill-light text-pill-dark border-transparent'
                          : 'bg-glass-input text-ink-secondary border-glass-border'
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
                        transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                        className="relative z-10 overflow-hidden"
                      >
                        <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-1 pl-[4.65rem] sm:pl-[5.15rem] flex flex-col gap-4">
                          <p className="font-body text-body-sm sm:text-[14px] leading-relaxed text-ink-secondary max-w-3xl">
                            {item.answer}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-glass-border/80">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] text-ink-muted">
                              {item.highlights.map((point, pIdx) => (
                                <span key={point} className="inline-flex items-center gap-2">
                                  {pIdx > 0 && (
                                    <span aria-hidden="true" className="text-glass-border-bright">
                                      /
                                    </span>
                                  )}
                                  <span className={pIdx === 0 ? item.accentText : 'text-ink-secondary'}>
                                    {point}
                                  </span>
                                </span>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onAskAboutTopic(
                                  item.contactTopic,
                                  `Question about ${item.categoryLabel}: ${item.question}`
                                )
                              }
                              className="inline-flex items-center gap-1.5 font-body text-label-xs text-ink-primary hover:text-mint-signal transition-colors whitespace-nowrap shrink-0"
                            >
                              <Layers className="w-3.5 h-3.5 text-neon-cyan" aria-hidden="true" />
                              <span>Ask our team about this</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
