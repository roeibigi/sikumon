import { Router } from 'express';
import {
  createInquiry,
  listInquiries,
  updateInquiryStatus,
} from '../controllers/inquiryController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/', createInquiry); // פתוח לכולם: טופס השארת פרטים
router.get('/', requireAuth, requireAdmin, listInquiries);
router.put('/:id', requireAuth, requireAdmin, updateInquiryStatus);

export default router;
