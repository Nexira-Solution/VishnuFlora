import ProductsListingClient from '@/components/ProductsListingClient';
import { getProductsCatalogData, parseListingSearchParams } from '@/lib/catalogListing';

export const metadata = {
  title: 'All Flower Bouquets | Vishnu Flora',
};

export default async function ProductsPage({ searchParams }) {
  const sp = (await searchParams) || {};

  let products = [];
  let categories = [];
  try {
    ({ products, categories } = await getProductsCatalogData());
  } catch {}

  const initialParams = parseListingSearchParams(sp);

  return (
    <section className="min-h-[60vh] overflow-x-clip">
      <ProductsListingClient
        products={products}
        categories={categories}
        initialParams={initialParams}
      />
    </section>
  );
}
