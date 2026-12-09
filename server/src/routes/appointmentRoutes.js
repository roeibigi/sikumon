import { Router } from 'express';
import {
  getFreeSlots,
  listAppointments,
  getAppointment,
  createAppointment,
  moveAppointment,
  cancelAppointment,
} from '../controllers/appointmentController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth); // כל נתיבי התורים דורשים התחברות

router.get('/slots', getFreeSlots); // חייב לבוא לפני '/:id', אחרת "slots" ייחשב כמזהה
router.get('/', listAppointments);
router.post('/', createAppointment);
router.get('/:id', getAppointment);
router.put('/:id', moveAppointment);
router.patch('/:id/cancel', cancelAppointment);

export default router;
