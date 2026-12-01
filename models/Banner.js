import mongoose from 'mongoose';

const BannerSchema = new mongoose.Schema(
  {
    eyebrow: { type: String, default: '' },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    image: { type: String, required: true },
    mobileImage: { type: String, default: '' },
    focalPosition: { type: String, default: 'center' },
    link: { type: String, default: '' },
    buttonText: { type: String, default: 'Shop Now' },
    secondaryButtonText: { type: String, default: '' },
    secondaryLink: { type: String, default: '' },
    backgroundColor: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== 'production' && mongoose.models.Banner) {
  delete mongoose.models.Banner;
}

export default mongoose.models.Banner || mongoose.model('Banner', BannerSchema);
