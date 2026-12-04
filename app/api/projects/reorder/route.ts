import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Project from '@/models/Project';
import { getAuthContext, requireAuth } from '@/lib/apiAuth';
import { logAuditEvent } from '@/lib/audit-log';
import { getApiErrorDetails } from '@/lib/api-error';
import { readSanitizedJsonObject, sanitizeStringArray } from '@/lib/security';
import { revalidatePublicSite, saveOrderByIds } from '@/lib/revalidate';

// Saves the "Selected Work" homepage order in one request: ids[i] gets homepageCategoryOrder = i.
export async function PUT(request: Request) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const authContext = await getAuthContext(request);
    await connectDB();
    const body = await readSanitizedJsonObject<Record<string, unknown>>(request);
    const ids = sanitizeStringArray(body?.ids);
    if (ids.length === 0) {
      return NextResponse.json({ success: false, message: 'No project ids provided.' }, { status: 400 });
    }

    await saveOrderByIds(Project, ids, 'homepageCategoryOrder');
    revalidatePublicSite();

    await logAuditEvent({
      request,
      action: 'reorder',
      entityType: 'project',
      actorUsername: authContext?.username ?? '',
      success: true,
      details: { field: 'homepageCategoryOrder', count: ids.length },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const { message, status } = getApiErrorDetails(error, 'Failed to reorder projects.');
    return NextResponse.json({ success: false, message }, { status });
  }
}
