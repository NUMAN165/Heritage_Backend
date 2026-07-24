import { Router } from 'express';
import {
  getSites,
  getSiteBySlug,
  createSite,
  updateSite,
  deleteSite,
  getAvailableSlots,
  batchGenerateSlots,
} from '../controllers/siteController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', getSites);
router.get('/:slug', getSiteBySlug);
router.post('/', protect, authorize('admin'), createSite);
router.put('/:id', protect, authorize('admin'), updateSite);
router.delete('/:id', protect, authorize('admin'), deleteSite);

// Slot Routes
router.get('/:siteId/slots', getAvailableSlots);
router.post('/:siteId/slots/generate', protect, authorize('admin'), batchGenerateSlots);

export default router;
