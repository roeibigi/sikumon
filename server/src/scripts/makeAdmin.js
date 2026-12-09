// יצירת חשבון המטפלת (admin). הרשמה דרך האתר תמיד יוצרת הורה,
// ורק עם פנייה מאושרת, ולכן את חשבון המטפלת יוצרים בסקריפט הזה.
// שימוש:   npm run make-admin -- <email> <password> "<full name>"
// אם המשתמש כבר קיים, הוא פשוט הופך למנהל (אין צורך בסיסמה ושם).
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import { validatePassword, SALT_ROUNDS } from '../controllers/authController.js';

const [rawEmail, password, fullName = 'איילת ביגי'] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- <email> <password> "<full name>"');
  process.exit(1);
}

try {
  await connectDB(process.env.MONGO_URI);
  const existing = await User.findOneAndUpdate({ email }, { role: 'admin' }, { returnDocument: 'after' });

  if (existing) {
    console.log(`${existing.fullName} (${existing.email}) is now an admin.`);
  } else {
    const passwordError = validatePassword(password);
    if (passwordError) throw new Error(passwordError);
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ fullName, email, passwordHash, role: 'admin' });
    console.log(`Admin created: ${user.fullName} (${user.email}).`);
  }
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
