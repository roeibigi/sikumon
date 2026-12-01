import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from './Loader.jsx';

// עוטף מסכים שדורשים התחברות.
// אורח מועבר למסך ההתחברות (כמו באפיון), ואחרי ההתחברות חוזר לעמוד שביקש.
// adminOnly: מסכים של מנהל בלבד (ניהול קורסים).
export default function ProtectedRoute({ adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <Loader text="בודק התחברות..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;

  return <Outlet />; // מציג את המסך המבוקש
}
