import ProductsListingClient from '@/components/ProductsListingClient';
import { getDiscountsListingData, parseListingSearchParams } from '@/lib/catalogListing';

// Rebuilt at most every 5 minutes; admin saves also revalidate('/discounts').
export const revalidate = 300;

export const metadata = {
  title: 'Special Offers | Vishnu Flora',
  description: 'Explore handcrafted bouquets and floral arrangements currently on special offer.',
};

export default async function DiscountsPage({ searchParams }) {
  const sp = (await searchParams) || {};

  let products = [];
  let categories = [];
  try {
    ({ products, categories } = await getDiscountsListingData());
  } catch {}

  const initialParams = parseListingSearchParams(sp);

  return (
    <section className="min-h-[60vh] overflow-x-clip">
      <ProductsListingClient
        title="Special Offers"
        products={products}
        categories={categories}
        initialParams={initialParams}
        emptyTitle="No special offers right now"
        emptyDescription="Check back soon — fresh seasonal floral offers are added regularly."
      />
    </section>
  );
}
