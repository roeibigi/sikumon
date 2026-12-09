import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Inquiry from '../models/Inquiry.js';
import { setAuthCookie, clearAuthCookie } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';

const PASSWORD_MIN_LENGTH = 6;
export const SALT_ROUNDS = 10;

// ולידציה של הסיסמה נעשית כאן ולא במודל,
// כי במודל נשמר רק ה-hash ולא הסיסמה עצמה.
export function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) return 'Password is required';
  if (password.length < PASSWORD_MIN_LENGTH)
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  if (password.length > 72) return 'Password must be at most 72 characters'; // מגבלה של bcrypt
  return null;
}

// POST /api/auth/register
// הלוגיקה העסקית: אפשר להירשם רק עם אימייל של פנייה שהמטפלת אישרה.
export async function register(req, res) {
  const { fullName, password } = req.body ?? {};
  const email = String(req.body?.email ?? '').trim().toLowerCase();

  const passwordError = validatePassword(password);
  if (passwordError) {
    return res
      .status(400)
      .json({ message: 'Validation failed', errors: { password: passwordError } });
  }

  // בדיקה מוקדמת בשביל הודעה ברורה. גם האינדקס הייחודי מגן (במקרה של שתי בקשות במקביל).
  if (email && (await User.exists({ email }))) {
    throw httpError(409, 'Email is already registered');
  }

  // מחפשים פנייה מאושרת עם האימייל הזה, שעוד לא נוצר ממנה משתמש
  const inquiry = await Inquiry.findOne({ email, status: 'approved', user: null });
  if (!inquiry) throw httpError(403, 'No approved inquiry for this email');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // שימו לב: לא מעבירים את req.body כמו שהוא. role לא נלקח מהבקשה,
  // אחרת כל אחד היה יכול לשלוח role: "admin" ולהירשם כמנהל.
  const user = await User.create({ fullName, email, phone: inquiry.phone, passwordHash });

  // מקשרים את הפנייה למשתמש החדש (הקשר inquiries.user → users)
  inquiry.user = user._id;
  await inquiry.save();

  setAuthCookie(res, user._id);
  res.status(201).json({ user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body ?? {};

  const errors = {};
  if (!email) errors.email = 'Email is required';
  if (!password) errors.password = 'Password is required';
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // passwordHash מוגדר select:false במודל, ולכן צריך לבקש אותו במפורש
  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
    '+passwordHash'
  );

  // אותה הודעה גם כשהאימייל לא קיים וגם כשהסיסמה שגויה,
  // כדי לא לחשוף לתוקף אילו אימיילים רשומים במערכת.
  const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
  if (!ok) throw httpError(401, 'Invalid email or password');

  setAuthCookie(res, user._id);
  res.json({ user }); // toJSON במודל מסיר את passwordHash
}

// POST /api/auth/logout
export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me — הלקוח קורא לזה בטעינת האפליקציה כדי לדעת אם יש משתמש מחובר
export function me(req, res) {
  res.json({ user: req.user });
}
