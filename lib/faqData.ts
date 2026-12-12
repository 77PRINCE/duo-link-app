export interface LandingFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const WHATSAPP_NUMBER_DISPLAY = '+237 670 858 875';

export const LANDING_FAQ_ITEMS: LandingFaqItem[] = [
  {
    id: 'auto-routing',
    question: 'How does Duo Link know whether to open the App Store or Google Play?',
    answer:
      'Every published Duo Link checks the visitor’s device when they tap your URL. iPhone and iPad users are sent straight to your Apple App Store listing, Android devices open Google Play automatically, and desktop visitors see a clean landing card with a scannable QR code and both store buttons.',
  },
  {
    id: 'guest-sandbox',
    question: 'Do I need to sign in before testing my app links?',
    answer:
      'No. You can customize slugs, paste your store URLs, switch presets, and preview iOS, Android, and desktop behavior freely right in the sandbox. Google Sign-In only appears when you choose to save or publish a live link to your workspace.',
  },
  {
    id: 'edit-after-share',
    question: 'Can I update my store URLs after sharing a link or printing a QR code?',
    answer:
      'Yes. Your Duo Link slug stays the same while your destination URLs live in your workspace. You can edit either store link at any time without breaking social bios, ad campaigns, or printed QR codes.',
  },
  {
    id: 'desktop-qr',
    question: 'What happens when someone clicks my link on a laptop or desktop?',
    answer:
      'Desktop browsers do not hit a dead end. Duo Link automatically displays your app name, a scannable QR code that opens the right mobile store on their phone, and direct buttons for both Apple App Store and Google Play.',
  },
  {
    id: 'custom-domain',
    question: 'Can I connect a custom domain like app.yourdomain.com?',
    answer:
      'Yes. Point a single CNAME record from your DNS provider to Duo Link’s routing endpoint and your branded short links and QR codes serve over automatic HTTPS across all your apps.',
  },
  {
    id: 'direct-support',
    question: 'How can I get help with custom domains or team setup?',
    answer:
      `Reach us directly on WhatsApp at ${WHATSAPP_NUMBER_DISPLAY} for quick answers on custom domains, webhook alerts, or studio onboarding.`,
  },
];

export interface ContactFaqSchemaItem {
  id: string;
  question: string;
  answer: string;
}

export const CONTACT_FAQ_SCHEMA_ITEMS: ContactFaqSchemaItem[] = [
  {
    id: 'routing-detection',
    question: 'How does Duo Link detect iOS, Android, and desktop visitors automatically?',
    answer:
      'Every published route (/l/your-slug) evaluates the visitor platform on arrival and resolves the right native destination in ~110ms. iPhone and iPad visitors go straight to your Apple App Store listing, Android devices open Google Play directly, and desktop browsers render a branded landing card with a scannable QR code plus both store buttons.',
  },
  {
    id: 'routing-edit-live',
    question: 'Can I update my App Store or Google Play URLs after sharing or printing QR codes?',
    answer:
      'Yes. Because your Duo Link slug points to your live workspace configuration in Firestore, you can edit either destination store URL at any time from Build a link and see it live without breaking existing social links, ad campaigns, or printed QR codes.',
  },
  {
    id: 'domain-connect',
    question: 'How do I connect a branded custom domain like app.yourdomain.com?',
    answer:
      'Point a single CNAME record from your DNS provider (Cloudflare, Route 53, GoDaddy, or Namecheap) to our edge routing endpoint. Once verified, Duo Link automatically provisions TLS/SSL certificates so your short links and QR codes serve cleanly under your own brand with zero downtime.',
  },
  {
    id: 'domain-multiple-apps',
    question: 'Can one custom domain host links for multiple apps or launch campaigns?',
    answer:
      'Yes. You can organize unlimited distinct slugs under a single studio domain—such as app.yourdomain.com/starfall, /pixel-drift, or campaign-specific slugs—each with its own independent Apple App Store route, Google Play route, and iOS vs. Android click telemetry feed.',
  },
  {
    id: 'webhook-setup',
    question: 'How do I configure CONTACT_WEBHOOK_URL to receive instant form alerts?',
    answer:
      'Create an incoming HTTPS webhook URL in Slack, Discord, Zapier, Make, or a form-to-email relay, then add it to your environment secrets as CONTACT_WEBHOOK_URL. Every validated submission to /api/contact is automatically forwarded as structured JSON containing the ticketId, sender name, email, topic, message, and ISO timestamp.',
  },
  {
    id: 'webhook-backend',
    question: 'What happens if CONTACT_WEBHOOK_URL is not configured yet?',
    answer:
      'The Contact Us flow still runs end-to-end without any separate backend server. Our Next.js /api/contact route validates inputs, generates a unique DL-XXXXXX ticket reference, enforces rate limiting, and—when you are signed in with Google—persists your inquiry directly into your private Firestore workspace history.',
  },
];
