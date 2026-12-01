import './globals.css';
import { Outfit } from 'next/font/google';
import { unstable_cache } from 'next/cache';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from '@/components/CartContext';
import { WishlistProvider } from '@/components/WhishlistContext';
// import BottomNav from '@/components/BottomNav';
import { dbConnect } from '@/lib/mongodb';
import Settings from '@/models/Settings';
import { getSiteSettings } from '@/lib/getSettings';

const body = Outfit({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Vishnu Flora';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const DEFAULT_TITLE = 'Vishnu Flora | Fresh Flower Bouquets in Chennai, Solinganallur';
const DEFAULT_DESCRIPTION =
  'Fresh flower bouquets, rose bouquets, wedding & birthday flowers and gift hampers from Vishnu Flora, Perumbakkam Road, Solinganallur, Chennai. Order online with same-day delivery.';

// Cached for 1 hour. Call revalidateTag('settings') after saving settings in admin.
const getSeoSettings = unstable_cache(
  async () => {
    try {
      await dbConnect();
      const s = await Settings.findOne({ key: 'global' })
        .select('seoTitle seoDescription')
        .lean();
      return s
        ? { seoTitle: s.seoTitle || null, seoDescription: s.seoDescription || null }
        : null;
    } catch {
      return null;
    }
  },
  ['global-seo-settings'],
  { revalidate: 3600, tags: ['settings'] }
);

export async function generateMetadata() {
  const settings = await getSeoSettings();

  const title = settings?.seoTitle || DEFAULT_TITLE;
  const description = settings?.seoDescription || DEFAULT_DESCRIPTION;

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${SITE_NAME}` },
    description,
    applicationName: SITE_NAME,
    generator: 'Next.js',
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: 'flowers',
    keywords: [
      'flower bouquet Chennai',
      'florist in Solinganallur',
      'rose bouquet online',
      'birthday flowers Chennai',
      'wedding flowers Chennai',
      'same day flower delivery Chennai',
      'flower shop Perumbakkam',
      'Vishnu Flora',
    ],
    // NOTE: do NOT set `alternates.canonical` here. A layout-level canonical
    // would point every page at the homepage. Set it per page in each
    // page's generateMetadata (e.g. alternates: { canonical: `/product/${slug}` }).
    formatDetection: { email: false, address: false, telephone: false },
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_IN',
      url: SITE_URL,
      // Add /app/opengraph-image.jpg (1200x630) and Next will wire it up automatically
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    // Add after verifying in Google Search Console / Bing Webmaster
    // verification: { google: 'YOUR_GOOGLE_CODE', other: { 'msvalidate.01': 'YOUR_BING_CODE' } },
    icons: {
      icon: '/icon.svg',
      // apple: '/apple-touch-icon.png',
    },
  };
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFF9F4',
};

// Site-wide structured data built dynamically from store settings in MongoDB
function buildJsonLd(siteSettings) {
  const storeName = siteSettings?.storeName || SITE_NAME;
  const logoPath = siteSettings?.logo || '/logo.svg';
  const logoUrl = /^https?:\/\//i.test(logoPath)
    ? logoPath
    : `${SITE_URL}${logoPath.startsWith('/') ? '' : '/'}${logoPath}`;

  const org = {
    '@type': ['Florist', 'LocalBusiness'],
    '@id': `${SITE_URL}/#organization`,
    name: storeName,
    url: SITE_URL,
    logo: logoUrl,
    image: logoUrl,
    priceRange: '₹₹',
  };
  if (siteSettings?.phone) org.telephone = siteSettings.phone;
  if (siteSettings?.email) org.email = siteSettings.email;
  if (siteSettings?.address) {
    org.address = {
      '@type': 'PostalAddress',
      streetAddress: siteSettings.address,
      addressCountry: 'IN',
    };
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: storeName,
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export default async function RootLayout({ children }) {
  const siteSettings = await getSiteSettings().catch(() => null);
  const jsonLd = buildJsonLd(siteSettings);

  return (
    <html lang="en-IN" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.cdnfonts.com" crossOrigin="anonymous" />
        <link
          rel="preload"
          href="https://fonts.cdnfonts.com/s/137230/Dealva.woff"
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
      </head>
      {/* background comes from globals.css (white) */}
      <body className={`${body.variable} font-body antialiased`}>
        <script
          type="application/ld+json"
          // Escape "<" so the JSON can never break out of the script tag
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />

        <CartProvider>
          <WishlistProvider>
            {children}
          </WishlistProvider>
        </CartProvider>

        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              fontFamily: 'var(--font-body)',
              background: '#fff',
              color: '#2A1620',
              border: '1px solid #FAD1DE',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: '500',
            },
            success: {
              iconTheme: { primary: '#D6336C', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#B02458', secondary: '#fff' },
            },
          }}
        />
      </body>
    </html>
  );
}