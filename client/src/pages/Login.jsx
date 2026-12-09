import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import { validateLogin } from '../utils/validators.js';

// לאן לשלוח משתמש אחרי התחברות: המטפלת ליומן, הורה לתורים שלו
const homePath = (user) => (user.role === 'admin' ? '/admin/appointments' : '/appointments');

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname; // העמוד שהאורח ניסה להגיע אליו (אם היה)

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({}); // שגיאה לכל שדה
  const [serverError, setServerError] = useState(''); // שגיאה כללית מהשרת
  const [submitting, setSubmitting] = useState(false);

  // משתמש שכבר מחובר לא צריך לראות את מסך ההתחברות
  if (user) return <Navigate to={from || homePath(user)} replace />;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' })); // מנקה את השגיאה של השדה בזמן הקלדה
  }

  async function handleSubmit(e) {
    e.preventDefault(); // מונע רענון של הדף (התנהגות ברירת מחדל של טופס)
    setServerError('');

    const validationErrors = validateLogin(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return; // לא שולחים לשרת טופס לא תקין

    setSubmitting(true);
    try {
      const loggedIn = await login(form.email.trim(), form.password);
      navigate(from || homePath(loggedIn), { replace: true });
    } catch (err) {
      if (err.status === 401) setServerError('אימייל או סיסמה שגויים');
      else if (err.errors) setErrors(err.errors);
      else setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>התחברות</h1>
        <p className="muted">כניסה להורים רשומים ולמטפלת</p>

        {serverError && (
          <div className="alert alert--error" role="alert">
            {serverError}
          </div>
        )}

        <FormField
          label="אימייל"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="סיסמה"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'מתחבר...' : 'התחברות'}
        </button>

        <p className="auth-card__footer">
          עוד אין לך חשבון? <Link to="/register">להרשמה</Link> (אחרי שהפנייה שלך אושרה)
        </p>
      </form>
    </main>
  );
}
