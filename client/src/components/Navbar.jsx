import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

// Navbar קבוע שמשתנה לפי התפקיד: אורח, הורה או מטפלת
export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // סוגר את התפריט במובייל בכל מעבר עמוד
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    // קודם יוצאים לדף הבית, ורק אז מתנתקים.
    // אחרת, אם אנחנו במסך מוגן, ProtectedRoute יראה שאין משתמש ויעביר ל-/login
    navigate('/');
    await logout();
  }

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo">
          <span className="navbar__logo-mark" aria-hidden="true">א</span>
          איילת ביגי
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-label={menuOpen ? 'סגירת תפריט' : 'פתיחת תפריט'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`navbar__menu ${menuOpen ? 'navbar__menu--open' : ''}`}>
          {user ? (
            <>
              <div className="navbar__links">
                {isAdmin ? (
                  <>
                    <NavLink to="/admin/appointments">כל התורים</NavLink>
                    <NavLink to="/admin/inquiries">פניות</NavLink>
                  </>
                ) : (
                  <>
                    <NavLink to="/appointments" end>התורים שלי</NavLink>
                    <NavLink to="/appointments/new">קביעת תור</NavLink>
                  </>
                )}
              </div>
              <div className="navbar__user">
                <span className="navbar__name">{user.fullName}</span>
                {isAdmin && <span className="badge badge--admin">מטפלת</span>}
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                  התנתקות
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="navbar__links">
                <NavLink to="/" end>דף הבית</NavLink>
                <NavLink to="/contact">השארת פרטים</NavLink>
              </div>
              <div className="navbar__user">
                <NavLink to="/login">התחברות</NavLink>
                <Link to="/register" className="btn btn--primary btn--sm">
                  הרשמה
                </Link>
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
