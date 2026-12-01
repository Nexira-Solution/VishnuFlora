import mongoose from 'mongoose';

// Per-state shipping override. A field left null means "use the global value".
const StateShippingSchema = new mongoose.Schema(
  {
    state: { type: String, required: true },
    enabled: { type: Boolean, default: true }, // false = we don't deliver here
    pricePerKg: { type: Number, default: null },
    defaultShippingCharge: { type: Number, default: null },
    freeShippingAbove: { type: Number, default: null },
  },
  { _id: false }
);

// One YouTube live / video slot (Yesterday, Today or Tomorrow).
const LiveSlotSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    url: { type: String, default: '' },
  },
  { _id: false }
);

const LiveStreamsSchema = new mongoose.Schema(
  {
    yesterday: { type: LiveSlotSchema, default: () => ({}) },
    today: { type: LiveSlotSchema, default: () => ({}) },
    tomorrow: { type: LiveSlotSchema, default: () => ({}) },
  },
  { _id: false }
);

const FooterLinkSchema = new mongoose.Schema(
  {
    label: { type: String, default: '', trim: true },
    route: { type: String, default: '', trim: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const SettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    storeName: { type: String },
    logo: { type: String },
    whatsapp: { type: String },
    instagram: { type: String },
    address: { type: String },

    // Storefront contact + brand details (edited in Admin > Store Settings)
    tagline: { type: String },
    phone: { type: String },
    phone2: { type: String },
    email: { type: String },
    openingHours: { type: String },
    deliveryNote: { type: String },
    topBarMessage: { type: String, default: '' },
    marqueeText: { type: String, default: '' },
    mapUrl: { type: String }, // Google Maps link for "Get directions"
    facebook: { type: String },
    youtube: { type: String },

    // Admin-managed Footer & Brand Display settings
    footerLogo: { type: String, default: '' },
    footerDescription: { type: String, default: '' },
    developerCredit: { type: String, default: 'Crafted by Nexira Solutions' },
    developerUrl: { type: String, default: '' },
    footerBg: { type: String, default: '#FFF0F5' },
    footerTextColor: { type: String, default: '#35252B' },
    footerAccentColor: { type: String, default: '#D6336C' },
    shopLinks: { type: [FooterLinkSchema], default: [] },
    helpLinks: { type: [FooterLinkSchema], default: [] },

    // Weight-based shipping. See lib/shipping.js, the only place this is calculated.
    shippingFee: { type: Number, default: 0 },
    weightPerPiece: { type: Number, default: 0 },
    pricePerKg: { type: Number, default: 0 },
    defaultShippingCharge: { type: Number, default: 0 },
    freeShippingAbove: { type: Number, default: 0 },
    stateShipping: { type: [StateShippingSchema], default: [] },

    liveStreams: { type: LiveStreamsSchema, default: () => ({}) },

    seoTitle: { type: String },
    seoDescription: { type: String },
    heroSlidesInitialized: { type: Boolean, default: false },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV !== 'production' && mongoose.models.Settings) {
  delete mongoose.models.Settings;
}

export default mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);
