import mongoose from 'mongoose';

const ImageMetaSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    type: { type: String, default: '', trim: true },
    size: { type: Number, default: 0 },
  },
  { _id: false }
);

const HeroSlideSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: '', trim: true, maxlength: 360 },
    desktopImage: { type: String, required: true, trim: true },
    desktopImageMeta: { type: ImageMetaSchema, default: undefined },
    mobileImage: { type: String, default: '', trim: true },
    mobileImageMeta: { type: ImageMetaSchema, default: undefined },
    buttonLabel: { type: String, default: 'Explore Collections', trim: true, maxlength: 60 },
    buttonLink: { type: String, default: '/collections', trim: true, maxlength: 300 },
    displayOrder: { type: Number, required: true, default: 1, min: 0 },
    isActive: { type: Boolean, default: true },
    autoplayInterval: { type: Number, default: 6000, min: 2500, max: 30000 },
    imagePositionDesktop: { type: String, default: 'center center', trim: true, maxlength: 40 },
    imagePositionMobile: { type: String, default: 'center center', trim: true, maxlength: 40 },
  },
  { timestamps: true, collection: 'heroSlides' }
);

HeroSlideSchema.index({ isActive: 1, displayOrder: 1, createdAt: 1 });

if (process.env.NODE_ENV !== 'production' && mongoose.models.HeroSlide) {
  delete mongoose.models.HeroSlide;
}

export default mongoose.models.HeroSlide || mongoose.model('HeroSlide', HeroSlideSchema);
