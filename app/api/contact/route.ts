import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isSafeWebhookUrl, sanitizeTextInput } from '@/lib/security';

const ALLOWED_TOPICS = new Set(['support', 'custom-domain', 'partnership', 'feedback']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_PAYLOAD_BYTES = 16_384;
const MAX_TRACKED_IPS = 2000;

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function pruneRateBuckets(now: number): void {
  if (rateBuckets.size < MAX_TRACKED_IPS) return;
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now > bucket.resetAt) {
      rateBuckets.delete(key);
    }
  }
}

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  pruneRateBuckets(now);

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
  return `DL-${randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json.' },
        { status: 415 }
      );
    }

    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_PAYLOAD_BYTES) {
      return NextResponse.json({ error: 'Request payload is too large.' }, { status: 413 });
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim().slice(0, 64) ||
      req.headers.get('x-real-ip')?.trim().slice(0, 64) ||
      'local';

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute before sending another message.' },
        { status: 429 }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_PAYLOAD_BYTES) {
      return NextResponse.json({ error: 'Request payload is too large.' }, { status: 413 });
    }

    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
    }
    const body = parsed as Record<string, unknown>;

    // Quiet honeypot trap for automated spam bots
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        ticketId: generateTicketId(),
        receivedAt: new Date().toISOString(),
        forwarded: false,
      });
    }

    const name = sanitizeTextInput(body.name, 80);
    const email = sanitizeTextInput(body.email, 160);
    const topic = sanitizeTextInput(body.topic, 32) || 'support';
    const message = sanitizeTextInput(body.message, 1500);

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

    // Optional server-side forwarding webhook with strict SSRF & timeout guards
    let forwarded = false;
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
    if (isSafeWebhookUrl(webhookUrl)) {
      try {
        const res = await fetch(webhookUrl!, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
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
