import mongoose from 'mongoose';

const BannerSchema = new mongoose.Schema(
  {
    // Only the desktop image is mandatory
    desktopImage: { type: String, required: true, trim: true },
    desktopImageMeta: { type: mongoose.Schema.Types.Mixed, default: undefined },

    // Everything below is optional
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    buttonLabel: { type: String, default: '', trim: true },
    buttonLink: { type: String, default: '', trim: true },

    imagePositionDesktop: { type: String, default: 'center center' },
    imagePositionMobile: { type: String, default: 'center center' },

    displayOrder: { type: Number, default: 0 },
    autoplayInterval: { type: Number, default: 6000, min: 2500, max: 30000 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== 'production' && mongoose.models.Banner) {
  delete mongoose.models.Banner;
}

export default mongoose.models.Banner || mongoose.model('Banner', BannerSchema);