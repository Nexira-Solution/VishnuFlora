import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Product from '@/models/Product';
import Combo from '@/models/Combo';

export async function POST(req) {
  await dbConnect();
  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids) ? body.ids.filter(Boolean) : [];

  if (!ids.length) return NextResponse.json({ products: [] });

  const [products, combos] = await Promise.all([
    Product.find({ _id: { $in: ids }, isActive: true }).lean(),
    Combo.find({ _id: { $in: ids }, isActive: true }).lean(),
  ]);

  const mappedCombos = combos.map((c) => {
    const isColorPack = c.type === 'color-pack';
    const cheapestPack =
      isColorPack && c.packOptions?.length
        ? c.packOptions.reduce((min, p) => (p.price < min.price ? p : min), c.packOptions[0])
        : null;
    const price = Number(isColorPack ? cheapestPack?.price ?? 0 : c.comboPrice ?? 0);
    const compareAt = Number(isColorPack ? cheapestPack?.originalPrice ?? 0 : c.originalPrice ?? 0);

    return {
      _id: String(c._id),
      slug: c.slug,
      name: c.name,
      href: `/product/${c.slug}`,
      isCombo: true,
      basePrice: price,
      variants: [
        {
          _id: 'combo',
          price,
          compareAtPrice: compareAt > price ? compareAt : 0,
          images: (c.images || []).slice(0, 2),
          stockMode: 'common',
          commonStock: 99,
          sizes: [{ size: 'One Size', stock: 99 }],
        },
      ],
    };
  });

  return NextResponse.json({
    products: [...JSON.parse(JSON.stringify(products)), ...mappedCombos],
  });
}
