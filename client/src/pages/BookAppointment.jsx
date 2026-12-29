import { useState } from 'react';
import { useNavigate } from 'react-router';
import { appointmentsApi } from '../api/appointments.js';
import SlotPicker from '../components/SlotPicker.jsx';
import { formatDate, formatTime } from '../utils/format.js';

// קביעת תור: בוחרים תאריך ושעה פנויה (SlotPicker), ומאשרים
export default function BookAppointment() {
  const navigate = useNavigate();

  const [selected, setSelected] = useState(''); // השעה שנבחרה (ISO string)
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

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

      <SlotPicker selected={selected} onSelect={setSelected} reloadKey={reloadKey} />

      {submitError && (
        <div className="alert alert--error" role="alert">
          {submitError}
        </div>
      )}

      {selected && (
        <button
          type="button"
          className="btn btn--primary btn--block"
          disabled={submitting}
          onClick={handleBook}
        >
          {submitting ? 'קובע תור...' : `קביעת תור לשעה ${formatTime(selected)}`}
        </button>
      )}
    </main>
  );
}
