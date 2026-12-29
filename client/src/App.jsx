import { Routes, Route } from 'react-router';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Contact from './pages/Contact.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import MyAppointments from './pages/MyAppointments.jsx';
import BookAppointment from './pages/BookAppointment.jsx';
import AppointmentDetails from './pages/AppointmentDetails.jsx';
import AdminAppointments from './pages/AdminAppointments.jsx';
import AdminInquiries from './pages/AdminInquiries.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* מסכים פתוחים לכולם */}
        <Route path="/" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* מסכים למשתמש מחובר בלבד. אורח מועבר ל-/login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/appointments" element={<MyAppointments />} />
          <Route path="/appointments/new" element={<BookAppointment />} />
          <Route path="/appointments/:id" element={<AppointmentDetails />} />
        </Route>

        {/* מסכים למטפלת בלבד */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin/inquiries" element={<AdminInquiries />} />
          <Route path="/admin/appointments" element={<AdminAppointments />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
