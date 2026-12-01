import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// הגדרות הקוקי. חשוב שיהיו זהות ביצירה ובמחיקה, אחרת הדפדפן לא ימחק אותו.
function cookieOptions() {
  return {
    httpOnly: true, // JavaScript בדפדפן לא יכול לקרוא את הקוקי → הגנה מגניבת טוקן ב-XSS
    secure: process.env.NODE_ENV === 'production', // בפרודקשן נשלח רק ב-HTTPS
    sameSite: 'lax', // הקוקי לא נשלח בבקשות POST מאתרים אחרים → הגנה בסיסית מ-CSRF
    path: '/',
  };
}

// הטוקן מכיל רק את מזהה המשתמש. התפקיד נטען מה-DB בכל בקשה (ראו requireAuth),
// כך ששינוי תפקיד או מחיקת משתמש נכנסים לתוקף מיד.
export function signToken(userId) {
  return jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET); // זורק שגיאה אם הטוקן מזויף או פג תוקף
}

export function setAuthCookie(res, userId) {
  res.cookie(COOKIE_NAME, signToken(userId), { ...cookieOptions(), maxAge: SEVEN_DAYS_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}
