import mongoose from 'mongoose';

export const APPOINTMENT_STATUSES = ['booked', 'cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    // קשר ל-users: ההורה שקבע את התור
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Parent is required'],
    },
    startAt: {
      type: Date,
      required: [true, 'Start time is required'],
    },
    status: {
      type: String,
      enum: { values: APPOINTMENT_STATUSES, message: 'Status must be booked or cancelled' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// הגנה מכפל הזמנות גם ברמת מסד הנתונים: לא יכולים להיות שני תורים פעילים באותה שעה.
// partialFilterExpression: האינדקס חל רק על תורים בסטטוס booked,
// כך שאפשר לקבוע מחדש שעה של תור שבוטל.
appointmentSchema.index(
  { startAt: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);
appointmentSchema.index({ parent: 1, startAt: 1 }); // "התורים שלי"

export default mongoose.model('Appointment', appointmentSchema);
