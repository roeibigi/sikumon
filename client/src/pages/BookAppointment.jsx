import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { appointmentsApi } from '../api/appointments.js';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate, formatTime, todayString } from '../utils/format.js';

// קביעת תור: בוחרים תאריך, השרת מחזיר את השעות הפנויות, בוחרים שעה ומאשרים
export default function BookAppointment() {
  const navigate = useNavigate();

  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(''); // השעה שנבחרה (ISO string)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // בכל פעם שהתאריך משתנה, טוענים מהשרת את השעות הפנויות באותו יום
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setSelected('');
    appointmentsApi
      .freeSlots(date)
      .then((data) => !cancelled && setSlots(data.slots))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [date, reloadKey]);

  async function handleBook() {
    setSubmitError('');
    setSubmitting(true);
    try {
      const { appointment } = await appointmentsApi.create(selected);
      navigate('/appointments', {
        state: {
          message: `התור נקבע ל${formatDate(appointment.startAt)} בשעה ${formatTime(appointment.startAt)}`,
        },
      });
    } catch (err) {
      if (err.status === 409) {
        // מישהו אחר הספיק לקבוע את השעה הזו. טוענים מחדש את השעות הפנויות.
        setSubmitError('השעה הזו נתפסה הרגע. בחרו שעה אחרת.');
        setReloadKey((k) => k + 1);
      } else {
        setSubmitError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container narrow">
      <h1>קביעת תור</h1>
      <p className="muted">הקליניקה פתוחה בימים ראשון עד חמישי, 08:00–14:00. כל טיפול נמשך 45 דקות.</p>

      <div className="field date-field">
        <label htmlFor="date">תאריך</label>
        <input
          id="date"
          type="date"
          min={todayString()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      {!date && <p className="muted">בחרו תאריך כדי לראות את השעות הפנויות.</p>}
      {loading && <Loader text="מחפש שעות פנויות..." />}
      {!loading && error && (
        <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {date && !loading && !error && slots.length === 0 && (
        <EmptyState
          title="אין שעות פנויות ביום הזה"
          text="אולי זה יום שישי או שבת, או שכל השעות כבר נתפסו. נסו תאריך אחר."
        />
      )}

      {date && !loading && !error && slots.length > 0 && (
        <>
          <h2 className="section-title">שעות פנויות ב{formatDate(date)}</h2>
          <div className="slots" role="radiogroup" aria-label="שעות פנויות">
            {slots.map((slot) => (
              <button
                key={slot}
                type="button"
                role="radio"
                aria-checked={selected === slot}
                className={`slot ${selected === slot ? 'slot--selected' : ''}`}
                onClick={() => setSelected(slot)}
              >
                {formatTime(slot)}
              </button>
            ))}
          </div>

          {submitError && (
            <div className="alert alert--error" role="alert">
              {submitError}
            </div>
          )}

          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={!selected || submitting}
            onClick={handleBook}
          >
            {submitting ? 'קובע תור...' : selected ? `קביעת תור לשעה ${formatTime(selected)}` : 'בחרו שעה'}
          </button>
        </>
      )}
    </main>
  );
}
