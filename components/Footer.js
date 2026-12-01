import FooterClient from '@/components/FooterClient';
import { getSiteSettings } from '@/lib/getSettings';

export default async function Footer() {
  const initialSettings = await getSiteSettings();
  return <FooterClient initialSettings={initialSettings} />;
}
