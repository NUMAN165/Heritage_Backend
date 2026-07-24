import cron from 'node-cron';
import { Booking } from '../models/Booking.js';
import { Slot } from '../models/Slot.js';

export const startBookingCleanupJob = (): void => {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log('⏰ [Cron Job] Checking for expired unpaid bookings...');
    try {
      const now = new Date();
      const expiredBookings = await Booking.find({
        status: 'PENDING',
        expiresAt: { $lt: now },
      });

      if (expiredBookings.length === 0) {
        return;
      }

      console.log(`⏰ [Cron Job] Found ${expiredBookings.length} expired bookings to release.`);

      for (const booking of expiredBookings) {
        booking.status = 'EXPIRED';
        await booking.save();

        // Release capacity on the slot
        if (booking.slot) {
          const visitorCount = booking.visitors.length;
          await Slot.findByIdAndUpdate(booking.slot, {
            $inc: { bookedCount: -visitorCount },
          });
        }
      }
      console.log(`✅ [Cron Job] Successfully released ${expiredBookings.length} expired bookings.`);
    } catch (error) {
      console.error('❌ [Cron Job] Error cleaning up expired bookings:', error);
    }
  });
};
