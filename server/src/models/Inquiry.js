import mongoose from 'mongoose';
import { EMAIL_REGEX, PHONE_REGEX, cleanPhone } from './User.js';

export const INQUIRY_STATUSES = ['new', 'approved', 'closed'];

// פנייה מטופס "השאירו פרטים". זו הדרך היחידה של הורה חדש לפנות לקליניקה.
// המטפלת חוזרת להורה, ואם מתאים מסמנת את הפנייה כ-approved.
// רק אז ההורה יכול להירשם לאתר עם האימייל שמסר כאן.
const inquirySchema = new mongoose.Schema(
  {
    parentName: {
      type: String,
      required: [true, 'Parent name is required'],
      trim: true,
      minlength: [2, 'Parent name must be at least 2 characters'],
      maxlength: [60, 'Parent name must be at most 60 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      set: cleanPhone,
      match: [PHONE_REGEX, 'Invalid phone number'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Invalid email format'],
    },
    childName: {
      type: String,
      required: [true, 'Child name is required'],
      trim: true,
      maxlength: [60, 'Child name must be at most 60 characters'],
    },
    childAge: {
      type: Number,
      required: [true, 'Child age is required'],
      min: [0, 'Child age must be between 0 and 18'],
      max: [18, 'Child age must be between 0 and 18'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Message must be at most 500 characters'],
    },
    status: {
      type: String,
      enum: { values: INQUIRY_STATUSES, message: 'Status must be new, approved or closed' },
      default: 'new',
    },
    // קשר ל-users: מתמלא כשההורה נרשם עם האימייל של הפנייה
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

inquirySchema.index({ email: 1, status: 1 }); // לחיפוש מהיר בהרשמה

export default mongoose.model('Inquiry', inquirySchema);
