import { useEffect, useState } from 'react';
import { inquiriesApi } from '../api/inquiries.js';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatDate, formatTime, INQUIRY_STATUS } from '../utils/format.js';

// לשוניות הסינון. '' = הכל
const FILTERS = [
  { value: 'new', label: 'חדשות' },
  { value: 'approved', label: 'אושרו' },
  { value: 'closed', label: 'נסגרו' },
  { value: '', label: 'הכל' },
];

// פניות מטופס "השאירו פרטים", למטפלת בלבד.
// המטפלת חוזרת להורה, ואז מאשרת (ההורה יכול להירשם) או סוגרת את הפנייה.
export default function AdminInquiries() {
  const [filter, setFilter] = useState('new');
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null); // הפנייה שמתעדכנת עכשיו

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    inquiriesApi
      .list(filter)
      .then((data) => !cancelled && setInquiries(data.inquiries))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [filter, reloadKey]);

  async function changeStatus(id, status) {
    setActionError('');
    setBusyId(id);
    try {
      const { inquiry } = await inquiriesApi.updateStatus(id, status);
      setInquiries((list) =>
        list
          .map((item) => (item._id === id ? { ...item, status: inquiry.status } : item))
          // בלשונית מסוננת, פנייה שהסטטוס שלה השתנה יוצאת מהרשימה
          .filter((item) => !filter || item.status === filter)
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <h1>פניות</h1>
      </div>

      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            className={`tab ${filter === f.value ? 'tab--active' : ''}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="alert alert--error" role="alert">
          {actionError}
        </div>
      )}

      {loading && <Loader text="טוען פניות..." />}
      {!loading && error && (
        <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {!loading && !error && inquiries.length === 0 && <EmptyState title="אין פניות להצגה" />}

      {!loading && !error && inquiries.length > 0 && (
        <div className="inquiry-list">
          {inquiries.map((inq) => (
            <article key={inq._id} className="card inquiry-card">
              <div className="inquiry-card__header">
                <h2>{inq.parentName}</h2>
                <span className={`badge badge--${inq.status}`}>{INQUIRY_STATUS[inq.status]}</span>
              </div>

              <p className="inquiry-card__meta">
                <a href={`tel:${inq.phone}`} dir="ltr">{inq.phone}</a>
                <a href={`mailto:${inq.email}`} dir="ltr">{inq.email}</a>
                <span className="muted">
                  {formatDate(inq.createdAt)}, {formatTime(inq.createdAt)}
                </span>
              </p>

              <p>
                <strong>ילד/ה:</strong> {inq.childName}, גיל {inq.childAge}
              </p>
              {inq.message && <p className="inquiry-card__message">{inq.message}</p>}

              {/* אם ההורה כבר נרשם עם האימייל של הפנייה */}
              {inq.user && <p className="muted">✓ נרשם/ה לאתר בשם {inq.user.fullName}</p>}

              <div className="actions">
                {inq.status !== 'approved' && (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={busyId === inq._id}
                    onClick={() => changeStatus(inq._id, 'approved')}
                  >
                    אישור
                  </button>
                )}
                {inq.status !== 'closed' && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busyId === inq._id}
                    onClick={() => changeStatus(inq._id, 'closed')}
                  >
                    סגירה
                  </button>
                )}
                {inq.status !== 'new' && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={busyId === inq._id}
                    onClick={() => changeStatus(inq._id, 'new')}
                  >
                    החזרה לחדשה
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
