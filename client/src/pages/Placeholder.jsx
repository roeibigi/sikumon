import { useAuth } from '../context/AuthContext.jsx';

// מסך זמני: את המסכים האמיתיים (רשימת סיכומים, פרופיל וכו') נבנה בשלב 6
export default function Placeholder({ title }) {
  const { user } = useAuth();
  return (
    <main className="container">
      <h1>{title}</h1>
      <p className="muted">שלום {user?.fullName}, המסך הזה ייבנה בשלב 6.</p>
    </main>
  );
}
