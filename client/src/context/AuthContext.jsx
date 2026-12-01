import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.js';

// AuthContext מחזיק את המשתמש המחובר ואת התפקיד שלו, ומאפשר לכל קומפוננטה
// לגשת אליו עם useAuth() בלי להעביר props דרך כל העץ.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true עד שנדע אם יש משתמש מחובר

  // בטעינת האפליקציה: שואלים את השרת מי מחובר.
  // ה-JWT נמצא בקוקי httpOnly, ולכן JavaScript לא יכול לקרוא אותו בעצמו, רק השרת.
  useEffect(() => {
    let cancelled = false;
    authApi
      .me()
      .then((data) => !cancelled && setUser(data.user))
      .catch(() => !cancelled && setUser(null)) // 401 = אין משתמש מחובר, זה תקין
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true; // אם הקומפוננטה הוסרה לפני שהתשובה הגיעה, לא מעדכנים state
    };
  }, []);

  async function login(email, password) {
    const data = await authApi.login(email, password);
    setUser(data.user);
    return data.user;
  }

  async function register(fullName, email, password) {
    const data = await authApi.register(fullName, email, password);
    setUser(data.user); // אחרי הרשמה המשתמש כבר מחובר (השרת שם קוקי)
    return data.user;
  }

  async function logout() {
    try {
      await authApi.logout();
    } finally {
      setUser(null); // גם אם הבקשה נכשלה, בצד הלקוח מתנתקים
    }
  }

  const value = {
    user,
    loading,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// hook קטן לשימוש נוח: const { user, isAdmin, logout } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
