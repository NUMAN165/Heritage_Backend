import mongoose from 'mongoose';
import { Slot, ISlot } from '../models/Slot.js';
import { HeritageSite } from '../models/HeritageSite.js';
import { ApiError } from '../utils/ApiError.js';

export const STANDARD_TIME_SLOTS = [
  '06:00 AM - 09:00 AM',
  '09:00 AM - 12:00 PM',
  '12:00 PM - 03:00 PM',
  '03:00 PM - 06:00 PM',
];

export const generateSlotsForSite = async (
  siteId: string,
  startDate: string,
  endDate: string,
  capacityOverride?: number
): Promise<ISlot[]> => {
  const site = await HeritageSite.findById(siteId);
  if (!site) {
    throw new ApiError(404, 'Heritage Site not found');
  }

  const capacity = capacityOverride || site.maxCapacityPerSlot;
  const createdSlots: ISlot[] = [];

  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const formattedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    for (const timeSlot of STANDARD_TIME_SLOTS) {
      try {
        const slot = await Slot.findOneAndUpdate(
          { site: site._id, date: formattedDate, timeSlot },
          { $setOnInsert: { capacity, bookedCount: 0 } },
          { upsert: true, new: true }
        );
        createdSlots.push(slot);
      } catch (err) {
        // Ignore duplicate key error if already exists
      }
    }
  }

  return createdSlots;
};
