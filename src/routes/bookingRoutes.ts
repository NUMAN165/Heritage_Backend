import { Router } from 'express';
import {
  createBookingHold,
  getMyBookings,
  getBookingById,
  validateGateTicket,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/hold', protect, createBookingHold);
router.get('/my-bookings', protect, getMyBookings);
router.get('/:id', protect, getBookingById);

// Gate Staff Scanning / Validation Endpoint
router.post('/validate', protect, validateGateTicket);

export default router;
