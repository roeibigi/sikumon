import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { appointmentsApi } from '../api/appointments.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import SlotPicker from '../components/SlotPicker.jsx';
import { formatDate, formatTime, APPOINTMENT_STATUS } from '../utils/format.js';

const CHANGE_LIMIT_HOURS = 24; // אותו חוק כמו בשרת (utils/schedule.js)

// פרטי תור: הצגה, הזזה לשעה אחרת וביטול.
// השרת בודק את כל החוקים בעצמו (בעלות, 24 שעות). כאן רק מסתירים כפתורים שלא יעבדו.
export default function AppointmentDetails() {
  const { id } = useParams(); // המזהה מהכתובת /appointments/:id
  const { isAdmin } = useAuth();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [moving, setMoving] = useState(false); // האם פתוח מצב "הזזת תור"
  const [newTime, setNewTime] = useState('');
  const [slotsKey, setSlotsKey] = useState(0);
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    appointmentsApi
      .get(id)
      .then((data) => !cancelled && setAppointment(data.appointment))
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 404 || err.status === 400) setError('התור לא נמצא.');
        else if (err.status === 403) setError('אין לך הרשאה לראות את התור הזה.');
        else setError(err.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const backPath = isAdmin ? '/admin/appointments' : '/appointments';

  if (loading) return <main className="container narrow"><Loader text="טוען תור..." /></main>;
  if (error) {
    return (
      <main className="container narrow">
        <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        <Link to={backPath} className="btn btn--ghost">חזרה לתורים</Link>
      </main>
    );
  }

  const hoursLeft = (new Date(appointment.startAt).getTime() - Date.now()) / (60 * 60 * 1000);
  const isUpcoming = appointment.status === 'booked' && hoursLeft > 0;
  const canChange = isUpcoming && (isAdmin || hoursLeft >= CHANGE_LIMIT_HOURS);

  async function handleCancel() {
    if (!window.confirm('לבטל את התור?')) return;
    setActionError('');
    setBusy(true);
    try {
      const data = await appointmentsApi.cancel(id);
      setAppointment(data.appointment);
      setMessage('התור בוטל.');
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleMove() {
    setActionError('');
    setBusy(true);
    try {
      const data = await appointmentsApi.move(id, newTime);
      setAppointment(data.appointment);
      setMoving(false);
      setNewTime('');
      setMessage(`התור הוזז ל${formatDate(data.appointment.startAt)} בשעה ${formatTime(data.appointment.startAt)}`);
    } catch (err) {
      if (err.status === 409) {
        setActionError('השעה הזו נתפסה הרגע. בחרו שעה אחרת.');
        setSlotsKey((k) => k + 1); // טוענים מחדש את השעות הפנויות
      } else {
        setActionError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const { startAt, status, parent } = appointment;

  return (
    <main className="container narrow">
      <Link to={backPath} className="back-link">→ חזרה לתורים</Link>

      <div className="page-header">
        <h1>פרטי תור</h1>
        <span className={`badge badge--${status}`}>{APPOINTMENT_STATUS[status]}</span>
      </div>

      {message && <div className="alert alert--success">{message}</div>}

      <section className="card details">
        <dl className="details__list">
          <dt>תאריך</dt>
          <dd>{formatDate(startAt)}</dd>
          <dt>שעה</dt>
          <dd>{formatTime(startAt)}</dd>
          <dt>משך</dt>
          <dd>45 דקות</dd>
          {/* המטפלת רואה גם את פרטי ההורה */}
          {isAdmin && parent && (
            <>
              <dt>הורה</dt>
              <dd>{parent.fullName}</dd>
              <dt>טלפון</dt>
              <dd><a href={`tel:${parent.phone}`} dir="ltr">{parent.phone}</a></dd>
              <dt>אימייל</dt>
              <dd><a href={`mailto:${parent.email}`} dir="ltr">{parent.email}</a></dd>
            </>
          )}
        </dl>
      </section>

      {actionError && (
        <div className="alert alert--error" role="alert">
          {actionError}
        </div>
      )}

      {/* תור פעיל, אבל פחות מ-24 שעות לפניו: ההורה כבר לא יכול לשנות */}
      {isUpcoming && !canChange && (
        <p className="muted">
          אפשר להזיז או לבטל תור עד {CHANGE_LIMIT_HOURS} שעות לפניו. לשינוי ברגע האחרון צרו קשר עם הקליניקה.
        </p>
      )}

      {canChange && !moving && (
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={() => setMoving(true)} disabled={busy}>
            הזזת תור
          </button>
          <button type="button" className="btn btn--danger" onClick={handleCancel} disabled={busy}>
            {busy ? 'מבטל...' : 'ביטול תור'}
          </button>
        </div>
      )}

      {canChange && moving && (
        <section className="card move-box">
          <h2 className="section-title">בחירת שעה חדשה</h2>
          <SlotPicker selected={newTime} onSelect={setNewTime} reloadKey={slotsKey} />
          <div className="actions">
            <button
              type="button"
              className="btn btn--primary"
              disabled={!newTime || busy}
              onClick={handleMove}
            >
              {busy ? 'מזיז...' : newTime ? `הזזה לשעה ${formatTime(newTime)}` : 'בחרו שעה'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setMoving(false);
                setNewTime('');
                setActionError('');
              }}
            >
              ביטול
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
