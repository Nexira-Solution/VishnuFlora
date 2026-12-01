# Vishnu Flora — Bouquet & Flower Shop

Next.js 14 + MongoDB. Full storefront, cart, checkout, coupons, gift hampers, reviews and admin panel.
**Every product, image, banner, price and contact detail comes from MongoDB.**

## Run locally (3 steps)
1. Start MongoDB (Compass connected to `mongodb://localhost:27017`).
2. `npm install`
3. `npm run seed` then `npm run dev` → http://localhost:3000

Admin: http://localhost:3000/admin/login — `vishnuflora@gmail.com` / `Admin@123` (from `.env`; change it).

`.env` accepts `MONGO_URI` (or `MONGODB_URI`). Images upload to `storage/uploads` automatically when Cloudflare R2 is not configured.

## Images
`npm run seed` fills images in this order: your photos in `seed-images/` → downloaded flower photos → generated illustration.
For shop-quality results, add your own photos (see `seed-images/README.txt`) and run `npm run seed:reset`,
or upload them in **Admin → Products / Banners / Categories**.

## Your logo & colours
- Replace `public/logo.svg` (or set `logo` in Admin → Store Settings) and `app/icon.svg` (favicon).
- Palette: 6 tokens in `tailwind.config.js` + `app/globals.css`.

## Where things are
- Landing page: `app/(shop)/page.js` · Hero: `components/HeroSection.js` · Card: `components/ProductCard.js`
- Header/Footer: `components/Navbar.js`, `components/Footer.js` · Animations: `components/Reveal.js`, `app/globals.css`
- Contact/SEO/shipping: Admin → Store Settings · Design/data spec: `docs/vishnu-flora-prompt.json`
- Starting catalog: `scripts/seed-data/catalog.json`
