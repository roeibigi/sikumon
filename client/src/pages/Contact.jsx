import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import { inquiriesApi } from '../api/inquiries.js';
import { validateInquiry, serverFieldErrors } from '../utils/validators.js';

const EMPTY_FORM = {
  parentName: '',
  phone: '',
  email: '',
  childName: '',
  childAge: '',
  message: '',
};

// טופס "השאירו פרטים": הדרך היחידה של הורה חדש לפנות לקליניקה. לאורחים בלבד.
export default function Contact() {
  const { user, isAdmin } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  // מי שכבר מחובר לא צריך להשאיר פרטים: שולחים אותו לאזור שלו (כמו במסך ההתחברות)
  if (user) return <Navigate to={isAdmin ? '/admin/appointments' : '/appointments'} replace />;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const validationErrors = validateInquiry(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSubmitting(true);
    try {
      await inquiriesApi.create({
        ...form,
        parentName: form.parentName.trim(),
        email: form.email.trim(),
        childName: form.childName.trim(),
        childAge: Number(form.childAge),
        message: form.message.trim(),
      });
      setSent(true);
    } catch (err) {
      if (err.errors) setErrors(serverFieldErrors(err.errors));
      else setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // אחרי שליחה מוצלחת מציגים הודעת תודה במקום הטופס
  if (sent) {
    return (
      <main className="auth-page">
        <div className="card auth-card center">
          <h1>תודה, הפרטים התקבלו!</h1>
          <p className="muted">איילת תחזור אליכם בהקדם. אחרי השיחה תוכלו להירשם לאתר ולקבוע תורים.</p>
          <Link to="/" className="btn btn--primary">
            חזרה לדף הבית
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <form className="card auth-card auth-card--wide" onSubmit={handleSubmit} noValidate>
        <h1>השאירו פרטים</h1>
        <p className="muted">ספרו לנו בקצרה על הילד/ה, ואיילת תחזור אליכם לשיחת היכרות.</p>

        {serverError && (
          <div className="alert alert--error" role="alert">
            {serverError}
          </div>
        )}

        <div className="form-grid">
          <FormField
            label="שם ההורה"
            name="parentName"
            autoComplete="name"
            value={form.parentName}
            onChange={handleChange}
            error={errors.parentName}
          />
          <FormField
            label="טלפון"
            name="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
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
            label="שם הילד/ה"
            name="childName"
            value={form.childName}
            onChange={handleChange}
            error={errors.childName}
          />
          <FormField
            label="גיל הילד/ה (בשנים)"
            name="childAge"
            type="number"
            min="0"
            max="18"
            value={form.childAge}
            onChange={handleChange}
            error={errors.childAge}
          />
        </div>
        <FormField
          label="סיבת הפנייה (לא חובה)"
          name="message"
          as="textarea"
          rows="4"
          value={form.message}
          onChange={handleChange}
          error={errors.message}
        />

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'שולח...' : 'שליחה'}
        </button>
      </form>
    </main>
  );
}
