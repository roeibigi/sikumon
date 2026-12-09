import { useAuth } from '../context/AuthContext.jsx';

// מסך זמני למסכים שעוד לא נבנו (פרטי תור, פניות, כל התורים)
export default function Placeholder({ title }) {
  const { user } = useAuth();
  return (
    <main className="container">
      <h1>{title}</h1>
      <p className="muted">שלום {user?.fullName}, המסך הזה ייבנה בשלב הבא.</p>
    </main>
  );
}
