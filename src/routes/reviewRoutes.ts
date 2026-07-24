import { Router } from 'express';
import { getReviews, createReview, deleteReview } from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getReviews);
router.post('/', protect, createReview);
router.delete('/:id', protect, authorize('admin'), deleteReview);

export default router;
