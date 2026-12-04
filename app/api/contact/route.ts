import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Message from '@/models/Message';
import { consumeContactRateLimit } from '@/lib/contact-rate-limit';
import { getRequestIp, sanitizeString } from '@/lib/security';

const MAX_NAME    = 100;
const MAX_EMAIL   = 254;
const MAX_SUBJECT = 200;
const MAX_MESSAGE = 5000;

function readField(body: Record<string, unknown>, key: string, collapseWhitespace = false) {
  const value = body[key];
  // maxLength is generous here; the real per-field limits are checked below with clear messages.
  return typeof value === 'string'
    ? sanitizeString(value, { collapseWhitespace, maxLength: MAX_MESSAGE + 1 })
    : '';
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  // Honeypot: the "website" field is invisible to people, so only bots fill it in.
  // Pretend success so they don't learn they were filtered out, and store nothing.
  const honeypot = (body as Record<string, unknown>).website;
  if (typeof honeypot === 'string' && honeypot.trim() !== '') {
    return NextResponse.json({ success: true }, { status: 201 });
  }

  const name    = readField(body, 'name', true);
  const email   = readField(body, 'email', true);
  const subject = readField(body, 'subject', true);
  const message = readField(body, 'message');

  if (!name || !email || !message) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
  }

  if (name.length > MAX_NAME) {
    return NextResponse.json({ error: `Name must be ${MAX_NAME} characters or fewer` }, { status: 400 });
  }
  if (email.length > MAX_EMAIL) {
    return NextResponse.json({ error: `Email must be ${MAX_EMAIL} characters or fewer` }, { status: 400 });
  }
  if (subject.length > MAX_SUBJECT) {
    return NextResponse.json({ error: `Subject must be ${MAX_SUBJECT} characters or fewer` }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE) {
    return NextResponse.json({ error: `Message must be ${MAX_MESSAGE} characters or fewer` }, { status: 400 });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
  }

  try {
    await connectDB();

    const retryAfterSeconds = await consumeContactRateLimit(getRequestIp(req));
    if (retryAfterSeconds !== null) {
      return NextResponse.json(
        { error: 'Too many messages. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
      );
    }

    await Message.create({ name, email, subject, message });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('[contact] Failed to save message', error);
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
