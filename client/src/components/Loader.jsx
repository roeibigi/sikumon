// מצב טעינה לשימוש חוזר
export default function Loader({ text = 'טוען...' }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
