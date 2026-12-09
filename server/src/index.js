// נקודת הכניסה של השרת: טוען משתני סביבה, מתחבר ל-MongoDB ורק אז מאזין לבקשות.
import 'dotenv/config';
process.env.TZ ||= 'Asia/Jerusalem'; // שעות העבודה של הקליניקה מחושבות לפי שעון ישראל
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not defined (copy .env.example to .env)');
  await connectDB(process.env.MONGO_URI);
  app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
