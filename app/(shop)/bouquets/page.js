import ProductsListingClient from '@/components/ProductsListingClient';
import { getBouquetsListingData, parseListingSearchParams } from '@/lib/catalogListing';

export const metadata = {
  title: 'Bouquets | Vishnu Flora',
  description: 'Explore fresh handcrafted flower bouquets from Vishnu Flora.',
};

export default async function BouquetsPage({ searchParams }) {
  const sp = (await searchParams) || {};

  let products = [];
  let categories = [];
  try {
    ({ products, categories } = await getBouquetsListingData());
  } catch {}

  const initialParams = parseListingSearchParams(sp);

  return (
    <section className="min-h-[60vh] overflow-x-clip">
      <ProductsListingClient
        title="Bouquets"
        products={products}
        categories={categories}
        initialParams={initialParams}
        emptyTitle="No bouquets available yet"
        emptyDescription="Check back soon — fresh bouquets are added daily."
      />
    </section>
  );
}
