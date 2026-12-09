import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { appointmentsApi } from '../api/appointments.js';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

// "התורים שלי": רשימת התורים של ההורה המחובר, מחולקת לתורים קרובים ולהיסטוריה
export default function MyAppointments() {
  const location = useLocation();
  const successMessage = location.state?.message; // למשל אחרי קביעת תור

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // שינוי שלו טוען מחדש (כפתור "נסו שוב")

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    appointmentsApi
      .list()
      .then((data) => !cancelled && setAppointments(data.appointments))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const now = Date.now();
  const upcoming = appointments.filter(
    (a) => a.status === 'booked' && new Date(a.startAt).getTime() > now
  );
  const history = appointments
    .filter((a) => !upcoming.includes(a))
    .reverse(); // האחרונים למעלה

  return (
    <main className="container">
      <div className="page-header">
        <h1>התורים שלי</h1>
        <Link to="/appointments/new" className="btn btn--primary">
          קביעת תור
        </Link>
      </div>

      {successMessage && <div className="alert alert--success">{successMessage}</div>}

      {loading && <Loader text="טוען תורים..." />}
      {!loading && error && (
        <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {!loading && !error && (
        <>
          <h2 className="section-title">תורים קרובים</h2>
          {upcoming.length === 0 ? (
            <EmptyState title="אין תורים קרובים" text="אפשר לקבוע תור בשעה פנויה.">
              <Link to="/appointments/new" className="btn btn--primary">
                לקביעת תור
              </Link>
            </EmptyState>
          ) : (
            <div className="appointment-list">
              {upcoming.map((a) => (
                <AppointmentCard key={a._id} appointment={a} />
              ))}
            </div>
          )}

          {history.length > 0 && (
            <>
              <h2 className="section-title">תורים קודמים ותורים שבוטלו</h2>
              <div className="appointment-list">
                {history.map((a) => (
                  <AppointmentCard key={a._id} appointment={a} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
