import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { requireAdmin } from '@/lib/apiAuth';

export const runtime = 'nodejs';

// This route NEVER receives the file. It only signs a short-lived upload URL,
// and the browser then PUTs the (already compressed) file straight to Cloudflare R2.

// Accept both names so a .env.local typo can't break uploads.
const BUCKET = process.env.R2_BUCKET || process.env.R2_BUCKET_NAME;
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
// Public bucket URL: custom domain (recommended) or the r2.dev URL
const PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');

// Created on first use, so a missing env var can't break startup
let r2Client = null;
function getR2() {
  if (!r2Client) {
    r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: ACCESS_KEY_ID, secretAccessKey: SECRET_ACCESS_KEY },
      // Newer AWS SDK versions add checksum params that R2 rejects on presigned URLs
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }
  return r2Client;
}

// SVG is deliberately NOT allowed: it can carry scripts.
const IMAGE_TYPES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif' };
const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_REVIEW_BYTES = 5 * 1024 * 1024;

const CACHE_CONTROL = 'public, max-age=31536000, immutable';

// Folders any visitor may upload to (customer review photos).
// Everything else (products, hero, banners, categories, reels...) needs an admin login.
const PUBLIC_FOLDERS = new Set(['reviews']);
const IMAGE_ONLY_FOLDERS = new Set(['reviews', 'hero', 'banners']);

// Simple per-IP limit for the public folder (resets on server restart)
const RATE_LIMIT = 10; // uploads
const RATE_WINDOW_MS = 10 * 60 * 1000; // per 10 minutes
const hits = new Map();

function rateLimited(req) {
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  }
  return false;
}

function normalizeFolder(raw) {
  const f = String(raw || '').trim().toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(f) ? f : 'uploads';
}

function validateUploadRequest(contentType, size, folder) {
  const type = String(contentType || '').toLowerCase();
  const isReviewUpload = folder === 'reviews';

  if (IMAGE_ONLY_FOLDERS.has(folder) && !IMAGE_TYPES[type]) {
    return { error: 'Only WebP, JPEG, PNG, and AVIF images are allowed', status: 415 };
  }

  const ext = IMAGE_TYPES[type] || VIDEO_TYPES[type];
  if (!ext) return { error: 'Unsupported file type', status: 415 };

  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return { error: 'Invalid file size', status: 400 };
  }

  const isImage = Boolean(IMAGE_TYPES[type]);
  const maxBytes = isReviewUpload ? MAX_REVIEW_BYTES : isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (bytes > maxBytes) {
    return {
      error: isReviewUpload
        ? 'Image must be 5 MB or less'
        : isImage
        ? 'Image must be 8 MB or less'
        : 'Video file too large',
      status: 413,
    };
  }

  return { type, ext, bytes };
}

async function signUpload(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  try {
    const folder = normalizeFolder(body?.folder);
    const check = validateUploadRequest(body?.contentType, body?.size, folder);
    if (check.error) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { type, ext, bytes } = check;
    const key = `${folder}/${randomUUID()}.${ext}`; // unique name, so long caching is safe

    const missing = [
      !ACCOUNT_ID && 'R2_ACCOUNT_ID',
      !ACCESS_KEY_ID && 'R2_ACCESS_KEY_ID',
      !SECRET_ACCESS_KEY && 'R2_SECRET_ACCESS_KEY',
      !BUCKET && 'R2_BUCKET',
      !PUBLIC_URL && 'R2_PUBLIC_URL',
    ].filter(Boolean);

    // R2 not configured -> store on this server's disk instead
    if (missing.length) {
      console.warn(`[upload] R2 not configured (missing ${missing.join(', ')}). Using local disk.`);
      return NextResponse.json({
        uploadUrl: `/api/upload/local?key=${encodeURIComponent(key)}`,
        url: `/uploads/${key}`,
        headers: { 'Content-Type': type },
      });
    }

    const uploadUrl = await getSignedUrl(
      getR2(),
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        ContentType: type,
        ContentLength: bytes,
        CacheControl: CACHE_CONTROL,
      }),
      { expiresIn: 300 } // 5 minutes
    );

    return NextResponse.json({
      uploadUrl,
      url: `${PUBLIC_URL}/${key}`, // save this in the database
      // The browser must send exactly these headers on the PUT
      headers: { 'Content-Type': type, 'Cache-Control': CACHE_CONTROL },
    });
  } catch (err) {
    console.error('Upload sign failed:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

const adminSign = requireAdmin(signUpload);

export async function POST(req, ctx) {
  // Peek at the folder without consuming the body the real handler needs
  let folder = '';
  try {
    const body = await req.clone().json();
    folder = normalizeFolder(body?.folder);
  } catch {}

  if (PUBLIC_FOLDERS.has(folder)) {
    if (rateLimited(req)) {
      return NextResponse.json({ error: 'Too many uploads. Try again later.' }, { status: 429 });
    }
    return signUpload(req);
  }
  return adminSign(req, ctx);
}