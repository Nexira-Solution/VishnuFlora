import { unstable_cache } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Settings from '@/models/Settings';

const FALLBACK = {
  storeName: process.env.NEXT_PUBLIC_SITE_NAME || 'Vishnu Flora',
  tagline: '',
  phone: '',
  whatsapp: '',
  email: '',
  address: '',
};

const load = unstable_cache(
  async () => {
    try {
      await dbConnect();
      const s = await Settings.findOne({ key: 'global' }).lean();
      return s ? JSON.parse(JSON.stringify(s)) : null;
    } catch {
      return null;
    }
  },
  ['site-settings'],
  { revalidate: 600, tags: ['settings'] }
);

export async function getSiteSettings() {
  const s = await load();
  return { ...FALLBACK, ...(s || {}) };
}
