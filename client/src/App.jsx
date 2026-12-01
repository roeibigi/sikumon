import { Routes, Route } from 'react-router';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Placeholder from './pages/Placeholder.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* מסכים פתוחים לכולם */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* מסכים למשתמש מחובר בלבד. אורח מועבר ל-/login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Placeholder title="סיכומים" />} />
          <Route path="/summaries/new" element={<Placeholder title="סיכום חדש" />} />
          <Route path="/profile" element={<Placeholder title="הפרופיל שלי" />} />
        </Route>

        {/* מסכים למנהל בלבד */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin/courses" element={<Placeholder title="ניהול קורסים" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
