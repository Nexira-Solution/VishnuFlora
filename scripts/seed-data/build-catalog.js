// Builds scripts/seed-data/catalog.json  (run: node scripts/seed-data/build-catalog.js)
// This is YOUR starting catalog. Edit freely, then `npm run seed:reset`, or just manage everything
// from the admin panel (/admin) once it is loaded.
const fs = require('fs');
const path = require('path');

const BOUQUET = [
  { size: 'Petite (6 stems)', m: 1 },
  { size: 'Classic (12 stems)', m: 1.8 },
  { size: 'Premium (24 stems)', m: 3.2 },
  { size: 'Grand (50 stems)', m: 6 },
];
const SMALL3 = [{ size: 'Small', m: 1 }, { size: 'Medium', m: 1.6 }, { size: 'Large', m: 2.4 }];
const BOX = [{ size: 'Small box', m: 1 }, { size: 'Large box', m: 1.6 }];

const WRAP = [
  { name: 'Wrapping', required: true, choices: [{ label: 'Classic kraft paper', price: 0 }, { label: 'Premium ribbon wrap', price: 100 }] },
  { name: 'Message card', required: false, choices: [{ label: 'No card', price: 0 }, { label: 'Add a handwritten card', price: 49 }] },
];

const categories = [
  { name: 'Rose Bouquets', desc: 'Classic roses for love, anniversaries and apologies.', sizes: BOUQUET.map((s) => s.size), tags: 'red roses bouquet' },
  { name: 'Mixed Bouquets', desc: 'Seasonal blooms arranged by our florists.', sizes: BOUQUET.map((s) => s.size), tags: 'mixed flowers bouquet' },
  { name: 'Wedding Flowers', desc: 'Bridal bouquets and wedding florals.', sizes: BOUQUET.map((s) => s.size), tags: 'wedding bouquet bride' },
  { name: 'Birthday Flowers', desc: 'Bright, cheerful bouquets to celebrate.', sizes: BOUQUET.map((s) => s.size), tags: 'birthday flowers bouquet' },
  { name: 'Orchids & Lilies', desc: 'Elegant long-lasting stems.', sizes: BOUQUET.map((s) => s.size), tags: 'orchid lily flowers' },
  { name: 'Sunflowers & Gerberas', desc: 'Sunny blooms that lift any mood.', sizes: BOUQUET.map((s) => s.size), tags: 'sunflower gerbera bouquet' },
  { name: 'Flower Boxes', desc: 'Luxury blooms in a keepsake box.', sizes: BOX.map((s) => s.size), tags: 'flower box roses' },
  { name: 'Jasmine & Garlands', desc: 'Traditional fresh garlands and mullai.', sizes: SMALL3.map((s) => s.size), tags: 'jasmine garland flowers' },
];

// colours: [name, hex, flickr tags]
const P = (name, cat, base, flowers, desc, tags, colors, extra = {}) => ({ name, cat, base, flowers, desc, tags, colors, ...extra });
const products = [
  P('Red Rose Romance Bouquet', 'Rose Bouquets', 599, 'Red roses, gypsophila, green fillers', 'Velvety red roses hand-tied with baby’s breath. The classic way to say I love you.', ['romantic', 'anniversary', 'love'], [['Deep Red', '#C1121F', 'red,roses,bouquet'], ['Hot Pink', '#E64980', 'pink,roses,bouquet']], { best: true }),
  P('Blush Pink Rose Bouquet', 'Rose Bouquets', 549, 'Pink roses, eucalyptus', 'Soft pink roses with fresh eucalyptus, wrapped in pastel paper.', ['romantic', 'birthday'], [['Blush Pink', '#F4A6C0', 'pink,roses,flowers'], ['Peach', '#FFB38A', 'peach,roses,flowers']]),
  P('White Rose Elegance', 'Rose Bouquets', 649, 'White roses, lisianthus', 'Pure white roses for weddings, thank-yous and quiet moments.', ['wedding', 'sympathy'], [['Pure White', '#F8F4EC', 'white,roses,bouquet']]),
  P('Garden Fresh Mixed Bouquet', 'Mixed Bouquets', 699, 'Seasonal mixed flowers, greens', 'A just-picked garden mix in warm, happy colours.', ['birthday', 'get well'], [['Garden Mix', '#F59F00', 'mixed,flowers,bouquet'], ['Pastel Mix', '#C9B6F2', 'pastel,flowers,bouquet']], { best: true }),
  P('Vibrant Fiesta Bouquet', 'Mixed Bouquets', 799, 'Gerbera, roses, carnations', 'A burst of colour for celebrations big and small.', ['birthday', 'celebration'], [['Fiesta', '#FF6B6B', 'colorful,flowers,bouquet']]),
  P('Bridal Hand Bouquet', 'Wedding Flowers', 1499, 'Roses, orchids, tuberose', 'A hand-crafted bridal bouquet, made to match your day. Order 2 days ahead.', ['wedding', 'bridal'], [['Ivory & Blush', '#F6D6DC', 'bridal,bouquet,wedding'], ['Classic White', '#FBF7F0', 'white,wedding,bouquet']], { best: true }),
  P('Happy Birthday Surprise Bouquet', 'Birthday Flowers', 649, 'Gerbera, carnations, roses', 'Cheerful and bright, the bouquet that makes birthdays pop.', ['birthday', 'celebration'], [['Rainbow', '#FF8A65', 'birthday,flowers,bouquet'], ['Sunny Yellow', '#FFC93C', 'yellow,flowers,bouquet']]),
  P('Sweet Celebration Bouquet', 'Birthday Flowers', 599, 'Gerbera, daisies', 'Playful gerberas and daisies tied with a ribbon.', ['birthday', 'thank you'], [['Candy Pink', '#FF8FB1', 'gerbera,flowers,pink']]),
  P('Purple Orchid Stems', 'Orchids & Lilies', 899, 'Dendrobium orchids', 'Graceful orchid stems that stay fresh for days.', ['anniversary', 'elegant'], [['Royal Purple', '#8E44AD', 'purple,orchid,flowers'], ['White Orchid', '#F5F0FA', 'white,orchid,flowers']]),
  P('White Lily Bouquet', 'Orchids & Lilies', 799, 'Oriental lilies, greens', 'Fragrant white lilies for gifting and gratitude.', ['sympathy', 'get well'], [['White Lily', '#FAF7F2', 'white,lily,flowers'], ['Pink Lily', '#F28DB2', 'pink,lily,flowers']]),
  P('Sunshine Sunflower Bouquet', 'Sunflowers & Gerberas', 599, 'Sunflowers, greens', 'Golden sunflowers to brighten someone’s day.', ['birthday', 'get well', 'congratulations'], [['Sunny Gold', '#FFB703', 'sunflower,bouquet,yellow']], { best: true }),
  P('Gerbera Joy Bouquet', 'Sunflowers & Gerberas', 549, 'Gerbera daisies, fillers', 'Big, bold gerberas in happy shades.', ['birthday', 'congratulations'], [['Orange Pop', '#FF7F11', 'orange,gerbera,flowers'], ['Pink Pop', '#FF5C8A', 'pink,gerbera,flowers']]),
  P('Rose Love Box', 'Flower Boxes', 1299, 'Premium roses in a round box', 'Long-stem roses arranged in a keepsake box.', ['anniversary', 'romantic', 'love'], [['Red Roses', '#B5179E', 'roses,flower,box'], ['Pink Roses', '#F78FB3', 'pink,roses,box']], { best: true, size: BOX }),
  P('Luxe Bloom Box', 'Flower Boxes', 1799, 'Roses, hydrangea, lisianthus', 'Our signature designer box of premium seasonal blooms.', ['anniversary', 'luxury', 'wedding'], [['Pastel Luxe', '#E9D5FF', 'luxury,flowers,arrangement']], { size: BOX }),
  P('Fresh Jasmine Garland', 'Jasmine & Garlands', 149, 'Fresh jasmine (mullai)', 'Fragrant hand-strung jasmine garland, made fresh.', ['traditional', 'pooja', 'wedding'], [['Jasmine White', '#FFFDF5', 'jasmine,garland,flowers']], { size: SMALL3 }),
  P('Marigold Celebration Garland', 'Jasmine & Garlands', 249, 'Marigold (thulukka samanthi)', 'Bright marigold garland for festivals, poojas and decor.', ['traditional', 'festival', 'pooja'], [['Marigold', '#FF9F1C', 'marigold,garland,flowers']], { size: SMALL3 }),
];

