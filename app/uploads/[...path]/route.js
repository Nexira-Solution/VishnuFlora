import { NextResponse } from 'next/server';
import { stat } from 'fs/promises';
import { createReadStream } from 'fs';
import { Readable } from 'stream';
import path from 'path';

export const runtime = 'nodejs';

// Serves files saved in storage/uploads (seed images + local admin uploads).
const ROOT = path.resolve(process.cwd(), 'storage', 'uploads');
const TYPES = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  avif: 'image/avif', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
};

const notFound = () => new NextResponse('Not found', { status: 404 });

export async function GET(req, { params }) {
  const { path: segments = [] } = await params;
  const rel = segments.join('/');
  if (!rel) return notFound();

  // Block path traversal
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep)) return notFound();

  // Only serve known media types
  const ext = path.extname(file).slice(1).toLowerCase();
  const type = TYPES[ext];
  if (!type) return notFound();

  let info;
  try {
    info = await stat(file);
    if (!info.isFile()) return notFound();
  } catch {
    return notFound();
  }

  const etag = `"${info.size}-${Math.floor(info.mtimeMs)}"`;
  const baseHeaders = {
    'Content-Type': type,
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: etag,
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    ...(ext === 'svg'
      ? { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" }
      : {}),
  };

  if (req.headers.get('if-none-match') === etag) {
    return new NextResponse(null, { status: 304, headers: baseHeaders });
  }

  // Range support (video seeking, Safari playback)
  const range = req.headers.get('range');
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (m) {
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : info.size - 1;
      if (!m[1] && m[2]) {
        start = Math.max(0, info.size - parseInt(m[2], 10));
        end = info.size - 1;
      }
      end = Math.min(end, info.size - 1);

      if (start > end || start >= info.size) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${info.size}` },
        });
      }

      const stream = Readable.toWeb(createReadStream(file, { start, end }));
      return new NextResponse(stream, {
        status: 206,
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${info.size}`,
          'Content-Length': String(end - start + 1),
        },
      });
    }
  }

  const stream = Readable.toWeb(createReadStream(file));
  return new NextResponse(stream, {
    headers: { ...baseHeaders, 'Content-Length': String(info.size) },
  });
}