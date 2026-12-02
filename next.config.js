// Images are compressed to WebP in the browser before upload and stored on
// Cloudflare R2. Next's built-in optimizer serves right-sized AVIF/WebP files
// from your own server and caches them.
// Set R2_PUBLIC_URL (e.g. https://cdn.example.com) in your environment.
const r2Host = (() => {
  try {
    return new URL(process.env.R2_PUBLIC_URL || '').hostname;
  } catch {
    return null;
  }
})();

if (!r2Host) {
  console.warn(
    '[next.config] R2_PUBLIC_URL is missing or invalid. next/image will reject R2 images until it is set.'
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [480, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: r2Host
      ? [{ protocol: 'https', hostname: r2Host, pathname: '/**' }]
      : [],
  },

  compress: true,
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },

  async headers() {
    return [
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|gif|ico|woff2)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

module.exports = nextConfig;