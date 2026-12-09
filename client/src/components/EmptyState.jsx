// מצב "אין נתונים" לשימוש חוזר: כותרת, הסבר קצר ופעולה (אופציונלית)
export default function EmptyState({ title, text, children }) {
  return (
    <div className="empty-state card">
      <h2>{title}</h2>
      {text && <p className="muted">{text}</p>}
      {children}
    </div>
  );
}
