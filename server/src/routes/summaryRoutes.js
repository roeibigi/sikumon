import { Router } from 'express';
import {
  listSummaries,
  mySummaries,
  getSummary,
  createSummary,
  updateSummary,
  deleteSummary,
} from '../controllers/summaryController.js';
import { requireAuth } from '../middleware/auth.js';
import reviewRoutes from './reviewRoutes.js';

const router = Router();

router.use(requireAuth);

router.get('/', listSummaries);
router.get('/mine', mySummaries); // חייב להופיע לפני '/:id', אחרת "mine" ייחשב כמזהה
router.get('/:id', getSummary);
router.post('/', createSummary);
// בדיקת הבעלות (רק הכותב / מנהל) נעשית בתוך ה-controller, כי צריך לטעון קודם את הסיכום
router.put('/:id', updateSummary);
router.delete('/:id', deleteSummary);

// נתיבים מקוננים: /api/summaries/:id/reviews
router.use('/:id/reviews', reviewRoutes);

export default router;
