import { Router } from 'express';
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
} from '../controllers/courseController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth); // כל הנתיבים כאן דורשים התחברות

router.get('/', listCourses);
router.get('/:id', getCourse);
// הוספה, עריכה ומחיקה של קורסים: מנהל בלבד
router.post('/', requireAdmin, createCourse);
router.put('/:id', requireAdmin, updateCourse);
router.delete('/:id', requireAdmin, deleteCourse);

export default router;
