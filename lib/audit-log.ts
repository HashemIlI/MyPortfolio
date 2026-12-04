import 'server-only';

import { after } from 'next/server';
import connectDB from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import { getRequestIp, getUserAgent, sanitizeInput } from '@/lib/security';

type AuditLogInput = {
  request?: Request;
  action: string;
  entityType: string;
  entityId?: string;
  actorUsername?: string;
  success?: boolean;
  details?: Record<string, unknown>;
};

/**
 * Records an admin action. The database write runs after the response has been sent
 * (Next's `after`), so CMS saves don't wait for it; on Vercel the function stays alive
 * until it finishes. Falls back to writing inline when called outside a request.
 */
export async function logAuditEvent({
  request,
  action,
  entityType,
  entityId = '',
  actorUsername = '',
  success = true,
  details = {},
}: AuditLogInput) {
  // Read everything from the request now, while it is certainly still available.
  const entry = {
    action,
    entityType,
    entityId,
    actorUsername,
    ipAddress: request ? getRequestIp(request) : '',
    userAgent: request ? getUserAgent(request) : '',
    success,
    details: sanitizeInput(details),
  };

  const write = async () => {
    try {
      await connectDB();
      await AuditLog.create(entry);
    } catch (error) {
      console.error('[AuditLog] Failed to write audit event', error);
    }
  };

  try {
    after(write);
  } catch {
    await write();
  }
}
