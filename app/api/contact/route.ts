import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_TOPICS = new Set(['support', 'custom-domain', 'partnership', 'feedback']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(ipKey);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ipKey, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  if (bucket.count >= 6) {
    return true;
  }
  bucket.count += 1;
  return false;
}

function generateTicketId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `DL-${randomPart}`;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local';

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute before sending another message.' },
        { status: 429 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;

    // Quiet honeypot trap for automated spam bots
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        ticketId: generateTicketId(),
        receivedAt: new Date().toISOString(),
        forwarded: false,
      });
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'support';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';

    if (name.length < 1) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!ALLOWED_TOPICS.has(topic)) {
      return NextResponse.json({ error: 'Please choose a valid inquiry topic.' }, { status: 400 });
    }
    if (message.length < 5) {
      return NextResponse.json(
        { error: 'Please enter a message of at least 5 characters.' },
        { status: 400 }
      );
    }

    const ticketId = generateTicketId();
    const receivedAt = new Date().toISOString();

    // Optional server-side forwarding webhook (Slack, Discord, or transactional email relay)
    let forwarded = false;
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    if (webhookUrl && /^https:\/\/.+/.test(webhookUrl)) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketId,
            receivedAt,
            name,
            email,
            topic,
            message,
            source: 'Duo Link Contact Us',
          }),
        });
        forwarded = res.ok;
      } catch {
        forwarded = false;
      }
    }

    return NextResponse.json({
      ok: true,
      ticketId,
      receivedAt,
      forwarded,
      topic,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload. Please check your entries and try again.' },
      { status: 400 }
    );
  }
}
