// הרשמה דרך האתר תמיד יוצרת סטודנט, ולכן מנהל נוצר בסקריפט הזה.
// שימוש: npm run make-admin -- someone@example.com
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- <email>');
  process.exit(1);
}

try {
  await connectDB(process.env.MONGO_URI);
  const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { returnDocument: 'after' });
  if (!user) {
    console.error(`No user with email ${email}. Register first, then run this again.`);
    process.exitCode = 1;
  } else {
    console.log(`${user.fullName} (${user.email}) is now an admin.`);
  }
} finally {
  await mongoose.disconnect();
}
