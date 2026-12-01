import { Router } from 'express';
import {
  listReviews,
  createReview,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';

// mergeParams: true מאפשר לגשת ל-req.params.id של הסיכום מהנתיב האב
// (/api/summaries/:id/reviews). requireAuth כבר רץ בנתיב האב.
const router = Router({ mergeParams: true });

router.get('/', listReviews);
router.post('/', createReview);
router.put('/:reviewId', updateReview);
router.delete('/:reviewId', deleteReview);

export default router;
