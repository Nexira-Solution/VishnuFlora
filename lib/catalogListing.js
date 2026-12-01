import { unstable_cache } from 'next/cache';
import { dbConnect } from '@/lib/mongodb';
import Product from '@/models/Product';
import Category from '@/models/Category';
import Combo from '@/models/Combo';
import { toCardProduct } from '@/lib/cardProduct';
import { getVariantTotalStock } from '@/lib/stock';
import { NO_SIZE } from '@/lib/noSize';
import { liveDiscountQuery } from '@/lib/discount';

const COMBO_CAT_RE = /^combos?$/i;
const HAMPER_CAT_RE = /^gift[\s-]*hampers?$/i;

function serializeProductForListing(p, cardOptions = {}) {
  const card = toCardProduct(p, cardOptions);
  const colors = [];
  const seenColors = new Set();

  for (const v of p.variants || []) {
    const rawColor = (v?.color || '').trim();
    if (!rawColor) continue;
    const key = rawColor.toLowerCase();
    if (!seenColors.has(key)) {
      seenColors.add(key);
      colors.push({
        key,
        name: rawColor,
        hex: v.colorHex || '#D6336C',
      });
    }
  }

  return {
    ...card,
    categoryId: p.category ? String(p.category) : '',
    colors,
    isFeatured: !!p.isFeatured,
    soldCount: Number(p.soldCount) || 0,
    createdAt: p.createdAt || '',
  };
}

function expandCategoryGroup(categories, rootPredicate) {
  const matchedIds = new Set();
  for (const c of categories) {
    if (rootPredicate(c)) matchedIds.add(c._id);
  }
  let added = true;
  while (added) {
    added = false;
    for (const c of categories) {
      if (c.parent && matchedIds.has(c.parent) && !matchedIds.has(c._id)) {
        matchedIds.add(c._id);
        added = true;
      }
    }
  }
  return matchedIds;
}

/**
 * Cached loader for all active products and categories.
 * Tagged with 'products' and 'categories' so admin edits invalidate immediately.
 */
export const getProductsCatalogData = unstable_cache(
  async () => {
    await dbConnect();

    const [rawProducts, rawCategories] = await Promise.all([
      Product.find({ isActive: true })
        .select({
          slug: 1,
          name: 1,
          basePrice: 1,
          category: 1,
          rating: 1,
          reviewCount: 1,
          isBestSeller: 1,
          isFeatured: 1,
          soldCount: 1,
          createdAt: 1,
          tags: 1,
          'variants._id': 1,
          'variants.color': 1,
          'variants.colorHex': 1,
          'variants.price': 1,
          'variants.compareAtPrice': 1,
          'variants.stockMode': 1,
          'variants.commonStock': 1,
          'variants.sizes.stock': 1,
          'variants.images': 1,
        })
        .sort({ isFeatured: -1, isBestSeller: -1, soldCount: -1, createdAt: -1, _id: -1 })
        .lean(),
      Category.find({ isActive: true })
        .select({ name: 1, slug: 1, parent: 1, sortOrder: 1 })
        .sort({ sortOrder: 1, name: 1 })
        .lean(),
    ]);

    const plainProducts = JSON.parse(JSON.stringify(rawProducts));
    const plainCategories = JSON.parse(JSON.stringify(rawCategories));

    return {
      products: plainProducts.map((p) => serializeProductForListing(p)),
      categories: plainCategories.map((c) => ({
        _id: String(c._id),
        name: c.name,
        slug: c.slug,
        parent: c.parent ? String(c.parent) : null,
      })),
    };
  },
  ['products-catalog-all'],
  { revalidate: 60, tags: ['products', 'categories'] }
);

