import User from '../models/User.js';
import { COOKIE_NAME, verifyToken } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';

// requireAuth: מוודא שהמשתמש מחובר.
// 1. קורא את ה-JWT מהקוקי  2. מאמת את החתימה והתוקף  3. טוען את המשתמש מה-DB
// 4. שומר אותו ב-req.user כדי שה-controllers יידעו מי שלח את הבקשה.
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw httpError(401, 'Not authenticated');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }

  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, 'User no longer exists');

  req.user = user;
  next();
}

// requireAdmin: מוודא שהמשתמש הוא מנהל. תמיד בא אחרי requireAuth.
// 401 = לא מחובר (לא יודעים מי אתה), 403 = מחובר אבל אין לך הרשאה.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') throw httpError(403, 'Admin access required');
  next();
}
