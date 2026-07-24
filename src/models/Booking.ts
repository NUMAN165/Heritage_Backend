import mongoose, { Schema, Document } from 'mongoose';

export interface IVisitor {
  name: string;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  nationality: 'DOMESTIC' | 'FOREIGNER' | 'SAARC';
  idProofType: 'AADHAAR' | 'PASSPORT' | 'DRIVING_LICENSE' | 'VOTER_ID';
  idProofNumber: string;
  ticketType: 'ADULT' | 'CHILD';
  price: number;
}

export interface IBooking extends Document {
  bookingReference: string;
  user: mongoose.Types.ObjectId;
  site: mongoose.Types.ObjectId;
  slot: mongoose.Types.ObjectId;
  visitDate: Date;
  timeSlot: string;
  visitors: IVisitor[];
  totalAmount: number;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
  isUsed: boolean;
  usedAt?: Date;
  qrCodeUrl?: string;
  ticketPdfUrl?: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const visitorSchema = new Schema<IVisitor>({
  name: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 1 },
  gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], required: true },
  nationality: { type: String, enum: ['DOMESTIC', 'FOREIGNER', 'SAARC'], required: true },
  idProofType: {
    type: String,
    enum: ['AADHAAR', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID'],
    required: true,
  },
  idProofNumber: { type: String, required: true, trim: true },
  ticketType: { type: String, enum: ['ADULT', 'CHILD'], required: true },
  price: { type: Number, required: true, min: 0 },
});

const bookingSchema = new Schema<IBooking>(
  {
    bookingReference: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    site: { type: Schema.Types.ObjectId, ref: 'HeritageSite', required: true },
    slot: { type: Schema.Types.ObjectId, ref: 'Slot', required: true },
    visitDate: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    visitors: [visitorSchema],
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED'],
      default: 'PENDING',
      index: true,
    },
    isUsed: { type: Boolean, default: false },
    usedAt: { type: Date },
    qrCodeUrl: { type: String },
    ticketPdfUrl: { type: String },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