const out = {
  settings: {
    storeName: 'Vishnu Flora',
    tagline: 'Fresh flowers, made with love',
    whatsapp: '919363742046',
    phone: '9363742046',
    email: 'Vishnuflorachennai1999@gmail.com',
    address: 'No. 18/1, Perumbakkam Road, Solinganallur, Chennai - 600119',
    deliveryNote: 'Fresh flower delivery across Chennai',
    instagram: '',
    shippingFee: 0, defaultShippingCharge: 60, freeShippingAbove: 999,
    seoTitle: 'Vishnu Flora | Fresh Flower Bouquets in Chennai, Solinganallur',
    seoDescription: 'Fresh rose bouquets, birthday & wedding flowers, flower boxes and garlands from Vishnu Flora, Perumbakkam Road, Solinganallur, Chennai.',
  },
  categories,
  products: products.map((p) => ({
    ...p,
    sizeRows: p.size || BOUQUET,
    optionGroups: p.cat === 'Jasmine & Garlands' ? [] : WRAP,
  })),
  banners: [
    { title: 'Fresh bouquets for every moment', subtitle: 'Hand-tied daily in Solinganallur, Chennai.', link: '/products', buttonText: 'Shop bouquets', tags: 'flower,bouquet,colorful' },
    { title: 'Roses that say it all', subtitle: 'Romantic rose bouquets and flower boxes.', link: '/category/rose-bouquets', buttonText: 'Shop roses', tags: 'roses,bouquet,romantic' },
    { title: 'Flowers for your big day', subtitle: 'Bridal bouquets and wedding florals.', link: '/category/wedding-flowers', buttonText: 'Wedding flowers', tags: 'wedding,bouquet,flowers' },
  ],
  combos: [
    { name: 'Anniversary Duo', desc: 'Red rose bouquet plus the rose love box.', items: ['red-rose-romance-bouquet', 'rose-love-box'], price: 1699, tags: 'roses,gift,flowers' },
    { name: 'Birthday Bright Pair', desc: 'Birthday surprise bouquet plus sunflower bouquet.', items: ['happy-birthday-surprise-bouquet', 'sunshine-sunflower-bouquet'], price: 1099, tags: 'birthday,flowers,gift' },
    { name: 'Pooja Garland Set', desc: 'Jasmine and marigold garlands together.', items: ['fresh-jasmine-garland', 'marigold-celebration-garland'], price: 349, tags: 'garland,flowers,marigold' },
  ],
  coupons: [
    { code: 'WELCOME10', type: 'percent', value: 10, minOrderValue: 499, maxDiscount: 150 },
    { code: 'FLORA100', type: 'flat', value: 100, minOrderValue: 999, maxDiscount: 0 },
  ],
};
fs.writeFileSync(path.join(__dirname, 'catalog.json'), JSON.stringify(out, null, 2));
console.log('catalog.json written:', out.products.length, 'products');
