import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Profile from '@/models/Profile';

const BLOB_HOST_SUFFIX = '.public.blob.vercel-storage.com';

function isOwnBlobUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.endsWith(BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

// Content-Disposition: an ASCII-only fallback plus an RFC 5987 UTF-8 version,
// so quotes or non-Latin characters in the name can never break the header.
function contentDisposition(filename: string) {
  const asciiName = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function GET() {
  try {
    await connectDB();
    const profile = await Profile.findOne()
      .sort({ updatedAt: -1, createdAt: -1 })
      .select('cvFile nameEn')
      .lean();

    const cvFile = (profile as { cvFile?: string } | null)?.cvFile?.trim();
    if (!cvFile) {
      return new NextResponse('CV not available', { status: 404 });
    }

    const rawName = (profile as { nameEn?: string } | null)?.nameEn?.trim() || 'CV';
    const filename = rawName.replace(/\s+/g, '_') + '_CV.pdf';

    let body: ArrayBuffer | Uint8Array;

    if (isOwnBlobUrl(cvFile)) {
      const upstream = await fetch(cvFile);
      if (!upstream.ok) {
        return new NextResponse('Failed to retrieve CV', { status: 502 });
      }
      body = await upstream.arrayBuffer();
    } else if (cvFile.startsWith('/uploads/')) {
      // Local /uploads/ path (development)
      const { readFile } = await import('fs/promises');
      const { resolve, sep } = await import('path');
      const uploadDir = resolve(process.cwd(), 'public', 'uploads');
      const filePath = resolve(uploadDir, decodeURIComponent(cvFile.slice('/uploads/'.length)));
      if (!filePath.startsWith(uploadDir + sep)) {
        return new NextResponse('CV not available', { status: 404 });
      }
      body = new Uint8Array(await readFile(filePath));
    } else {
      return new NextResponse('CV not available', { status: 404 });
    }

    return new NextResponse(body as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': contentDisposition(filename),
        'Cache-Control': 'private, no-cache',
      },
    });
  } catch (error) {
    console.error('[download-cv]', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
