import { NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';

// Serves images saved in storage/uploads (seed images + local admin uploads).
const ROOT = path.join(process.cwd(), 'storage', 'uploads');
const TYPES = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  avif: 'image/avif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
};

export async function GET(_req, { params }) {
  const rel = (params.path || []).join('/');
  if (!rel || rel.includes('..')) return new NextResponse('Not found', { status: 404 });
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) return new NextResponse('Not found', { status: 404 });
  try {
    const data = await readFile(file);
    const ext = rel.split('.').pop().toLowerCase();
    return new NextResponse(data, {
      headers: {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}
