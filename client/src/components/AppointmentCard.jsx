import { Link } from 'react-router';
import { formatDate, formatTime, APPOINTMENT_STATUS } from '../utils/format.js';

// כרטיס תור לשימוש חוזר: ברשימת "התורים שלי" וברשימת התורים של המטפלת.
// showParent: המטפלת רואה גם את שם ההורה והטלפון.
export default function AppointmentCard({ appointment, showParent = false }) {
  const { _id, startAt, status, parent } = appointment;
  return (
    <article className={`card appointment-card ${status === 'cancelled' ? 'appointment-card--cancelled' : ''}`}>
      <div className="appointment-card__time">
        <strong>{formatTime(startAt)}</strong>
        <span>{formatDate(startAt)}</span>
      </div>
      {showParent && parent && (
        <div className="appointment-card__parent">
          <span>{parent.fullName}</span>
          <a href={`tel:${parent.phone}`} dir="ltr">{parent.phone}</a>
        </div>
      )}
      <span className={`badge badge--${status}`}>{APPOINTMENT_STATUS[status]}</span>
      <Link to={`/appointments/${_id}`} className="btn btn--ghost btn--sm">
        פרטים
      </Link>
    </article>
  );
}
