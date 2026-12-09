import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import { validateRegister, serverFieldErrors } from '../utils/validators.js';

const EMPTY_FORM = { fullName: '', email: '', password: '', confirmPassword: '' };

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/appointments" replace />;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const validationErrors = validateRegister(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSubmitting(true);
    try {
      // confirmPassword לא נשלח לשרת: זו בדיקה של הלקוח בלבד
      await register(form.fullName.trim(), form.email.trim(), form.password);
      navigate('/appointments', { replace: true });
    } catch (err) {
      if (err.status === 409) setErrors({ email: 'האימייל הזה כבר רשום במערכת' });
      else if (err.status === 403)
        // אין פנייה מאושרת עם האימייל הזה (הלוגיקה העסקית בשרת)
        setServerError('לא נמצאה פנייה מאושרת עם האימייל הזה. השאירו פרטים, ואחרי שאיילת תחזור אליכם תוכלו להירשם.');
      else if (err.errors) setErrors(serverFieldErrors(err.errors)); // שגיאות ולידציה מהשרת לפי שדה
      else setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>הרשמה</h1>
        <p className="muted">
          ההרשמה פתוחה להורים שהשאירו פרטים והפנייה שלהם אושרה. הירשמו עם אותו אימייל שמסרתם.
        </p>

        {serverError && (
          <div className="alert alert--error" role="alert">
            {serverError}
          </div>
        )}

        <FormField
          label="שם מלא"
          name="fullName"
          autoComplete="name"
          value={form.fullName}
          onChange={handleChange}
          error={errors.fullName}
        />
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
          label="סיסמה (לפחות 6 תווים)"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <FormField
          label="אימות סיסמה"
          name="confirmPassword"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'נרשם...' : 'הרשמה'}
        </button>

        <p className="auth-card__footer">
          כבר יש לך חשבון? <Link to="/login">להתחברות</Link>
          <br />
          עוד לא פניתם? <Link to="/contact">השאירו פרטים</Link>
        </p>
      </form>
    </main>
  );
}