const getActiveCombosFallback = unstable_cache(
  async () => {
    await dbConnect();
    const rawCombos = await Combo.find({ isActive: true })
      .populate('products.product', 'variants')
      .sort({ createdAt: -1 })
      .lean();
    return JSON.parse(JSON.stringify(rawCombos)).map((c) => {
      const isColorPack = c.type === 'color-pack';
      const cheapestPack =
        isColorPack && c.packOptions?.length
          ? c.packOptions.reduce(
              (min, p) => (p.price < min.price ? p : min),
              c.packOptions[0]
            )
          : null;

      const displayPrice = isColorPack ? cheapestPack?.price ?? 0 : c.comboPrice || 0;
      const displayOriginal = isColorPack
        ? cheapestPack?.originalPrice ?? 0
        : c.originalPrice || 0;

      const subStocks = [];
      for (const entry of c.products || []) {
        const p = entry?.product;
        if (!p) continue;
        const v = p.variants?.find((item) => String(item._id) === String(entry.variantId)) || p.variants?.[0];
        if (v) {
          const st = getVariantTotalStock(v);
          if (Number.isFinite(st)) subStocks.push(st);
        }
      }
      const bundleStock = subStocks.length > 0 ? Math.max(0, Math.min(...subStocks)) : 99;

      const colors = [];
      const seen = new Set();
      for (const col of c.colors || []) {
        const name = (col?.name || '').trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          colors.push({ key, name, hex: col.hex || '#D6336C' });
        }
      }

      return {
        _id: String(c._id),
        slug: c.slug,
        name: c.name,
        href: `/product/${c.slug}`,
        isCombo: true,
        basePrice: displayPrice,
        variants: [
          {
            _id: 'combo',
            price: displayPrice,
            compareAtPrice: displayOriginal,
            images: (c.images || []).slice(0, 2),
            stockMode: 'common',
            commonStock: bundleStock,
            sizes: [{ size: NO_SIZE, stock: bundleStock }],
          },
        ],
        rating: 0,
        reviewCount: 0,
        isBestSeller: false,
        tags: [],
        categoryId: '',
        colors,
        isFeatured: false,
        soldCount: 0,
        createdAt: c.createdAt || '',
      };
    });
  },
  ['combos-catalog-fallback'],
  { revalidate: 600, tags: ['combos'] }
);

export async function getBouquetsListingData() {
  const { products, categories } = await getProductsCatalogData();
  const comboIds = expandCategoryGroup(
    categories,
    (c) => COMBO_CAT_RE.test(c.name || '') || COMBO_CAT_RE.test(c.slug || '')
  );
  const hamperIds = expandCategoryGroup(
    categories,
    (c) => HAMPER_CAT_RE.test(c.name || '') || HAMPER_CAT_RE.test(c.slug || '')
  );
  const excludedIds = new Set([...comboIds, ...hamperIds]);

  return {
    products: products.filter((p) => !excludedIds.has(p.categoryId)),
    categories: categories.filter((c) => !excludedIds.has(c._id)),
  };
}

export async function getCombosListingData() {
  const [{ products, categories }, comboCollectionItems] = await Promise.all([
    getProductsCatalogData(),
    getActiveCombosFallback(),
  ]);

  const comboIds = expandCategoryGroup(
    categories,
    (c) => COMBO_CAT_RE.test(c.name || '') || COMBO_CAT_RE.test(c.slug || '')
  );

  const comboProducts = products.filter((p) => comboIds.has(p.categoryId));
  const seenSlugs = new Set(comboProducts.map((p) => p.slug));
  const mergedProducts = [
    ...comboProducts,
    ...comboCollectionItems.filter((c) => !seenSlugs.has(c.slug)),
  ];

  return {
    products: mergedProducts,
    categories: categories.filter((c) => comboIds.has(c._id)),
  };
}

export async function getGiftHampersListingData() {
  const { products, categories } = await getProductsCatalogData();
  const hamperIds = expandCategoryGroup(
    categories,
    (c) => HAMPER_CAT_RE.test(c.name || '') || HAMPER_CAT_RE.test(c.slug || '')
  );

  return {
    products: products.filter((p) => hamperIds.has(p.categoryId)),
    categories: categories.filter((c) => hamperIds.has(c._id)),
  };
}

export async function getDiscountsListingData() {
  await dbConnect();
  const [rawProducts, { categories }] = await Promise.all([
    Product.find({ isActive: true, ...liveDiscountQuery() })
      .sort({ createdAt: -1 })
      .lean(),
    getProductsCatalogData(),
  ]);

  const plainProducts = JSON.parse(JSON.stringify(rawProducts));
  const products = plainProducts.map((p) =>
    serializeProductForListing(p, { discount: true })
  );
  const usedCatIds = new Set(products.map((p) => p.categoryId).filter(Boolean));

  return {
    products,
    categories: categories.filter((c) => usedCatIds.has(c._id)),
  };
}

function splitParam(value) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseListingSearchParams(sp = {}) {
  return {
    sort: typeof sp.sort === 'string' ? sp.sort : 'featured',
    categories: splitParam(sp.categories || sp.category),
    colors: splitParam(sp.colors || sp.color),
    minPrice: sp.minPrice,
    maxPrice: sp.maxPrice,
    page: sp.page,
  };
}
