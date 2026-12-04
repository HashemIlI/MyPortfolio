import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { MAX_UPLOAD_BYTES, UPLOAD_TOO_LARGE_MESSAGE } from '@/lib/upload-limits';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

// The browser-declared MIME type can be anything, so check the file's first bytes too.
function matchesSignature(type: string, bytes: Uint8Array): boolean {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);
  const ascii = (text: string) => Array.from(text, (char) => char.charCodeAt(0));

  switch (type) {
    case 'image/jpeg':
      return startsWith([0xff, 0xd8, 0xff]);
    case 'image/png':
      return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return startsWith(ascii('GIF87a')) || startsWith(ascii('GIF89a'));
    case 'image/webp':
      return startsWith(ascii('RIFF')) && startsWith(ascii('WEBP'), 8);
    case 'application/pdf':
      return startsWith(ascii('%PDF-'));
    default:
      return false;
  }
}

export async function POST(request: Request) {
  const authError = await requireAuth(request);
  if (authError) return authError;

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: UPLOAD_TOO_LARGE_MESSAGE }, { status: 400 });
    }
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ error: 'File type not allowed' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesSignature(file.type, bytes)) {
      return NextResponse.json(
        { error: 'File content does not match its type' },
        { status: 400 }
      );
    }

    // Keep the readable part of the original name, but always use the extension
    // that matches the verified type (so "x.html" sent as image/png becomes "x.png").
    const baseName = file.name.replace(/\.[^.]*$/, '');
    const safeBase = baseName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50) || 'file';
    const filename = `${Date.now()}_${safeBase}${ext}`;
    const subdirValue = formData.get('subdir');
    const subdir = typeof subdirValue === 'string' && subdirValue ? subdirValue : 'general';
    const safeSubdir = subdir.replace(/[^a-zA-Z0-9_-]/g, '') || 'general';

    if (process.env.VERCEL) {
      // Production: use Vercel Blob
      const { put } = await import('@vercel/blob');
      const blob = await put(`${safeSubdir}/${filename}`, Buffer.from(bytes), {
        access: 'public',
        contentType: file.type,
      });
      return NextResponse.json({ url: blob.url, filename });
    }

    // Development: write to public/uploads/
    const { writeFile, mkdir } = await import('fs/promises');
    const { join } = await import('path');
    const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');
    const uploadPath = join(UPLOAD_DIR, safeSubdir);
    await mkdir(uploadPath, { recursive: true });
    await writeFile(join(uploadPath, filename), Buffer.from(bytes));
    const url = `/uploads/${safeSubdir}/${filename}`;
    return NextResponse.json({ url, filename });
  } catch (error) {
    console.error('[upload] Failed', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
