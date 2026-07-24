import { Router } from 'express';
import { getAdminAnalytics, issuePaymentRefund } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/analytics', protect, authorize('admin'), getAdminAnalytics);
router.post('/refund', protect, authorize('admin'), issuePaymentRefund);

export default router;
