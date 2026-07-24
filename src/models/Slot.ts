import mongoose, { Schema, Document } from 'mongoose';

export interface ISlot extends Document {
  site: mongoose.Types.ObjectId;
  date: Date;
  timeSlot: string;
  capacity: number;
  bookedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const slotSchema = new Schema<ISlot>(
  {
    site: { type: Schema.Types.ObjectId, ref: 'HeritageSite', required: true, index: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true }, // e.g. "09:00 AM - 12:00 PM"
    capacity: { type: Number, required: true },
    bookedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Compound index to guarantee unique slot per site, date, and timeSlot
slotSchema.index({ site: 1, date: 1, timeSlot: 1 }, { unique: true });

export const Slot = mongoose.model<ISlot>('Slot', slotSchema);
