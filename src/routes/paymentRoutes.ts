import { Router } from 'express';
import { verifyPayment, handleRazorpayWebhook } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/verify', protect, verifyPayment);
router.post('/webhook', handleRazorpayWebhook);

export default router;
