import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import RouteBotanicalBackdrop from '@/components/RouteBotanicalBackdrop';
import { getNavCategories } from '@/lib/navCategories';
import { getSiteSettings } from '@/lib/getSettings';

export default async function ShopLayout({ children }) {
  // Both are cached server-side and come from MongoDB
  const [categories, settings] = await Promise.all([getNavCategories(), getSiteSettings()]);

  return (
    <>
      <Navbar categories={categories} settings={settings} />
      <main className="relative min-h-screen overflow-x-clip bg-[#FFF9F4]">
        <RouteBotanicalBackdrop />
        <div className="relative z-10">{children}</div>
      </main>
      <Footer />
      <WhatsAppButton phone={settings.whatsapp} message="Hi Vishnu Flora! I'd like to order a bouquet." />
    </>
  );
}
