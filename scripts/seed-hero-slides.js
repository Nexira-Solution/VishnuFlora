for (const f of ['.env.local', '.env']) require('dotenv').config({ path: f });
const mongoose = require('mongoose');

const URI = process.env.MONGODB_URI || process.env.MONGO_URI;

const INITIAL_HERO_SLIDES = [
  {
    title: 'A Garden of Beautiful Moments',
    description: 'Discover the beauty of fresh flowers.',
    desktopImage: '/hero/hero-1.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 1,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
  {
    title: 'Every Bloom Tells a Story',
    description: 'Find the perfect flowers for every occasion.',
    desktopImage: '/hero/hero-2.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 2,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
  {
    title: 'Make Every Moment Bloom',
    description: 'Thoughtfully arranged flowers and gifts.',
    desktopImage: '/hero/hero-3.png',
    mobileImage: '',
    buttonLabel: 'Explore Collections',
    buttonLink: '/collections',
    displayOrder: 3,
    isActive: true,
    autoplayInterval: 6000,
    imagePositionDesktop: 'center center',
    imagePositionMobile: 'center center',
  },
];

async function main() {
  if (!URI) {
    console.error('Missing MONGODB_URI / MONGO_URI');
    process.exit(1);
  }
  await mongoose.connect(URI);
  const HeroSlide =
    mongoose.models.HeroSlide ||
    mongoose.model('HeroSlide', new mongoose.Schema({}, { strict: false, timestamps: true, collection: 'heroSlides' }));
  const Settings =
    mongoose.models.Settings ||
    mongoose.model('Settings', new mongoose.Schema({}, { strict: false, timestamps: true }));

  const count = await HeroSlide.countDocuments();
  if (count === 0) {
    await HeroSlide.insertMany(INITIAL_HERO_SLIDES);
    console.log('Seeded 3 initial hero slides into heroSlides collection.');
  } else {
    console.log(`heroSlides already has ${count} document(s); skipping insert.`);
  }

  await Settings.updateOne(
    { key: 'global' },
    { $set: { heroSlidesInitialized: true }, $setOnInsert: { key: 'global' } },
    { upsert: true }
  );
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
