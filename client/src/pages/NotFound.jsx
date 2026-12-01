import { Link } from 'react-router';

export default function NotFound() {
  return (
    <main className="container center">
      <h1>404</h1>
      <p className="muted">העמוד שחיפשת לא קיים.</p>
      <Link to="/" className="btn btn--primary">
        חזרה לדף הבית
      </Link>
    </main>
  );
}
