import { useEffect, useState } from 'react';
import { appointmentsApi } from '../api/appointments.js';
import Loader from './Loader.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import EmptyState from './EmptyState.jsx';
import { formatDate, formatTime, todayString } from '../utils/format.js';

// בחירת שעה פנויה, לשימוש חוזר: בקביעת תור חדש ובהזזת תור קיים.
// בוחרים תאריך → השרת מחזיר את השעות הפנויות → לוחצים על שעה.
// selected / onSelect: השעה שנבחרה נשמרת אצל הקומפוננטה שמשתמשת בנו.
// reloadKey: כשהוא משתנה טוענים שוב את השעות (למשל אחרי 409, כשמישהו תפס את השעה).
export default function SlotPicker({ selected, onSelect, reloadKey = 0 }) {
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0); // כפתור "נסו שוב"

  // בכל פעם שהתאריך משתנה, טוענים מהשרת את השעות הפנויות באותו יום
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    onSelect(''); // שעה מתאריך אחר כבר לא רלוונטית
    appointmentsApi
      .freeSlots(date)
      .then((data) => !cancelled && setSlots(data.slots))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // טוענים מחדש רק כשהתאריך משתנה, או כשמבקשים טעינה מחדש (reloadKey / retryKey)
  }, [date, reloadKey, retryKey]);

  return (
    <div className="slot-picker">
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
        <ErrorMessage message={error} onRetry={() => setRetryKey((k) => k + 1)} />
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
                onClick={() => onSelect(slot)}
              >
                {formatTime(slot)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
