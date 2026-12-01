import { unstable_cache } from 'next/cache';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import Product from '@/models/Product';
import Combo from '@/models/Combo';
import Review from '@/models/Review';
import '@/models/Category'; // makes sure the model is registered for populate()
import { getVariantTotalStock } from '@/lib/stock';
import { NO_SIZE } from '@/lib/noSize';
import { APPROVED_REVIEW_FILTER } from '@/lib/reviewStats';
import { piecesPerUnit } from '@/lib/comboPieces';

export function getFilter(id) {
  return mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
}

function scoreRelatedCandidate(candidate, targetTags, targetFabricWords) {
  let score = 0;
  const candTags = (candidate.tags || []).map((t) => String(t).toLowerCase());
  for (const tag of targetTags) {
    if (candTags.includes(tag)) score += 3;
  }
  const candFabric = String(candidate.fabric || '').toLowerCase();
  for (const word of targetFabricWords) {
    if (word && candFabric.includes(word)) score += 2;
  }
  if (candidate.isBestSeller) score += 1;
  return score;
}

function pickAvailableRelated(candidates, pickedIds, maxNeeded, targetTags, targetFabricWords) {
  const available = candidates.filter((p) => {
    const id = String(p._id);
    if (pickedIds.has(id)) return false;
    return getVariantTotalStock(p.variants?.[0]) > 0;
  });

  available.sort(
    (a, b) =>
      scoreRelatedCandidate(b, targetTags, targetFabricWords) -
      scoreRelatedCandidate(a, targetTags, targetFabricWords)
  );

  const chosen = [];
  for (const item of available) {
    if (chosen.length >= maxNeeded) break;
    pickedIds.add(String(item._id));
    chosen.push({
      ...item,
      variants: item.variants?.slice(0, 1) || [],
    });
  }
  return chosen;
}

function normalizeComboAsProduct(combo) {
  const isColorPack = combo.type === 'color-pack';
  const cheapestPack =
    isColorPack && combo.packOptions?.length
      ? combo.packOptions.reduce((min, p) => (p.price < min.price ? p : min), combo.packOptions[0])
      : null;

  const displayPrice = Number(isColorPack ? cheapestPack?.price ?? 0 : combo.comboPrice ?? 0);
  const displayOriginal = Number(
    isColorPack ? cheapestPack?.originalPrice ?? 0 : combo.originalPrice ?? 0
  );
  const compareAt = displayOriginal > displayPrice ? displayOriginal : 0;
  const savingsPct = compareAt > 0 ? Math.round(((compareAt - displayPrice) / compareAt) * 100) : 0;

  // Gather images from combo itself, falling back to bundled sub-products
  const images = (combo.images || []).filter(Boolean);
  if (images.length === 0 && Array.isArray(combo.products)) {
    for (const entry of combo.products) {
      const subImgs = entry?.product?.variants?.[0]?.images || [];
      for (const img of subImgs) {
        if (img && !images.includes(img)) images.push(img);
      }
    }
  }

  // Determine real minimum stock across constituent products in the combo
  const subStocks = [];
  const bundleItems = [];
  if (Array.isArray(combo.products)) {
    for (const entry of combo.products) {
      const p = entry?.product;
      if (!p) continue;
      bundleItems.push(p.name);
      const variant =
        p.variants?.find((v) => String(v._id) === String(entry.variantId)) || p.variants?.[0];
      if (variant) {
        const st = getVariantTotalStock(variant);
        if (Number.isFinite(st)) subStocks.push(st);
      }
    }
  }
  const bundleStock = subStocks.length > 0 ? Math.max(0, Math.min(...subStocks)) : 99;

  return {
    _id: String(combo._id),
    slug: combo.slug,
    name: combo.name,
    description: combo.description || '',
    category: { name: 'Combo Offers', slug: 'combo', hasSizes: false },
    isCombo: true,
    comboId: String(combo._id),
    comboType: combo.type || 'multi-product',
    comboPieces: piecesPerUnit(combo),
    comboSavingsPercent: savingsPct,
    bundleItems,
    isReadyToShip: true,
    basePrice: displayPrice,
    weight: Number(combo.weight) || 0,
    rating: 0,
    reviewCount: 0,
    tags: ['combo'],
    variants: [
      {
        _id: 'combo',
        color: 'Signature Bundle',
        colorHex: '#D6336C',
        price: displayPrice,
        compareAtPrice: compareAt,
        images,
        stockMode: 'common',
        commonStock: bundleStock,
        sizes: [{ size: NO_SIZE, stock: bundleStock }],
      },
    ],
  };
}

// Single source of truth for /product/[slug] — seamlessly serves both regular Products and Combos.
export const getProductPageData = unstable_cache(
  async (idOrSlug) => {
    await dbConnect();

    let product = await Product.findOne({ ...getFilter(idOrSlug), isActive: true })
      .populate('category', 'name slug sizes type sizeChart hasSizes')
      .lean();

    if (!product) {
      const combo = await Combo.findOne({ ...getFilter(idOrSlug), isActive: true })
        .populate('products.product', 'name slug basePrice category variants description')
        .populate('baseProduct', 'name slug basePrice category variants description')
        .lean();

      if (!combo) return null;
      product = normalizeComboAsProduct(combo);
    }

    const cardSelect = {
      name: 1,
      slug: 1,
      basePrice: 1,
      rating: 1,
      reviewCount: 1,
      isBestSeller: 1,
      tags: 1,
      fabric: 1,
      category: 1,
      variants: { $slice: 1 },
    };

    const [reviews, sameCategoryCandidates] = await Promise.all([
      Review.find({ product: product._id, ...APPROVED_REVIEW_FILTER })
        .select('customerName rating comment images isVerifiedPurchase createdAt')
        .sort({ createdAt: -1 })
        .limit(200)
        .lean(),
      product.category?._id
        ? Product.find({
            category: product.category._id,
            _id: { $ne: product._id },
            isActive: true,
          })
            .select(cardSelect)
            .sort({ isBestSeller: -1, soldCount: -1, createdAt: -1 })
            .limit(16)
            .lean()
        : [],
    ]);

    const targetTags = (product.tags || []).map((t) => String(t).toLowerCase());
    const targetFabricWords = String(product.fabric || '')
      .toLowerCase()
      .split(/[\s,;]+/)
      .filter((w) => w.length > 2);

    const pickedIds = new Set([String(product._id)]);
    const related = pickAvailableRelated(
      sameCategoryCandidates,
      pickedIds,
      4,
      targetTags,
      targetFabricWords
    );

    if (related.length < 4) {
      const fallbackCandidates = await Product.find({
        _id: { $nin: Array.from(pickedIds) },
        isActive: true,
      })
        .select(cardSelect)
        .sort({ isBestSeller: -1, soldCount: -1, createdAt: -1 })
        .limit(20)
        .lean();

      related.push(
        ...pickAvailableRelated(
          fallbackCandidates,
          pickedIds,
          4 - related.length,
          targetTags,
          targetFabricWords
        )
      );
    }

    // Compute rating summary strictly from approved reviews
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let ratingSum = 0;
    for (const r of reviews) {
      const stars = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
      distribution[stars] += 1;
      ratingSum += Number(r.rating) || 0;
    }
    const reviewSummary = {
      total: reviews.length,
      average: reviews.length ? Math.round((ratingSum / reviews.length) * 10) / 10 : 0,
      distribution,
    };

    // Strip ObjectIds/Dates so it can cross the server -> client boundary
    return JSON.parse(JSON.stringify({ product, reviews, reviewSummary, related }));
  },
  ['product-page'],
  { revalidate: 60, tags: ['products', 'combos'] }
);
