for (const f of ['.env.local', '.env']) require('dotenv').config({ path: f });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const GIFT_HAMPERS = [
  {
    name: 'Blush Rose & Artisan Truffle Hatbox Hamper',
    slug: 'blush-rose-artisan-truffle-hamper',
    sku: 'VF-GH-001',
    description:
      'Handcrafted cream ribbed hatbox filled with blush pink garden roses and fresh gypsophila, paired with an ivory ribbon-tied box of artisan dark chocolate truffles.',
    fabric: 'Blush Roses, Baby’s Breath, Artisan Chocolates',
    tags: ['gift-hamper', 'roses', 'chocolates', 'anniversary', 'birthday'],
    basePrice: 2499,
    weight: 1200,
    isReadyToShip: true,
    isFeatured: true,
    isBestSeller: false,
    variant: {
      color: 'Blush Pink',
      colorHex: '#F28BA8',
      price: 2499,
      compareAtPrice: 2899,
      images: ['/images/gift-hampers/blush-rose-truffle-hamper.jpg'],
      stockMode: 'size',
      commonStock: 18,
      sizes: [{ size: 'One Size', stock: 18, sku: 'VF-GH-001-OS', price: 2499 }],
    },
  },
  {
    name: 'Golden Sunflower & Honey Botanical Crate',
    slug: 'golden-sunflower-honey-crate-hamper',
    sku: 'VF-GH-002',
    description:
      'Warm sunlit wooden tray curated with vibrant golden sunflowers, chamomile daisies, fresh eucalyptus, raw wildflower honey jar with dipper, and a hand-poured candle.',
    fabric: 'Sunflowers, Chamomile, Eucalyptus, Wildflower Honey',
    tags: ['gift-hamper', 'sunflower', 'congratulations', 'corporate'],
    basePrice: 1899,
    weight: 1100,
    isReadyToShip: true,
    isFeatured: true,
    isBestSeller: false,
    variant: {
      color: 'Sunshine Gold',
      colorHex: '#FFB627',
      price: 1899,
      compareAtPrice: 2199,
      images: ['/images/gift-hampers/sunflower-honey-hamper.jpg'],
      stockMode: 'size',
      commonStock: 20,
      sizes: [{ size: 'One Size', stock: 20, sku: 'VF-GH-002-OS', price: 1899 }],
    },
  },
  {
    name: 'Orchid Serenity & Rose Spa Wellness Hamper',
    slug: 'orchid-serenity-spa-wellness-hamper',
    sku: 'VF-GH-003',
    description:
      'Keepsake woven floral hamper pairing delicate white and lilac phalaenopsis orchids with handmade botanical rose soap, rosehip bath salts, and a calming soy candle.',
    fabric: 'Phalaenopsis Orchids, Botanical Bath Salts, Soy Candle',
    tags: ['gift-hamper', 'orchid', 'wellness', 'self-care'],
    basePrice: 2799,
    weight: 1350,
    isReadyToShip: true,
    isFeatured: false,
    isBestSeller: false,
    variant: {
      color: 'Lilac Orchid',
      colorHex: '#C7A7E8',
      price: 2799,
      compareAtPrice: 3299,
      images: ['/images/gift-hampers/orchid-spa-hamper.jpg'],
      stockMode: 'size',
      commonStock: 14,
      sizes: [{ size: 'One Size', stock: 14, sku: 'VF-GH-003-OS', price: 2799 }],
    },
  },
  {
    name: 'Velvet Crimson Rose & Scented Candle Box',
    slug: 'velvet-crimson-rose-candle-hamper',
    sku: 'VF-GH-004',
    description:
      'Curated matte cream celebration box featuring velvety crimson and coral roses nestled with seeded eucalyptus, an amber-glass botanical candle, and artisan French macarons.',
    fabric: 'Crimson Roses, Coral Roses, Scented Candle, Macarons',
    tags: ['gift-hamper', 'crimson', 'luxury', 'love-and-romance'],
    basePrice: 2999,
    weight: 1400,
    isReadyToShip: true,
    isFeatured: true,
    isBestSeller: false,
    variant: {
      color: 'Crimson Velvet',
      colorHex: '#D6336C',
      price: 2999,
      compareAtPrice: 3499,
      images: ['/images/gift-hampers/crimson-rose-celebration-hamper.jpg'],
      stockMode: 'size',
      commonStock: 15,
      sizes: [{ size: 'One Size', stock: 15, sku: 'VF-GH-004-OS', price: 2999 }],
    },
  },
];

async function main() {
  if (!URI) {
    console.error('Missing MONGODB_URI / MONGO_URI');
    process.exit(1);
  }

  for (const item of GIFT_HAMPERS) {
    const imgRel = item.variant.images[0].replace(/^\/+/, '');
    const imgAbs = path.join(process.cwd(), 'public', imgRel);
    if (!fs.existsSync(imgAbs)) {
      console.error('Missing generated image file:', imgAbs);
      process.exit(1);
    }
  }

  await mongoose.connect(URI);
  const Category =
    mongoose.models.Category ||
    mongoose.model('Category', new mongoose.Schema({}, { strict: false, timestamps: true }));
  const Product =
    mongoose.models.Product ||
    mongoose.model('Product', new mongoose.Schema({}, { strict: false, timestamps: true }));

  const cat = await Category.findOneAndUpdate(
    { slug: 'gift-hampers' },
    {
      $setOnInsert: {
        name: 'Gift Hampers',
        slug: 'gift-hampers',
        description: 'Thoughtfully curated luxury floral gift hampers for every occasion.',
        image: '/images/gift-hampers/blush-rose-truffle-hamper.jpg',
        hasSizes: false,
        sizes: [],
        sortOrder: 14,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  for (const item of GIFT_HAMPERS) {
    await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          name: item.name,
          slug: item.slug,
          sku: item.sku,
          description: item.description,
          category: cat._id,
          fabric: item.fabric,
          tags: item.tags,
          variants: [item.variant],
          weight: item.weight,
          isReadyToShip: item.isReadyToShip,
          basePrice: item.basePrice,
          isFeatured: item.isFeatured,
          isBestSeller: item.isBestSeller,
          isActiveSeller: true,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    console.log('Upserted Gift Hamper:', item.name);
  }

  await mongoose.disconnect();
  console.log('Done seeding 4 Gift Hampers under category:', cat.name);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
