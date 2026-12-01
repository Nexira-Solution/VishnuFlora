/**
 * Vishnu Flora seed.   npm run seed        -> add/update everything (safe to re-run)
 *                      npm run seed:reset  -> wipe products/categories/banners/combos/coupons first
 *
 * Everything the website shows is read from MongoDB, and this script is what puts it there:
 *   admin account, store settings, categories, products (+colour variants, bouquet sizes, prices, stock),
 *   banners, combos, coupons, and the IMAGES for all of them (saved in storage/uploads/seed).
 *
 * Images, in priority order:
 *   1. your own photo   -> put  seed-images/<slot>.jpg  (slot names are printed while seeding)
 *   2. downloaded photo -> real flower photo fetched from loremflickr (needs internet)
 *   3. generated art    -> a clean flower illustration, so nothing is ever blank
 * Replace any of them later in Admin > Products (images upload straight to the database/backend).
 */
for (const f of ['.env.local', '.env']) require('dotenv').config({ path: f });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const slugify = require('slugify');
const catalog = require('./seed-data/catalog.json');

const URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const RESET = process.argv.includes('--reset');
const OUT = path.join(process.cwd(), 'storage', 'uploads', 'seed');
const OWN = path.join(process.cwd(), 'seed-images');
fs.mkdirSync(OUT, { recursive: true });

const slug = (s) => slugify(s, { lower: true, strict: true });
const loose = (name) => mongoose.models[name] || mongoose.model(name, new mongoose.Schema({}, { strict: false, timestamps: true }));

/* ------------------------------ images ------------------------------ */
let lock = 100;
const stats = { own: 0, photo: 0, art: 0 };

function art(hex, n) {
  // simple bouquet illustration in the product colour
  const rnd = (i) => { const x = Math.sin(n * 97 + i * 31) * 10000; return x - Math.floor(x); };
  const petals = (cx, cy, r, c) => Array.from({ length: 8 }, (_, k) => `<ellipse cx="${cx}" cy="${cy - r}" rx="${r * 0.55}" ry="${r}" fill="${c}" opacity=".92" transform="rotate(${k * 45} ${cx} ${cy})"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="${r * 0.4}" fill="#FFB627"/>`;
  const cols = [hex, '#FFFFFF55', '#F26D9A', '#FFB627', hex];
  let f = '';
  for (let i = 0; i < 7; i++) {
    const cx = 200 + (rnd(i) - 0.5) * 300, cy = 190 + rnd(i + 9) * 150, r = 34 + rnd(i + 3) * 26;
    f += `<path d="M${cx} ${cy} Q ${300 + (cx - 300) * 0.3} 560 300 720" stroke="#2E8B57" stroke-width="7" fill="none"/>` + petals(cx + 100, cy, r, i % 3 === 1 ? '#FFFFFFCC' : cols[i % cols.length]);
  }
  const leaves = Array.from({ length: 6 }, (_, i) => `<ellipse cx="${190 + i * 38}" cy="${520 - (i % 2) * 40}" rx="16" ry="48" fill="#2E8B57" opacity=".85" transform="rotate(${-50 + i * 20} ${190 + i * 38} 560)"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2CC"/><stop offset="1" stop-color="#FFEEF3"/></linearGradient></defs><rect width="600" height="750" fill="url(#g)"/>${leaves}${f}<path d="M170 560 L430 560 L360 740 L240 740Z" fill="#FAD1DE"/><path d="M170 560 L300 600 L430 560" fill="none" stroke="#D6336C" stroke-width="6"/></svg>`;
}

async function getImage(slot, tags, hex = '#D6336C') {
  // 1. user photo
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    const p = path.join(OWN, `${slot}.${ext}`);
    if (fs.existsSync(p)) {
      fs.copyFileSync(p, path.join(OUT, `${slot}.${ext}`));
      stats.own++;
      return `/uploads/seed/${slot}.${ext}`;
    }
  }
  const cached = path.join(OUT, `${slot}.jpg`);
  if (fs.existsSync(cached) && fs.statSync(cached).size > 20000) { stats.photo++; return `/uploads/seed/${slot}.jpg`; }
  // 2. real photo
  try {
    const url = `https://loremflickr.com/1200/1500/${tags}/all?lock=${lock++}`;
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(25000) });
    const buf = Buffer.from(await res.arrayBuffer());
    if (res.ok && (res.headers.get('content-type') || '').startsWith('image/') && buf.length > 20000) {
      fs.writeFileSync(cached, buf);
      stats.photo++;
      return `/uploads/seed/${slot}.jpg`;
    }
  } catch {}
  // 3. generated art
  fs.writeFileSync(path.join(OUT, `${slot}.svg`), art(hex, lock++));
  stats.art++;
  return `/uploads/seed/${slot}.svg`;
}

