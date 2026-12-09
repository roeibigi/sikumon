// בדיקת API מקצה לקצה מול MongoDB אמיתי.
// מריץ את השרת על פורט זמני, מול מסד נתונים נפרד (ayelet_smoke) שנמחק בסוף,
// כך שהנתונים האמיתיים שלכם לא נפגעים.
// שימוש: npm run smoke --prefix server
import 'dotenv/config';
process.env.TZ ||= 'Asia/Jerusalem';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import User from '../models/User.js';
import Inquiry from '../models/Inquiry.js';
import Appointment from '../models/Appointment.js';
import { WORK_DAYS } from '../utils/schedule.js';

process.env.JWT_SECRET ||= 'smoke-test-secret';
const PORT = 5099;
const BASE = `http://localhost:${PORT}/api`;

let passed = 0;
let failed = 0;
function check(label, condition, details) {
  if (condition) {
    passed++;
    console.log(`  ✔ ${label}`);
  } else {
    failed++;
    console.log(`  ✘ ${label}`, details === undefined ? '' : JSON.stringify(details));
  }
}

// לקוח HTTP קטן ששומר קוקי, כמו דפדפן
function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}

// יום עבודה (ראשון–חמישי) לפחות 3 ימים קדימה, בפורמט YYYY-MM-DD
function futureWorkDay(minDaysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + minDaysAhead);
  while (!WORK_DAYS.includes(d.getDay())) d.setDate(d.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const INQUIRY = {
  parentName: 'Dana Levi',
  phone: '052-123 4567',
  email: 'Dana@Test.com',
  childName: 'Noa',
  childAge: 3,
  message: 'Late walking',
};

async function run() {
  const guest = client();
  const dana = client();
  const yossi = client();
  const admin = client();

  console.log('\nInquiries (leave details)');
  let r = await guest('POST', '/inquiries', { parentName: 'x', phone: '123', email: 'bad' });
  check('invalid inquiry → 400 with field errors',
    r.status === 400 && r.body.errors?.phone && r.body.errors?.email && r.body.errors?.childName, r);
  r = await guest('POST', '/inquiries', { ...INQUIRY, status: 'approved' });
  check('guest leaves details (201)', r.status === 201, r);
  const saved = await Inquiry.findOne({ email: 'dana@test.com' });
  check('status from body ignored, phone cleaned', saved?.status === 'new' && saved.phone === '0521234567', saved);
  await guest('POST', '/inquiries', { ...INQUIRY, parentName: 'Yossi Cohen', email: 'yossi@test.com' });

  r = await guest('GET', '/inquiries');
  check('guest cannot list inquiries (401)', r.status === 401, r);

  console.log('\nRegistration only after approval');
  r = await dana('POST', '/auth/register', { fullName: 'Dana Levi', email: 'dana@test.com', password: 'secret1' });
  check('register before approval → 403', r.status === 403, r);
  r = await dana('POST', '/auth/register', { fullName: 'Stranger', email: 'nobody@test.com', password: 'secret1' });
  check('register without inquiry → 403', r.status === 403, r);

  await User.create({
    fullName: 'Ayelet', email: 'admin@test.com', role: 'admin',
    passwordHash: await bcrypt.hash('secret1', 10),
  });
  r = await admin('POST', '/auth/login', { email: 'admin@test.com', password: 'secret1' });
  check('admin logs in', r.status === 200 && r.body.user.role === 'admin', r);

  r = await admin('GET', '/inquiries?status=new');
  check('admin lists new inquiries', r.status === 200 && r.body.inquiries.length === 2, r);
  r = await admin('PUT', `/inquiries/${saved._id}`, { status: 'wrong' });
  check('invalid status → 400', r.status === 400, r);
  r = await admin('PUT', `/inquiries/${saved._id}`, { status: 'approved' });
  check('admin approves inquiry', r.status === 200 && r.body.inquiry.status === 'approved', r);
  const yossiInquiry = await Inquiry.findOne({ email: 'yossi@test.com' });
  await admin('PUT', `/inquiries/${yossiInquiry._id}`, { status: 'approved' });

  r = await dana('POST', '/auth/register', { fullName: 'Dana Levi', email: 'DANA@test.com', password: 'secret1', role: 'admin' });
  check('register after approval (201), role is parent', r.status === 201 && r.body.user.role === 'parent', r);
  check('phone copied from inquiry', r.body.user?.phone === '0521234567', r.body.user);
  const linked = await Inquiry.findById(saved._id);
  check('inquiry linked to the new user', linked.user?.toString() === r.body.user?._id, linked);
  r = await client()('POST', '/auth/register', { fullName: 'Dana 2', email: 'dana@test.com', password: 'secret1' });
  check('register twice → 409', r.status === 409, r);
  r = await yossi('POST', '/auth/register', { fullName: 'Yossi Cohen', email: 'yossi@test.com', password: 'secret1' });
  check('second parent registers', r.status === 201, r);

  r = await dana('GET', '/inquiries');
  check('parent cannot list inquiries (403)', r.status === 403, r);

  console.log('\nFree slots');
  const day = futureWorkDay(3);
  r = await guest('GET', `/appointments/slots?date=${day}`);
  check('guest cannot see slots (401)', r.status === 401, r);
  r = await dana('GET', '/appointments/slots?date=2026-02-31');
  check('invalid date → 400', r.status === 400, r);
  r = await dana('GET', `/appointments/slots?date=${day}`);
  check('8 slots on a free work day (08:00–14:00, 45 min)', r.status === 200 && r.body.slots.length === 8, r);
  const [slot1, slot2, slot3] = r.body.slots;

  console.log('\nBooking');
  r = await dana('POST', '/appointments', { startAt: slot1, parent: 'someone-else' });
  check('dana books (201), parent is dana', r.status === 201 && r.body.appointment.status === 'booked', r);
  const apptId = r.body.appointment?._id;
  r = await yossi('POST', '/appointments', { startAt: slot1 });
  check('same time again → 409', r.status === 409, r);
  r = await dana('GET', `/appointments/slots?date=${day}`);
  check('booked slot no longer free', r.body.slots.length === 7 && !r.body.slots.includes(slot1), r.body.slots);

  const offHour = new Date(slot1);
  offHour.setMinutes(offHour.getMinutes() + 10);
  r = await dana('POST', '/appointments', { startAt: offHour.toISOString() });
  check('time outside the slots → 400', r.status === 400, r);
  r = await dana('POST', '/appointments', { startAt: '2020-01-05T08:00:00.000Z' });
  check('time in the past → 400', r.status === 400, r);
  r = await dana('POST', '/appointments', {});
  check('missing startAt → 400', r.status === 400, r);

  console.log('\nOwnership');
  r = await dana('GET', '/appointments');
  check('dana sees her appointments', r.status === 200 && r.body.appointments.length === 1, r);
  r = await yossi('GET', '/appointments');
  check('yossi sees none', r.body.appointments?.length === 0, r);
  r = await yossi('GET', `/appointments/${apptId}`);
  check('yossi cannot open dana\'s appointment (403)', r.status === 403, r);
  r = await yossi('PATCH', `/appointments/${apptId}/cancel`);
  check('yossi cannot cancel it (403)', r.status === 403, r);
  r = await admin('GET', `/appointments?date=${day}`);
  check('admin sees all appointments of the day, with parent name',
    r.body.appointments?.length === 1 && r.body.appointments[0].parent.fullName === 'Dana Levi', r);
  r = await dana('GET', '/appointments/not-an-id');
  check('invalid id → 400', r.status === 400, r);

  console.log('\nMove and cancel');
  await yossi('POST', '/appointments', { startAt: slot3 });
  r = await dana('PUT', `/appointments/${apptId}`, { startAt: slot3 });
  check('move to a taken time → 409', r.status === 409, r);
  r = await dana('PUT', `/appointments/${apptId}`, { startAt: slot2 });
  check('move to a free time', r.status === 200 && r.body.appointment.startAt === slot2, r);
  r = await dana('GET', `/appointments/slots?date=${day}`);
  check('old time is free again', r.body.slots.includes(slot1) && !r.body.slots.includes(slot2), r.body.slots);
  r = await dana('PATCH', `/appointments/${apptId}/cancel`);
  check('dana cancels', r.status === 200 && r.body.appointment.status === 'cancelled', r);
  r = await dana('PATCH', `/appointments/${apptId}/cancel`);
  check('cancel twice → 400', r.status === 400, r);
  r = await yossi('POST', '/appointments', { startAt: slot2 });
  check('cancelled time can be booked again', r.status === 201, r);

  console.log('\n24 hours rule');
  const soon = await Appointment.create({
    parent: (await User.findOne({ email: 'dana@test.com' }))._id,
    startAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // בעוד שעתיים
  });
  r = await dana('PATCH', `/appointments/${soon._id}/cancel`);
  check('parent cannot cancel less than 24h before → 400', r.status === 400, r);
  r = await dana('PUT', `/appointments/${soon._id}`, { startAt: slot1 });
  check('parent cannot move less than 24h before → 400', r.status === 400, r);
  r = await admin('PATCH', `/appointments/${soon._id}/cancel`);
  check('admin can always cancel', r.status === 200, r);

  console.log('\nLogout');
  await dana('POST', '/auth/logout');
  r = await dana('GET', '/appointments');
  check('after logout → 401', r.status === 401, r);
}

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('MONGO_URI is not defined in server/.env');
  process.exit(1);
}

await mongoose.connect(uri, { dbName: 'ayelet_smoke' });
await mongoose.connection.dropDatabase();
await Promise.all([User, Inquiry, Appointment].map((m) => m.createIndexes())); // בונה מחדש את האינדקסים אחרי המחיקה
const server = app.listen(PORT);

try {
  await run();
} catch (err) {
  failed++;
  console.error('\nTest crashed:', err);
} finally {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
