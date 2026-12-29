import { useEffect, useState } from 'react';
import { appointmentsApi } from '../api/appointments.js';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate, todayString, addDays } from '../utils/format.js';

// יומן התורים של המטפלת: כל התורים של יום אחד, עם מעבר בין ימים.
// השרת מחזיר למטפלת את התורים של כל ההורים (?date= מסנן ליום אחד).
export default function AdminAppointments() {
  const [date, setDate] = useState(todayString());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    appointmentsApi
      .list(date)
      .then((data) => !cancelled && setAppointments(data.appointments))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [date, reloadKey]);

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;

  return (
    <main className="container">
      <div className="page-header">
        <h1>יומן התורים</h1>
      </div>

      <div className="day-nav">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDate(addDays(date, -1))}>
          → יום קודם
        </button>
        <input
          type="date"
          aria-label="תאריך"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDate(addDays(date, 1))}>
          יום הבא ←
        </button>
        {date !== todayString() && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDate(todayString())}>
            היום
          </button>
        )}
      </div>

      <h2 className="section-title">
        {formatDate(date)}
        {!loading && !error && <span className="muted"> · {bookedCount} תורים</span>}
      </h2>

      {loading && <Loader text="טוען תורים..." />}
      {!loading && error && (
        <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {!loading && !error && appointments.length === 0 && (
        <EmptyState title="אין תורים ביום הזה" />
      )}

      {!loading && !error && appointments.length > 0 && (
        <div className="appointment-list">
          {appointments.map((a) => (
            <AppointmentCard key={a._id} appointment={a} showParent />
          ))}
        </div>
      )}
    </main>
  );
}
