import ProductsListingClient from '@/components/ProductsListingClient';
import { getCombosListingData, parseListingSearchParams } from '@/lib/catalogListing';

export const revalidate = 300;

export const metadata = {
  title: 'Combo Offers | Vishnu Flora',
  description: 'Explore handcrafted floral combo bundles and special savings at Vishnu Flora.',
};

export default async function ComboOffersPage({ searchParams }) {
  const sp = (await searchParams) || {};

  let products = [];
  let categories = [];
  try {
    ({ products, categories } = await getCombosListingData());
  } catch {}

  const initialParams = parseListingSearchParams(sp);

  return (
    <section className="min-h-[60vh] overflow-x-clip">
      <ProductsListingClient
        title="Combo Offers"
        products={products}
        categories={categories}
        initialParams={initialParams}
        emptyTitle="No combo offers available right now"
        emptyDescription="Check back soon for new curated floral combo bundles."
      />
    </section>
  );
}