// run async jobs with a small concurrency limit
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

/* ------------------------------- main ------------------------------- */
async function main() {
  if (!URI) { console.error('Missing MONGO_URI in .env'); process.exit(1); }
  await mongoose.connect(URI);
  console.log('Connected to', mongoose.connection.name);

  const Admin = loose('Admin'), Category = loose('Category'), Product = loose('Product'), Banner = loose('Banner'),
        Combo = loose('Combo'), Coupon = loose('Coupon'), Settings = loose('Settings');

  if (RESET) {
    await Promise.all([Category, Product, Banner, Combo, Coupon].map((M) => M.deleteMany({})));
    console.log('Cleared old catalog data.');
  }

  /* admin */
  const email = (process.env.ADMIN_EMAIL || 'vishnuflora@gmail.com').toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(pw, 10);
  await Admin.findOneAndUpdate({ email }, { $set: { name: 'Admin', email, passwordHash, role: 'owner', failedAttempts: 0, lockUntil: null } }, { upsert: true });
  console.log('Admin ready:', email);

  /* images for products */
  const jobs = [];
  catalog.products.forEach((p) => p.colors.forEach((c, ci) => [1, 2].forEach((n) => jobs.push({ slot: `${slug(p.name)}-${ci + 1}-${n}`, tags: `${c[2]}`, hex: c[1] }))));
  catalog.banners.forEach((b, i) => jobs.push({ slot: `banner-${i + 1}`, tags: b.tags, hex: '#D6336C' }));
  catalog.combos.forEach((c, i) => jobs.push({ slot: `combo-${i + 1}`, tags: c.tags, hex: '#FFB627' }));
  console.log(`Preparing ${jobs.length} images (this can take a minute the first time)...`);
  const img = {};
  await pool(jobs, 4, async (j) => { img[j.slot] = await getImage(j.slot, j.tags, j.hex); process.stdout.write('.'); });
  console.log(`\nImages: ${stats.own} yours, ${stats.photo} photos, ${stats.art} illustrations`);

  /* categories */
  const catId = {};
  for (let i = 0; i < catalog.categories.length; i++) {
    const c = catalog.categories[i];
    const first = catalog.products.find((p) => p.cat === c.name);
    const image = first ? img[`${slug(first.name)}-1-1`] : '';
    const doc = await Category.findOneAndUpdate(
      { slug: slug(c.name) },
      { $set: { name: c.name, slug: slug(c.name), description: c.desc, image, hasSizes: true, sizes: c.sizes, sortOrder: i, isActive: true, parent: null,
          seoTitle: `${c.name} in Chennai | Vishnu Flora`, seoDescription: `${c.desc} Order ${c.name.toLowerCase()} online from Vishnu Flora, Solinganallur, Chennai.` } },
      { upsert: true, new: true }
    );
    catId[c.name] = doc._id;
  }
  console.log('Categories:', catalog.categories.length);

  /* products */
  const prodBySlug = {};
  let k = 0;
  for (const p of catalog.products) {
    k++;
    const ps = slug(p.name);
    const sku = `VF-${String(k).padStart(3, '0')}`;
    const variants = p.colors.map((c, ci) => ({
      color: c[0], colorHex: c[1],
      images: [img[`${ps}-${ci + 1}-1`], img[`${ps}-${ci + 1}-2`]],
      price: Math.round(p.base / 10) * 10 - 1,
      compareAtPrice: ci === 0 ? Math.round((p.base * 1.15) / 10) * 10 - 1 : 0,
      stockMode: 'size', commonStock: 0,
      sizes: p.sizeRows.map((s, si) => ({ size: s.size, stock: 12 - si * 2, sku: `${sku}-${ci + 1}${si + 1}`, price: Math.round((p.base * s.m) / 10) * 10 - 1 })),
    }));
    const basePrice = Math.min(...variants.flatMap((v) => v.sizes.map((s) => s.price)));
    const doc = await Product.findOneAndUpdate(
      { slug: ps },
      { $set: {
          name: p.name, slug: ps, sku, description: p.desc, category: catId[p.cat], fabric: p.flowers, tags: p.tags,
          variants, sizeChart: [], optionGroups: p.optionGroups, pantOptions: [], shawlOptions: [], sleeveOptions: [], zipOptions: [],
          weight: 0, freeShipping: false, freeShippingStates: [], isReadyToShip: true, basePrice,
          discount: { isActive: false, type: 'percent', value: 0, startsAt: null, endsAt: null },
          isBestSeller: !!p.best, isTopSeller: !!p.best, isActiveSeller: true, isFeatured: !!p.best, isActive: true,
          seoTitle: `${p.name} | Flower Bouquet in Chennai`, seoDescription: `${p.desc} Order online from Vishnu Flora, Solinganallur, Chennai.`,
      }, $setOnInsert: { rating: 0, reviewCount: 0, soldCount: 0 } },
      { upsert: true, new: true }
    );
    prodBySlug[ps] = doc;
  }
  console.log('Products:', catalog.products.length);

  /* banners */
  await Banner.deleteMany({});
  for (let i = 0; i < catalog.banners.length; i++) {
    const b = catalog.banners[i];
    await Banner.create({ title: b.title, subtitle: b.subtitle, image: img[`banner-${i + 1}`], mobileImage: '', link: b.link, buttonText: b.buttonText, sortOrder: i, isActive: true });
  }
  console.log('Banners:', catalog.banners.length);

  /* combos */
  for (let i = 0; i < catalog.combos.length; i++) {
    const c = catalog.combos[i];
    const items = c.items.map((s) => prodBySlug[s]).filter(Boolean);
    if (!items.length) continue;
    const originalPrice = items.reduce((t, p) => t + p.variants[0].sizes[Math.min(1, p.variants[0].sizes.length - 1)].price, 0);
    await Combo.findOneAndUpdate(
      { slug: slug(c.name) },
      { $set: { type: 'multi-product', name: c.name, slug: slug(c.name), images: [img[`combo-${i + 1}`]], description: c.desc,
          products: items.map((p) => ({ product: p._id, variantId: String(p.variants[0]._id), size: p.variants[0].sizes[Math.min(1, p.variants[0].sizes.length - 1)].size })),
          comboPrice: c.price, originalPrice: Math.max(originalPrice, c.price), piecesPerCombo: items.length, weight: 0, pieceWeight: 0,
          freeShipping: false, freeShippingStates: [], colors: [], packOptions: [], sizeChart: [], isActive: true } },
      { upsert: true }
    );
  }
  console.log('Combos:', catalog.combos.length);

  /* coupons */
  for (const c of catalog.coupons) {
    await Coupon.findOneAndUpdate({ code: c.code }, { $set: { ...c, isActive: true, expiresAt: null, usageLimit: 0 }, $setOnInsert: { usedCount: 0 } }, { upsert: true });
  }

  /* settings: only fills fields that are still empty, so admin edits are never overwritten */
  const existing = (await Settings.findOne({ key: 'global' }).lean()) || {};
  const patch = { key: 'global' };
  for (const [key, v] of Object.entries(catalog.settings)) if (existing[key] === undefined || existing[key] === '' || RESET) patch[key] = v;
  await Settings.findOneAndUpdate({ key: 'global' }, { $set: patch }, { upsert: true });
  console.log('Settings ready.');

  console.log(`\nDone!  Open /admin/login  ->  ${email}  /  ${pw}\n`);
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
