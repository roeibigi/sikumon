import Appointment from '../models/Appointment.js';
import {
  parseDay,
  getDaySlots,
  isWorkingSlot,
  hoursUntil,
  CHANGE_LIMIT_HOURS,
} from '../utils/schedule.js';
import { isOwner } from '../utils/helpers.js';
import { httpError } from '../utils/httpError.js';

// בודק ששעה שנשלחה מהלקוח מתאימה לתור חדש. זורק שגיאה אם לא.
// excludeId: בהזזת תור, התור עצמו לא נחשב "תפוס".
async function validateSlot(value, excludeId = null) {
  const startAt = new Date(value);
  if (!value || Number.isNaN(startAt.getTime())) {
    throw httpError(400, 'Valid startAt is required');
  }
  if (startAt <= new Date()) throw httpError(400, 'Cannot book a time in the past');
  if (!isWorkingSlot(startAt)) throw httpError(400, 'Time is outside clinic working hours');

  const taken = await Appointment.exists({
    startAt,
    status: 'booked',
    _id: { $ne: excludeId },
  });
  if (taken) throw httpError(409, 'This time is already booked');

  return startAt;
}

// טוען תור ובודק שהמשתמש רשאי לגשת אליו: ההורה שקבע אותו או המטפלת
async function findAllowedAppointment(id, user) {
  const appointment = await Appointment.findById(id).populate('parent', 'fullName email phone');
  if (!appointment) throw httpError(404, 'Appointment not found');
  if (user.role !== 'admin' && !isOwner(appointment.parent, user)) {
    throw httpError(403, 'Not your appointment');
  }
  return appointment;
}

// הורה יכול לשנות תור רק אם הוא פעיל ונשארו יותר מ-24 שעות. המטפלת יכולה תמיד.
function assertCanChange(appointment, user) {
  if (appointment.status !== 'booked') throw httpError(400, 'Appointment is already cancelled');
  if (user.role !== 'admin' && hoursUntil(appointment.startAt) < CHANGE_LIMIT_HOURS) {
    throw httpError(400, `Appointments can be changed up to ${CHANGE_LIMIT_HOURS} hours in advance`);
  }
}

// GET /api/appointments/slots?date=2026-12-20 — השעות הפנויות ביום מסוים
// שעות העבודה של היום, פחות תורים שכבר נקבעו, פחות שעות שכבר עברו.
export async function getFreeSlots(req, res) {
  const day = parseDay(req.query.date);
  if (!day) throw httpError(400, 'date must be in format YYYY-MM-DD');

  const nextDay = new Date(day);
  nextDay.setDate(day.getDate() + 1);

  const booked = await Appointment.find({
    status: 'booked',
    startAt: { $gte: day, $lt: nextDay },
  }).select('startAt');
  const bookedTimes = new Set(booked.map((a) => a.startAt.getTime()));

  const now = Date.now();
  const slots = getDaySlots(day).filter(
    (slot) => slot.getTime() > now && !bookedTimes.has(slot.getTime())
  );
  res.json({ date: req.query.date, slots });
}

// GET /api/appointments — הורה מקבל את התורים שלו, המטפלת את כולם (אפשר לסנן לפי ?date=)
export async function listAppointments(req, res) {
  const filter = {};
  if (req.user.role !== 'admin') filter.parent = req.user._id;

  if (req.query.date) {
    const day = parseDay(req.query.date);
    if (!day) throw httpError(400, 'date must be in format YYYY-MM-DD');
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);
    filter.startAt = { $gte: day, $lt: nextDay };
  }

  const appointments = await Appointment.find(filter)
    .sort({ startAt: 1 })
    .populate('parent', 'fullName email phone');
  res.json({ appointments });
}

// GET /api/appointments/:id
export async function getAppointment(req, res) {
  const appointment = await findAllowedAppointment(req.params.id, req.user);
  res.json({ appointment });
}

// POST /api/appointments — קביעת תור חדש. התור תמיד שייך למשתמש המחובר.
export async function createAppointment(req, res) {
  const startAt = await validateSlot(req.body?.startAt);
  const appointment = await Appointment.create({ parent: req.user._id, startAt });
  res.status(201).json({ appointment });
}

// PUT /api/appointments/:id — הזזת תור לשעה אחרת
export async function moveAppointment(req, res) {
  const appointment = await findAllowedAppointment(req.params.id, req.user);
  assertCanChange(appointment, req.user);

  appointment.startAt = await validateSlot(req.body?.startAt, appointment._id);
  await appointment.save();
  res.json({ appointment });
}

// PATCH /api/appointments/:id/cancel — ביטול תור (התור נשאר בהיסטוריה עם סטטוס cancelled)
export async function cancelAppointment(req, res) {
  const appointment = await findAllowedAppointment(req.params.id, req.user);
  assertCanChange(appointment, req.user);

  appointment.status = 'cancelled';
  await appointment.save();
  res.json({ appointment });
}
