import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { requireAdmin } from '@/lib/apiAuth';

export const runtime = 'nodejs';

// Receives the browser's PUT when R2 is not configured and saves it to storage/uploads.
const ROOT = path.join(process.cwd(), 'storage', 'uploads');
const OK_EXT = new Set(['webp', 'jpg', 'png', 'avif', 'mp4', 'webm', 'mov']);

async function put(req) {
  const key = new URL(req.url).searchParams.get('key') || '';
  // folder/uuid.ext only, no traversal
  if (!/^[a-z0-9_-]{1,40}\/[a-f0-9-]{36}\.[a-z0-9]{2,4}$/i.test(key)) {
    return NextResponse.json({ error: 'Bad key' }, { status: 400 });
  }
  if (!OK_EXT.has(key.split('.').pop().toLowerCase())) {
    return NextResponse.json({ error: 'Bad type' }, { status: 415 });
  }
  const buf = Buffer.from(await req.arrayBuffer());
  if (key.startsWith('reviews/') && buf.length > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Review image must be 5 MB or less' }, { status: 413 });
  }
  const dest = path.join(ROOT, key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return NextResponse.json({ ok: true });
}

const guarded = requireAdmin(put);
export async function PUT(req, ctx) {
  // Review photos from customers are allowed (same rule as the main upload route)
  const key = new URL(req.url).searchParams.get('key') || '';
  if (key.startsWith('reviews/')) return put(req);
  return guarded(req, ctx);
}
