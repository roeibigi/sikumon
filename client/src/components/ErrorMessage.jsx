// מצב שגיאה לשימוש חוזר, עם כפתור "נסו שוב" אם מעבירים onRetry
export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="alert alert--error error-message" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onRetry}>
          נסו שוב
        </button>
      )}
    </div>
  );
}
