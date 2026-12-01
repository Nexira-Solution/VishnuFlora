import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { requireAdmin } from '@/lib/apiAuth';

export const runtime = 'nodejs';

// This route NEVER receives the file. It only signs a short-lived upload URL,
// and the browser then PUTs the (already compressed) file straight to Cloudflare R2.

// Accept both names so a .env.local typo can't break uploads again.
const BUCKET = process.env.R2_BUCKET || process.env.R2_BUCKET_NAME;
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
// Public bucket URL: custom domain (recommended) or the r2.dev URL
const PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: ACCESS_KEY_ID || '',
    secretAccessKey: SECRET_ACCESS_KEY || '',
  },
  // Newer AWS SDK versions add checksum params that R2 rejects on presigned URLs
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

// SVG is deliberately NOT allowed: it can carry scripts.
const IMAGE_TYPES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif' };
const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const CACHE_CONTROL = 'public, max-age=31536000, immutable';

// Folders any visitor may upload to (e.g. customer review photos).
// Everything else (products, banners, categories, reels...) needs an admin login.
// Change 'reviews' to whatever folder name your review upload uses.
const PUBLIC_FOLDERS = new Set(['reviews']);

const IMAGE_ONLY_FOLDERS = new Set(['reviews', 'hero', 'banners']);

function validateUploadRequest(contentType, size, rawFolder) {
  const folder = /^[a-z0-9_-]{1,40}$/i.test(String(rawFolder || '')) ? rawFolder : 'uploads';
  const isImageOnly = IMAGE_ONLY_FOLDERS.has(folder);
  const isReviewUpload = folder === 'reviews';

  if (isImageOnly && !IMAGE_TYPES[contentType]) {
    return {
      error: 'Only WebP, JPEG, PNG, and AVIF images are allowed',
      status: 415,
    };
  }

  const ext = IMAGE_TYPES[contentType] || VIDEO_TYPES[contentType];
  if (!ext) {
    return { error: 'Unsupported file type', status: 415 };
  }

  const bytes = Number(size);
  const maxBytes = isReviewUpload
    ? 5 * 1024 * 1024
    : IMAGE_TYPES[contentType]
    ? MAX_IMAGE_BYTES
    : MAX_VIDEO_BYTES;

  if (!Number.isFinite(bytes) || bytes <= 0) {
    return { error: 'Invalid file size', status: 400 };
  }
  if (bytes > maxBytes) {
    return {
      error: isReviewUpload
        ? 'Image must be 5 MB or less'
        : IMAGE_TYPES[contentType]
        ? 'Image must be 8 MB or less'
        : 'Video file too large',
      status: 413,
    };
  }

  return { folder, ext, bytes };
}

async function signUpload(req) {
  try {
    const missing = [
      !ACCOUNT_ID && 'R2_ACCOUNT_ID',
      !ACCESS_KEY_ID && 'R2_ACCESS_KEY_ID',
      !SECRET_ACCESS_KEY && 'R2_SECRET_ACCESS_KEY',
      !BUCKET && 'R2_BUCKET',
      !PUBLIC_URL && 'R2_PUBLIC_URL',
    ].filter(Boolean);

    const { contentType, size, folder: rawFolder } = await req.json();
    const check = validateUploadRequest(contentType, size, rawFolder);
    if (check.error) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { folder, ext, bytes } = check;
    const key = `${folder}/${randomUUID()}.${ext}`;

    // No Cloudflare R2 configured -> store images on this server's disk instead
    if (missing.length) {
      return NextResponse.json({
        uploadUrl: `/api/upload/local?key=${encodeURIComponent(key)}`,
        url: `/uploads/${key}`,
        headers: { 'Content-Type': contentType },
      });
    }

    const uploadUrl = await getSignedUrl(
      r2,
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        ContentType: contentType,
        ContentLength: bytes,
        CacheControl: CACHE_CONTROL,
      }),
      { expiresIn: 300 } // 5 minutes
    );

    return NextResponse.json({
      uploadUrl,
      url: `${PUBLIC_URL}/${key}`, // save this in the database
      // The browser must send exactly these headers on the PUT
      headers: { 'Content-Type': contentType, 'Cache-Control': CACHE_CONTROL },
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
    folder = String(body?.folder || '');
  } catch {}

  if (PUBLIC_FOLDERS.has(folder)) return signUpload(req);
  return adminSign(req, ctx);
}