import mongoose, { Schema, Document } from 'mongoose';

export interface IHeritageSite extends Document {
  name: string;
  slug: string;
  description: string;
  historicalContext?: string;
  location: {
    state: string;
    city: string;
    address: string;
    coordinates?: {
      type: string;
      coordinates: [number, number];
    };
  };
  category: 'Fort' | 'Tomb' | 'Palace' | 'Cave' | 'Temple' | 'Ancient Monument' | 'Museum';
  images: string[];
  ticketPricing: {
    domesticPrice: number;
    foreignerPrice: number;
    saarcPrice: number;
    childPrice: number;
  };
  operatingHours: {
    openTime: string;
    closeTime: string;
    closedDays: string[];
  };
  maxCapacityPerSlot: number;
  rules: string[];
  isFeatured: boolean;
  rating: {
    avgRating: number;
    numReviews: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const heritageSiteSchema = new Schema<IHeritageSite>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, required: true },
    historicalContext: { type: String },
    location: {
      state: { type: String, required: true },
      city: { type: String, required: true },
      address: { type: String, required: true },
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] },
      },
    },
    category: {
      type: String,
      enum: ['Fort', 'Tomb', 'Palace', 'Cave', 'Temple', 'Ancient Monument', 'Museum'],
      required: true,
    },
    images: [{ type: String }],
    ticketPricing: {
      domesticPrice: { type: Number, required: true, min: 0 },
      foreignerPrice: { type: Number, required: true, min: 0 },
      saarcPrice: { type: Number, required: true, min: 0 },
      childPrice: { type: Number, default: 0, min: 0 },
    },
    operatingHours: {
      openTime: { type: String, default: '06:00 AM' },
      closeTime: { type: String, default: '06:00 PM' },
      closedDays: [{ type: String }],
    },
    maxCapacityPerSlot: { type: Number, required: true, default: 500 },
    rules: [{ type: String }],
    isFeatured: { type: Boolean, default: false },
    rating: {
      avgRating: { type: Number, default: 5.0 },
      numReviews: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

heritageSiteSchema.index({ 'location.coordinates': '2dsphere' });

export const HeritageSite = mongoose.model<IHeritageSite>('HeritageSite', heritageSiteSchema);
