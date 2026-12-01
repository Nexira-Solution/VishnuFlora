import ProductsListingClient from '@/components/ProductsListingClient';
import { getGiftHampersListingData, parseListingSearchParams } from '@/lib/catalogListing';

export const metadata = {
  title: 'Gift Hampers | Vishnu Flora',
  description: 'Explore luxury floral gift hampers from Vishnu Flora.',
};

export default async function GiftHampersPage({ searchParams }) {
  const sp = (await searchParams) || {};

  let products = [];
  let categories = [];
  try {
    ({ products, categories } = await getGiftHampersListingData());
  } catch {}

  const initialParams = parseListingSearchParams(sp);

  return (
    <section className="min-h-[60vh] overflow-x-clip">
      <ProductsListingClient
        title="Gift Hampers"
        products={products}
        categories={categories}
        initialParams={initialParams}
        emptyTitle="No gift hampers available right now"
        emptyDescription="Check back soon — curated gift hampers are added regularly."
      />
    </section>
  );
}
