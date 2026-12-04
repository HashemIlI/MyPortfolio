import 'server-only';

import { createHmac } from 'crypto';
import ContactRateLimit from '@/models/ContactRateLimit';
import { getJwtSecret } from '@/lib/env';

type Window = { name: string; durationMs: number; limit: number };

// Fixed windows: at most 3 messages per 10 minutes and 10 per day from one IP.
const WINDOWS: Window[] = [
  { name: '10m', durationMs: 10 * 60 * 1000, limit: 3 },
  { name: '1d', durationMs: 24 * 60 * 60 * 1000, limit: 10 },
];

// Store a keyed hash, not the raw IP address.
function hashClient(ip: string) {
  return createHmac('sha256', getJwtSecret())
    .update(`contact:${ip || 'unknown'}`)
    .digest('hex');
}

async function incrementWindow(key: string, expiresAt: Date): Promise<number> {
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } };
  const options = { upsert: true, new: true } as const;

  try {
    const doc = await ContactRateLimit.findOneAndUpdate({ key }, update, options).lean();
    return doc?.count ?? 1;
  } catch (error) {
    // Two concurrent first requests can race on the upsert; the retry hits the existing doc.
    if ((error as { code?: number }).code === 11000) {
      const doc = await ContactRateLimit.findOneAndUpdate({ key }, update, options).lean();
      return doc?.count ?? 1;
    }
    throw error;
  }
}

/**
 * Counts this submission against every window. Returns the number of seconds until
 * the client may try again if any window is over its limit, or null if allowed.
 * Requires an open database connection.
 */
export async function consumeContactRateLimit(ip: string): Promise<number | null> {
  const client = hashClient(ip);
  const now = Date.now();
  let retryAfterSeconds: number | null = null;

  for (const window of WINDOWS) {
    const windowIndex = Math.floor(now / window.durationMs);
    const windowEnd = (windowIndex + 1) * window.durationMs;
    const count = await incrementWindow(
      `${client}:${window.name}:${windowIndex}`,
      new Date(windowEnd)
    );

    if (count > window.limit) {
      const seconds = Math.max(1, Math.ceil((windowEnd - now) / 1000));
      retryAfterSeconds = Math.max(retryAfterSeconds ?? 0, seconds);
    }
  }

  return retryAfterSeconds;
}
